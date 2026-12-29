"""Serve the pilot with a dedicated DB and an optional private LAN IP.

Ctrl+C stops only this launcher's own Django/Vite children. No firewall changes.
"""
import argparse
import ipaddress
import json
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import time
import urllib.request

from generate_django_secret import write_secret

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / '.wave30-qa' / 'final02' / 'human'
MISSIONS = {'html-01': 2, 'html-02': 1, 'html-03': 1,
            'css-01': 1, 'javascript-01': 1, 'python-01': 1}


def private_host(value):
    address = ipaddress.IPv4Address(value)
    if not any(address in ipaddress.IPv4Network(network)
               for network in ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16')):
        raise argparse.ArgumentTypeError('Use the IPv4 address of a trusted private LAN adapter.')
    return str(address)


def source_sha():
    git = ['git', '-c', f'safe.directory={ROOT.as_posix()}']
    dirty = subprocess.check_output([*git, 'status', '--porcelain', '--untracked-files=normal',
                                     '--', 'backend', 'frontend', 'tools', 'docs/learning'], cwd=ROOT, text=True)
    if dirty.strip():
        raise RuntimeError('Commit runtime/tool changes before acceptance so SHA identifies the running source.')
    return subprocess.check_output([*git, 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()


def prepare(html04=False, html_island=False, css_kingdom=False):
    if RUNTIME.resolve() != RUNTIME:
        raise RuntimeError('Pilot directories must stay inside the dedicated runtime path.')
    RUNTIME.mkdir(parents=True, exist_ok=True)
    private = RUNTIME / '.private'
    private.mkdir(mode=0o700, exist_ok=True)
    key_file = private / '.env.pilot'
    database = RUNTIME / 'pilot.sqlite3'
    for location in (RUNTIME, private, key_file, database):
        if location.is_symlink() or location.is_junction():
            raise RuntimeError('Pilot paths must not be links or junctions.')
    if database.exists() and database.stat().st_nlink > 1:
        raise RuntimeError('The pilot DB must be a dedicated file.')
    if key_file.exists() and key_file.stat().st_nlink > 1:
        raise RuntimeError('The pilot key must be a dedicated file.')
    try:
        write_secret(key_file)
    except FileExistsError:
        pass
    key = key_file.read_text(encoding='ascii').strip()
    if not re.fullmatch(r'[A-Za-z0-9_-]{86}', key):
        raise RuntimeError('Invalid pilot key; restore the dedicated pilot backup.')
    env = {name: value for name, value in os.environ.items()
           if not name.startswith(('DJANGO_', 'VITE_'))}
    env.update(DJANGO_DEBUG='1', DJANGO_DB_PATH=str(database), DJANGO_SECRET_KEY=key,
               DJANGO_SECRET_KEY_FALLBACKS='[]', DJANGO_ALLOWED_HOSTS='127.0.0.1,localhost')
    for command in ('migrate', 'seed_learning_catalog', 'publish_wave31', 'publish_intro_missions'):
        subprocess.run([sys.executable, 'manage.py', command], cwd=ROOT / 'backend', env=env,
                       check=True, stdout=subprocess.DEVNULL)
    if html04 or html_island or css_kingdom:
        subprocess.run([sys.executable, 'manage.py', 'publish_html04'], cwd=ROOT / 'backend',
                       env=env, check=True, stdout=subprocess.DEVNULL)
    if html_island or css_kingdom:
        subprocess.run([sys.executable, 'manage.py', 'publish_html_island'], cwd=ROOT / 'backend',
                       env=env, check=True, stdout=subprocess.DEVNULL)
    if css_kingdom:
        subprocess.run([sys.executable, 'manage.py', 'publish_css_kingdom'], cwd=ROOT / 'backend',
                       env=env, check=True, stdout=subprocess.DEVNULL)
    return env


def main():
    global RUNTIME
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html04', action='store_true', help='Seven missions in a separate FINAL-03 DB; preserve FINAL-02 data.')
    parser.add_argument('--html-island', action='store_true', help='Ten missions in a new full-html-human DB; preserve both older pilots.')
    parser.add_argument('--css-kingdom', action='store_true', help='Sixteen missions in a new FINAL-04B DB; preserve all previous pilots.')
    parser.add_argument('--lan-host', type=private_host, help='Bind Vite only to this private adapter IPv4.')
    parser.add_argument('--stop', action='store_true', help='Ask the dedicated launcher to stop its own children.')
    args = parser.parse_args()
    if sum((args.html04, args.html_island, args.css_kingdom)) > 1:
        parser.error('Choose one content pilot flag.')
    if args.html04:
        RUNTIME = ROOT / '.wave30-qa' / 'final03' / 'human'
    if args.html_island:
        if args.html04:
            parser.error('Choose --html04 or --html-island, not both.')
        RUNTIME = ROOT / '.wave30-qa' / 'final03' / 'full-html-human'
    if args.css_kingdom:
        RUNTIME = ROOT / '.wave30-qa' / 'final04b' / 'human'
    if args.stop:
        if args.lan_host:
            parser.error('--stop cannot be combined with --lan-host')
        if RUNTIME.resolve() != RUNTIME:
            raise RuntimeError('Invalid pilot runtime path.')
        if not RUNTIME.is_dir():
            print('No dedicated pilot runtime exists.')
            return
        request = RUNTIME / 'stop.request'
        if request.is_symlink() or request.is_junction() or (request.exists() and request.stat().st_nlink > 1):
            raise RuntimeError('Invalid pilot stop request path.')
        request.write_text('stop\n', encoding='ascii')
        print('Stop requested for the dedicated pilot launcher; no unrelated PIDs are touched.')
        return
    if sys.version_info < (3, 14):
        parser.error('Python 3.14 is required.')
    node = shutil.which('node')
    if not node or not (ROOT / 'frontend/node_modules/vite/bin/vite.js').is_file():
        parser.error('Install the locked frontend dependencies with npm ci first.')
    host = args.lan_host or '127.0.0.1'
    sha = source_sha()
    for address, port in (('127.0.0.1', 8000), (host, 5173)):
        with socket.socket() as probe:
            probe.bind((address, port))  # Refuse other apps before migrations or writes.
    stop_request = RUNTIME / 'stop.request'
    if stop_request.exists():
        if stop_request.resolve() != stop_request or stop_request.stat().st_nlink > 1:
            raise RuntimeError('Invalid pilot stop request path.')
        stop_request.unlink()  # Stale request, only after proving no old server owns the ports.
    env = prepare(args.html04, args.html_island, args.css_kingdom)
    children, handles = [], []
    base = f'http://{host}:5173'
    try:
        commands = [
            ([sys.executable, 'manage.py', 'runserver', '127.0.0.1:8000', '--noreload'], ROOT / 'backend'),
            ([node, str(ROOT / 'frontend/node_modules/vite/bin/vite.js'), '--host', host,
              '--port', '5173', '--strictPort'], ROOT / 'frontend'),
        ]
        for index, (command, cwd) in enumerate(commands):
            log = (RUNTIME / f'server-{index}.log').open('w', encoding='utf-8')
            handles.append(log)
            children.append(subprocess.Popen(command, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
                            stdout=log, stderr=subprocess.STDOUT,
                            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0)))
        deadline = time.monotonic() + 45
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        while True:
            if any(child.poll() is not None for child in children):
                raise RuntimeError(f'An owned pilot server exited; see {RUNTIME}.')
            try:
                with opener.open(base + '/api/health/', timeout=2) as response:
                    if json.load(response) == {'status': 'ok'}:
                        break
            except OSError:
                pass
            if time.monotonic() >= deadline:
                raise RuntimeError('Pilot health readiness timed out.')
            time.sleep(.25)
        missions = {**MISSIONS, **({'html-04': 1} if args.html04 else {}),
                    **({f'html-0{n}': 1 for n in range(4, 8)} if args.html_island or args.css_kingdom else {}),
                    **({f'css-0{n}': 1 for n in range(2, 8)} if args.css_kingdom else {})}
        for mission_id, version in missions.items():
            with opener.open(base + f'/api/challenges/{mission_id}/', timeout=5) as response:
                mission = json.load(response)
                if (mission.get('id'), mission.get('content_version')) != (mission_id, version):
                    raise RuntimeError(f'Unexpected pilot content: {mission_id}.')
        print(f'PILOT READY: {base}/', flush=True)
        print(f'Source SHA: {sha}', flush=True)
        print(f'Dedicated DB: {RUNTIME / "pilot.sqlite3"}', flush=True)
        print(f'{len(missions)} missions. Human acceptance: NOT RUN (owner-deferred). Ctrl+C stops owned servers.', flush=True)
        if args.css_kingdom and args.lan_host:
            print('CSS fixed-style integrity requires Web Crypto (HTTPS/localhost). Plain LAN HTTP fails closed for the new preview.', flush=True)
        while True:
            if stop_request.exists():
                if stop_request.resolve() != stop_request or not stop_request.is_file():
                    raise RuntimeError('Invalid pilot stop request path.')
                stop_request.unlink()
                print('Stopping owned pilot servers...', flush=True)
                break
            if any(child.poll() is not None for child in children):
                raise RuntimeError('An owned pilot server exited during acceptance.')
            time.sleep(1)
    except KeyboardInterrupt:
        print('Stopping owned pilot servers...', flush=True)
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
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as error:
        sys.exit(f'Pilot: {error}')
