from concurrent.futures import ThreadPoolExecutor
from io import StringIO
from threading import Barrier
from unittest.mock import patch

from django.contrib.auth import get_user, get_user_model
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import OperationalError, close_old_connections
from django.test import Client, TestCase, TransactionTestCase, override_settings

from .check_rate import check_retry_after, purge_expired_windows
from .models import CheckRateWindow


class RetentionTests(TestCase):
    def test_idle_cleanup_preserves_active_window_and_exact_boundary(self):
        CheckRateWindow.objects.create(peer='192.0.2.1', timestamps=[40], expires_at=100)
        CheckRateWindow.objects.create(peer='192.0.2.2', timestamps=[41], expires_at=101)
        self.assertEqual(purge_expired_windows(100), 1)
        self.assertEqual(list(CheckRateWindow.objects.values_list('peer', flat=True)), ['192.0.2.2'])

    def test_existing_peer_also_cleans_unrelated_expired_ip(self):
        CheckRateWindow.objects.create(peer='192.0.2.1', timestamps=[40], expires_at=100)
        CheckRateWindow.objects.create(peer='192.0.2.2', timestamps=[99], expires_at=159)
        with patch('apps.learning.check_rate.time', return_value=101):
            self.assertIsNone(check_retry_after('192.0.2.2'))
        self.assertFalse(CheckRateWindow.objects.filter(pk='192.0.2.1').exists())

    def test_command_cleans_without_http_traffic_and_never_logs_ips(self):
        CheckRateWindow.objects.create(peer='192.0.2.19', timestamps=[1], expires_at=61)
        output = StringIO()
        with patch('apps.learning.check_rate.time', return_value=100):
            call_command('purge_check_rates', stdout=output)
        self.assertFalse(CheckRateWindow.objects.exists())
        self.assertNotIn('192.0.2.19', output.getvalue())

    def test_watch_runs_cleanup_each_interval_without_requests(self):
        module = 'apps.learning.management.commands.purge_check_rates.'
        with patch(module + 'purge_expired_windows', return_value=0) as purge, patch(
            module + 'sleep', side_effect=[None, KeyboardInterrupt]
        ) as sleep:
            call_command('purge_check_rates', watch=True, interval=30, stdout=StringIO())
        self.assertEqual(purge.call_count, 2)
        sleep.assert_called_with(30)

    def test_watch_rejects_retention_breaking_interval(self):
        for interval in (0, 31):
            with self.assertRaises(CommandError):
                call_command('purge_check_rates', interval=interval)

    def test_cleanup_cannot_delete_already_renewed_window(self):
        CheckRateWindow.objects.create(peer='192.0.2.1', timestamps=[40], expires_at=100)
        CheckRateWindow.objects.filter(pk='192.0.2.1').update(timestamps=[99], expires_at=159)
        self.assertEqual(purge_expired_windows(100), 0)

    def test_database_lock_fails_closed(self):
        with patch('apps.learning.check_rate.purge_expired_windows', side_effect=OperationalError('locked')):
            self.assertEqual(check_retry_after('192.0.2.1'), 60)

    def test_ipv4_mapped_address_shares_limit(self):
        with patch('apps.learning.check_rate.time', return_value=100):
            for _ in range(10):
                self.assertIsNone(check_retry_after('192.0.2.1'))
            self.assertEqual(check_retry_after('::ffff:192.0.2.1'), 60)


class ConcurrentRateTests(TransactionTestCase):
    def test_parallel_reservations_and_cleanup_never_exceed_budget(self):
        barrier = Barrier(16)

        def reserve(index):
            close_old_connections()
            try:
                barrier.wait(timeout=10)
                return check_retry_after('192.0.2.1') is None
            finally:
                close_old_connections()

        with patch('apps.learning.check_rate.time', return_value=100):
            with ThreadPoolExecutor(max_workers=16) as executor:
                accepted = sum(executor.map(reserve, range(16)))
            self.assertLessEqual(accepted, 10)
            stored = CheckRateWindow.objects.filter(pk='192.0.2.1').first()
            self.assertEqual(len(stored.timestamps) if stored else 0, accepted)
            for _ in range(10 - accepted):
                self.assertIsNone(check_retry_after('192.0.2.1'))
            self.assertEqual(check_retry_after('192.0.2.1'), 60)


@override_settings(DEBUG=True, SECURE_SSL_REDIRECT=False)
class RotationTests(TestCase):
    def test_planned_rotation_preserves_authenticated_db_session(self):
        old = 'synthetic-old-key-' * 5
        new = 'synthetic-new-key-' * 5
        user = get_user_model().objects.create_user(username='rotation-test', password=None, is_staff=True)
        client = Client()
        with override_settings(SECRET_KEY=old, SECRET_KEY_FALLBACKS=[]):
            client.force_login(user)
        with override_settings(SECRET_KEY=new, SECRET_KEY_FALLBACKS=[old]):
            response = client.get('/admin/', HTTP_HOST='127.0.0.1')
            self.assertEqual(response.status_code, 200)
            request = response.wsgi_request
            self.assertEqual(get_user(request).pk, user.pk)
        with override_settings(SECRET_KEY=new, SECRET_KEY_FALLBACKS=[]):
            request = client.get('/api/health/', HTTP_HOST='127.0.0.1').wsgi_request
            self.assertEqual(get_user(request).pk, user.pk)

    def test_retired_key_invalidates_unmigrated_session(self):
        client = Client()
        user = get_user_model().objects.create_user(username='retired-test', password=None)
        with override_settings(SECRET_KEY='old-' * 20, SECRET_KEY_FALLBACKS=[]):
            client.force_login(user)
        with override_settings(SECRET_KEY='new-' * 20, SECRET_KEY_FALLBACKS=[]):
            request = client.get('/api/health/', HTTP_HOST='127.0.0.1').wsgi_request
            self.assertFalse(get_user(request).is_authenticated)
