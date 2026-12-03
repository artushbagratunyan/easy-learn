"""Check real production settings with ephemeral synthetic keys, without DB access."""
import os
from pathlib import Path
import secrets
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
# Override, never consume or print any real secret supplied by the caller.
os.environ.update(DJANGO_DEBUG='0', DJANGO_SECRET_KEY=secrets.token_urlsafe(64),
                  DJANGO_SECRET_KEY_FALLBACKS='[]', DJANGO_ALLOWED_HOSTS='security-check.invalid',
                  DJANGO_SETTINGS_MODULE='config.settings')

import django
django.setup()
from django.core.checks import run_checks

# Domain decisions explicitly remain open; do not globally silence these warnings.
accepted = {'security.W005', 'security.W021'}
messages = run_checks(include_deployment_checks=True)
unexpected = [message for message in messages if message.id not in accepted]
for message in messages:
    print(f'{"DEFERRED domain policy" if message.id in accepted else "FAIL"}: {message.id}: {message.msg}')
if unexpected:
    raise SystemExit(1)
print('PASS production security checks; HSTS subdomains/preload require deployment review.')
