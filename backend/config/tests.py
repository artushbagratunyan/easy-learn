import os
import secrets
import subprocess
import sys

from django.conf import settings
from django.core.exceptions import DisallowedHost
from django.test import Client, RequestFactory, SimpleTestCase, override_settings


@override_settings(DEBUG=True, SECURE_SSL_REDIRECT=False)
class FoundationTests(SimpleTestCase):
    def test_public_health_and_security_headers(self):
        response = Client(enforce_csrf_checks=True).get(
            '/api/health/', HTTP_HOST='127.0.0.1'
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'status': 'ok'})
        self.assertEqual(response['Content-Type'], 'application/json')
        self.assertEqual(response['X-Content-Type-Options'], 'nosniff')
        self.assertEqual(response['X-Frame-Options'], 'DENY')
        self.assertNotIn('Set-Cookie', response.headers)

    def test_health_is_read_only(self):
        client = Client(HTTP_HOST='127.0.0.1')
        self.assertEqual(client.head('/api/health/').status_code, 200)
        for method in ['post', 'put', 'patch', 'delete']:
            with self.subTest(method=method):
                response = getattr(client, method)('/api/health/')
                self.assertEqual(response.status_code, 405)

    def test_unsupported_api_routes_have_no_debug_trace(self):
        with override_settings(DEBUG=False):
            client = Client(HTTP_HOST='127.0.0.1')
            for path in ['/api/challenges/html-01/run/', '/api/missing/']:
                with self.subTest(path=path):
                    response = client.get(path)
                    self.assertEqual(response.status_code, 404)
                    self.assertNotContains(response, 'Traceback', status_code=404)

    def test_host_allowlist_stays_explicit(self):
        with override_settings(ALLOWED_HOSTS=['127.0.0.1', 'localhost']):
            request = RequestFactory().get('/', HTTP_HOST='untrusted.example')
            with self.assertRaises(DisallowedHost):
                request.get_host()

    def test_production_requires_a_secret(self):
        env = dict(os.environ, DJANGO_DEBUG='0')
        env.pop('DJANGO_SECRET_KEY', None)
        result = subprocess.run(
            [sys.executable, '-c', 'import config.settings'],
            cwd=settings.BASE_DIR, env=env, capture_output=True, text=True,
            timeout=20,
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Set DJANGO_SECRET_KEY', result.stderr)

    def test_production_https_defaults(self):
        env = dict(os.environ, DJANGO_DEBUG='0', DJANGO_SECRET_KEY=secrets.token_urlsafe(64),
                   DJANGO_SECRET_KEY_FALLBACKS='[]')
        result = subprocess.run(
            [sys.executable, '-c',
             'import config.settings as s; '
             'assert not s.DEBUG; '
             'assert s.SECURE_SSL_REDIRECT; '
             'assert s.SECURE_HSTS_SECONDS >= 31536000; '
             'assert s.SESSION_COOKIE_SECURE and s.CSRF_COOKIE_SECURE'],
            cwd=settings.BASE_DIR, env=env, capture_output=True, text=True,
            timeout=20,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
