import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile
from unittest import TestCase


class SecretSettingsTests(TestCase):
    def import_settings(self, key, fallbacks='[]'):
        env = dict(os.environ, DJANGO_DEBUG='0', DJANGO_SECRET_KEY=key,
                   DJANGO_SECRET_KEY_FALLBACKS=fallbacks)
        return subprocess.run([sys.executable, '-c', 'import config.settings'],
                              cwd=Path(__file__).resolve().parents[1], env=env,
                              capture_output=True, text=True, timeout=20)

    def test_weak_production_keys_rejected_without_value_disclosure(self):
        for key in ('short-synthetic', 'a' * 64, 'django-insecure-' + 'abcdef' * 10):
            result = self.import_settings(key)
            self.assertNotEqual(result.returncode, 0)
            self.assertNotIn(key, result.stdout + result.stderr)

    def test_strong_key_and_previous_keys_accepted(self):
        self.assertEqual(self.import_settings(secrets.token_urlsafe(64),
                         json.dumps([secrets.token_urlsafe(64)])).returncode, 0)

    def test_malformed_fallbacks_fail_closed(self):
        for value in ('bad', '"text"', '{}', '[1]', '[""]', '["same", "same"]'):
            self.assertNotEqual(self.import_settings(secrets.token_urlsafe(64), value).returncode, 0)

    def test_generator_never_overwrites_and_does_not_print_key(self):
        script = Path(__file__).resolve().parents[2] / 'tools/generate_django_secret.py'
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp) / 'new-secret'
            result = subprocess.run([sys.executable, str(script), '--output', str(target)],
                                    capture_output=True, text=True, check=True)
            value = target.read_text().strip()
            self.assertGreaterEqual(len(value), 50)
            self.assertNotIn(value, result.stdout + result.stderr)
            retry = subprocess.run([sys.executable, str(script), '--output', str(target)],
                                   capture_output=True, text=True)
            self.assertNotEqual(retry.returncode, 0)
            self.assertEqual(target.read_text().strip(), value)
