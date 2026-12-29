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


def reset_rates_command(python):
    return [python, 'manage.py', 'shell', '-c', 'from apps.learning.models import CheckRateWindow; CheckRateWindow.objects.all().delete()']


def wait_for_health(port, children):
    deadline = time.monotonic() + 45
    while True:
        if any(child.poll() is not None for child in children):
            raise RuntimeError('An owned gate server exited before readiness.')
        try:
            with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/health/', timeout=2) as response:
                if response.status == 200:
                    return
        except OSError:
            pass
        if time.monotonic() >= deadline:
            raise TimeoutError(f'Gate server on port {port} did not become ready.')
        time.sleep(0.2)


def restart_owned_backend(children, commands, handles, env):
    # CatalogThrottle has a process-local cache separate from SQLite check rates.
    # Isolate independent suites without changing either production limiter.
    children[0].terminate()
    children[0].wait(timeout=10)
    command, cwd = commands[0]
    children[0] = subprocess.Popen(command, cwd=cwd, env=env, stdout=handles[0],
                                   stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL)
    wait_for_health(8000, children)


def assert_source_private(temp):
    for file in Path(temp).iterdir():
        if file.name.startswith(('server-', 'gate.sqlite3')) and file.is_file():
            if any(marker in file.read_bytes() for marker in
                   (b'wave31-learner-code-sentinel', b'final03-document-source-sentinel', b'final04-css-source-sentinel', b'final05-js-source-sentinel')):
                raise AssertionError('Learner source marker persisted in disposable database or server log.')
    print('PASS synthetic learner code absent from disposable SQLite and server logs')


def run_javascript_phase(python, children, commands, handles, env):
    subprocess.run([python, 'tools/build_js_content.py', '--check'], cwd=ROOT, env=env, check=True)
    subprocess.run(['node', 'tools/sync_js_manifest.mjs', '--check'], cwd=ROOT, env=env, check=True)
    subprocess.run([python, 'tools/check_js_parity.py'], cwd=ROOT, env=env, check=True, timeout=120)
    subprocess.run(['node', 'tools/check_js_native.mjs'], cwd=ROOT, env=env, check=True, timeout=120)
    subprocess.run([python, 'manage.py', 'publish_javascript_city', '--dry-run'], cwd=ROOT / 'backend', env=env, check=True)
    subprocess.run([python, 'manage.py', 'publish_javascript_city'], cwd=ROOT / 'backend', env=env, check=True)
    for command in ('seed_learning_catalog', 'publish_wave31', 'publish_html_island', 'publish_intro_missions', 'publish_css_kingdom', 'publish_javascript_city'):
        subprocess.run([python, 'manage.py', command], cwd=ROOT / 'backend', env=env, check=True)
    env['JS_DISPOSABLE_GATE'] = '1'
    env['JS_GATE_PYTHON'] = python
    failures = []
    for browser_name in ('chromium', 'firefox', 'edge'):
        subprocess.run(reset_rates_command(python), cwd=ROOT / 'backend', env=env, check=True)
        restart_owned_backend(children, commands, handles, env)
        env['FINAL_SPRINT_BROWSER'] = browser_name
        result = subprocess.run(['node', 'tools/js_city_browser_check.mjs'], cwd=ROOT, env=env, timeout=480)
        if result.returncode:
            failures.append(browser_name)
    if failures:
        raise RuntimeError('JavaScript City browser checks failed: ' + ', '.join(failures))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--python', default=sys.executable)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--wave21', action='store_true')
    modes.add_argument('--http-only', action='store_true', help='Repeat only the live HTTP suites in a fresh disposable DB.')
    modes.add_argument('--javascript-only', action='store_true', help='Targeted JS phase in a fresh fully published disposable DB; does not replace the full gate.')
    modes.add_argument('--presentation-only', action='store_true', help='Targeted presentation regression on the original six-mission disposable catalog.')
    modes.add_argument('--final-sprint', action='store_true', help='Include presentation, six-mission and available-browser checks.')
    parser.add_argument('--pilot', action='store_true', help='With --final-sprint, verify all six full learning cycles.')
    parser.add_argument('--html04', action='store_true', help='After baseline gates, publish/test HTML-04 in the disposable DB.')
    parser.add_argument('--html-island', action='store_true', help='Include HTML-04 and the full approved 7/7 HTML path, catalog 10/29.')
    parser.add_argument('--css-kingdom', action='store_true', help='After full HTML gates, publish/test CSS7/7 and catalog16/29.')
    parser.add_argument('--javascript-city', action='store_true', help='After CSS, publish/test J-A JS7/7 and catalog22/29.')
    args = parser.parse_args()
    args.css_kingdom = args.css_kingdom or args.javascript_city
    args.html_island = args.html_island or args.css_kingdom
    args.html04 = args.html04 or args.html_island
    if args.pilot and not args.final_sprint:
        parser.error('--pilot requires --final-sprint')
    if args.html04 and not args.final_sprint:
        parser.error('--html04 requires --final-sprint')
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
            for command in ('migrate', 'seed_learning_catalog', 'publish_wave31'):
                subprocess.run([python, 'manage.py', command], cwd=ROOT / 'backend', env=env, check=True)
            if args.javascript_only:
                for command in ('publish_intro_missions', 'publish_html_island', 'publish_css_kingdom'):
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
                wait_for_health(port, children)
            if args.presentation_only:
                subprocess.run([python, 'manage.py', 'publish_intro_missions'], cwd=ROOT / 'backend', env=env, check=True)
                env.update(PRESENTATION_BASE='http://127.0.0.1:5174', PRESENTATION_DISPOSABLE_GATE='1', PRESENTATION_GATE_PYTHON=python,
                           PRESENTATION_SCREENSHOTS=str(ROOT / '.wave30-qa/final-sprint/presentation'))
                restart_owned_backend(children, commands, handles, env)
                subprocess.run(['node', 'tools/presentation_browser_check.mjs'], cwd=ROOT, env=env, check=True, timeout=240)
                assert_source_private(temp)
                return
            if args.javascript_only:
                run_javascript_phase(python, children, commands, handles, env)
                assert_source_private(temp)
                return
            if not args.http_only:
                subprocess.run(['node', 'tools/wave2_playwright_gate.mjs'], cwd=ROOT, env=env, check=True, timeout=180)
            if args.wave21 or args.final_sprint:
                subprocess.run(['node', 'tools/wave21_browser_check.mjs'], cwd=ROOT, env=env, check=True, timeout=180)
                subprocess.run(['node', 'tools/wave30_ux_check.mjs'], cwd=ROOT, env=env, check=True, timeout=180)
                subprocess.run(['node', 'tools/wave31_browser_check.mjs'], cwd=ROOT, env=env, check=True, timeout=180)
            # Each independent live HTTP suite starts with a fresh rate window.
            # This is the disposable test DB, after all browser checks have finished.
            reset_rates = reset_rates_command(python)
            subprocess.run(reset_rates, cwd=ROOT / 'backend', env=env, check=True)
            # HTTP concurrency exhausts the peer's check window; run after UI gates.
            env['WAVE_HTTP_BASE'] = 'http://127.0.0.1:5174'
            subprocess.run([python, 'tools/check_wave2_http.py'], cwd=ROOT, env=env, check=True, timeout=60)
            subprocess.run(reset_rates, cwd=ROOT / 'backend', env=env, check=True)
            env['WAVE31_DISPOSABLE_GATE'] = '1'
            subprocess.run([python, 'tools/check_wave31_http.py'], cwd=ROOT, env=env, check=True, timeout=180)
            if args.final_sprint:
                # Keep the historical three-mission gates on their original catalog.
                # Publish intro content only after those independent suites finish.
                subprocess.run([python, 'manage.py', 'publish_intro_missions', '--dry-run'], cwd=ROOT / 'backend', env=env, check=True)
                subprocess.run([python, 'manage.py', 'publish_intro_missions'], cwd=ROOT / 'backend', env=env, check=True)
                env['PRESENTATION_BASE'] = 'http://127.0.0.1:5174'
                env['PRESENTATION_DISPOSABLE_GATE'] = '1'
                env['PRESENTATION_GATE_PYTHON'] = python
                env['PRESENTATION_SCREENSHOTS'] = str(ROOT / '.wave30-qa/final-sprint/presentation')
                if args.pilot:
                    env['PILOT_DISPOSABLE_GATE'] = '1'
                    env['PILOT_GATE_PYTHON'] = python
                    subprocess.run(reset_rates, cwd=ROOT / 'backend', env=env, check=True)
                    restart_owned_backend(children, commands, handles, env)
                    subprocess.run(['node', 'tools/pilot_acceptance_check.mjs'], cwd=ROOT, env=env, check=True, timeout=240)
                subprocess.run(reset_rates, cwd=ROOT / 'backend', env=env, check=True)
                restart_owned_backend(children, commands, handles, env)
                subprocess.run(['node', 'tools/presentation_browser_check.mjs'], cwd=ROOT, env=env, check=True, timeout=240)
                browser_failures = []
                for browser_name in ('chromium', 'firefox', 'edge'):
                    subprocess.run(reset_rates, cwd=ROOT / 'backend', env=env, check=True)
                    restart_owned_backend(children, commands, handles, env)
                    env['FINAL_SPRINT_BROWSER'] = browser_name
                    result = subprocess.run(['node', 'tools/final_sprint_browser_check.mjs'], cwd=ROOT, env=env, timeout=240)
                    if result.returncode:
                        browser_failures.append(browser_name)
                if browser_failures:
                    raise RuntimeError('Final sprint browser checks failed: ' + ', '.join(browser_failures))
                if args.html04:
                    for command in ('publish_html04', 'seed_learning_catalog', 'publish_wave31', 'publish_intro_missions'):
                        if command == 'publish_html04':
                            subprocess.run([python, 'manage.py', command, '--dry-run'], cwd=ROOT / 'backend', env=env, check=True)
                        subprocess.run([python, 'manage.py', command], cwd=ROOT / 'backend', env=env, check=True)
                    html04_failures = []
                    for browser_name in ('chromium', 'firefox', 'edge'):
                        subprocess.run(reset_rates, cwd=ROOT / 'backend', env=env, check=True)
                        restart_owned_backend(children, commands, handles, env)
                        env['FINAL_SPRINT_BROWSER'] = browser_name
                        result = subprocess.run(['node', 'tools/html04_browser_check.mjs'], cwd=ROOT, env=env, timeout=240)
                        if result.returncode:
                            html04_failures.append(browser_name)
                    if html04_failures:
                        raise RuntimeError('HTML-04 browser checks failed: ' + ', '.join(html04_failures))
                if args.html_island:
                    subprocess.run([python, 'manage.py', 'publish_html_island', '--dry-run'], cwd=ROOT / 'backend', env=env, check=True)
                    subprocess.run([python, 'manage.py', 'publish_html_island'], cwd=ROOT / 'backend', env=env, check=True)
                    for command in ('seed_learning_catalog', 'publish_wave31', 'publish_html04', 'publish_intro_missions', 'publish_html_island'):
                        subprocess.run([python, 'manage.py', command], cwd=ROOT / 'backend', env=env, check=True)
                    completion_failures = []
                    for browser_name in ('chromium', 'firefox', 'edge'):
                        subprocess.run(reset_rates, cwd=ROOT / 'backend', env=env, check=True)
                        restart_owned_backend(children, commands, handles, env)
                        env['FINAL_SPRINT_BROWSER'] = browser_name
                        result = subprocess.run(['node', 'tools/html_completion_browser_check.mjs'], cwd=ROOT, env=env, timeout=240)
                        if result.returncode:
                            completion_failures.append(browser_name)
                    if completion_failures:
                        raise RuntimeError('HTML completion browser checks failed: ' + ', '.join(completion_failures))
                if args.css_kingdom:
                    subprocess.run([python, 'tools/build_css_corpus.py', '--check'], cwd=ROOT, env=env, check=True)
                    subprocess.run(['node', 'tools/sync_css_manifest.mjs', '--check'], cwd=ROOT, env=env, check=True)
                    subprocess.run([python, 'tools/check_css_parity.py'], cwd=ROOT, env=env, check=True, timeout=120)
                    subprocess.run([python, 'manage.py', 'publish_css_kingdom', '--dry-run'], cwd=ROOT / 'backend', env=env, check=True)
                    subprocess.run([python, 'manage.py', 'publish_css_kingdom'], cwd=ROOT / 'backend', env=env, check=True)
                    for command in ('seed_learning_catalog', 'publish_wave31', 'publish_html_island', 'publish_intro_missions', 'publish_css_kingdom'):
                        subprocess.run([python, 'manage.py', command], cwd=ROOT / 'backend', env=env, check=True)
                    env['CSS_DISPOSABLE_GATE'] = '1'
                    env['CSS_GATE_PYTHON'] = python
                    failures = []
                    for browser_name in ('chromium', 'firefox', 'edge'):
                        subprocess.run(reset_rates, cwd=ROOT / 'backend', env=env, check=True)
                        restart_owned_backend(children, commands, handles, env)
                        env['FINAL_SPRINT_BROWSER'] = browser_name
                        result = subprocess.run(['node', 'tools/css_kingdom_browser_check.mjs'], cwd=ROOT, env=env, timeout=480)
                        if result.returncode:
                            failures.append(browser_name)
                    if failures:
                        raise RuntimeError('CSS Kingdom browser checks failed: ' + ', '.join(failures))
                if args.javascript_city:
                    run_javascript_phase(python, children, commands, handles, env)
            assert_source_private(temp)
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
