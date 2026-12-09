"""Run browser gates against a disposable DB and exclusively owned servers."""
import argparse
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--python', default=sys.executable)
    parser.add_argument('--wave21', action='store_true')
    args = parser.parse_args()
    python = str(Path(args.python).resolve())
    for port in (8000, 5174, 5175):
        with socket.socket() as probe:
            probe.bind(('127.0.0.1', port))  # refuse occupied ports, never reuse another app
    children = []
    with tempfile.TemporaryDirectory(prefix='easy-learn-security-') as temp:
        env = {key: value for key, value in os.environ.items() if not key.startswith('VITE_')}
        env.update(DJANGO_DEBUG='1', DJANGO_SECRET_KEY=secrets.token_urlsafe(64),
                   DJANGO_SECRET_KEY_FALLBACKS='[]', DJANGO_ALLOWED_HOSTS='127.0.0.1,localhost',
                   DJANGO_DB_PATH=str(Path(temp) / 'gate.sqlite3'), WAVE2_EXTRA_BROWSERS='0')
        handles = []
        try:
            for command in ('migrate', 'seed_learning_catalog'):
                subprocess.run([python, 'manage.py', command], cwd=ROOT / 'backend', env=env, check=True)
            commands = [
                ([python, 'manage.py', 'runserver', '127.0.0.1:8000', '--noreload'], ROOT / 'backend'),
                (['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5174', '--strictPort'], ROOT / 'frontend'),
                (['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5175', '--strictPort', '--mode', 'fixtures'], ROOT / 'frontend'),
            ]
            for index, (command, cwd) in enumerate(commands):
                log = open(Path(temp) / f'server-{index}.log', 'w+', encoding='utf-8')
                handles.append(log)
                children.append(subprocess.Popen(command, cwd=cwd, env=env, stdout=log,
                                                  stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL))
            for port in (8000, 5174, 5175):
                deadline = time.monotonic() + 45
                while True:
                    if any(child.poll() is not None for child in children):
                        raise RuntimeError('An owned gate server exited before readiness.')
                    try:
                        with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/health/', timeout=2) as response:
                            if response.status == 200:
                                break
                    except OSError:
                        pass
                    if time.monotonic() >= deadline:
                        raise TimeoutError(f'Gate server on port {port} did not become ready.')
                    time.sleep(0.2)
            subprocess.run(['node', 'tools/wave2_playwright_gate.mjs'], cwd=ROOT, env=env, check=True, timeout=180)
            if args.wave21:
                subprocess.run(['node', 'tools/wave21_browser_check.mjs'], cwd=ROOT, env=env, check=True, timeout=180)
                subprocess.run(['node', 'tools/wave30_ux_check.mjs'], cwd=ROOT, env=env, check=True, timeout=180)
            # HTTP concurrency exhausts the peer's check window; run after UI gates.
            env['WAVE_HTTP_BASE'] = 'http://127.0.0.1:5174'
            subprocess.run([python, 'tools/check_wave2_http.py'], cwd=ROOT, env=env, check=True, timeout=60)
        finally:
            for child in children:
                if child.poll() is None:
                    child.terminate()
            for child in children:
                try:
                    child.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    child.kill()
                    child.wait(timeout=10)
            for log in handles:
                log.close()


if __name__ == '__main__':
    main()
