"""Run the local Easy Learn presentation with a dedicated SQLite database."""
import argparse
import http.client
import json
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import time

from generate_django_secret import write_secret


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / '.wave30-qa' / 'presentation'
DATABASE = RUNTIME / 'presentation.sqlite3'
STATE = RUNTIME / 'runtime.json'
HOST = '127.0.0.1'
URL = f'http://{HOST}:5173/'
MISSIONS = {'html-01': 2, 'html-02': 1, 'html-03': 1,
            'css-01': 1, 'javascript-01': 1, 'python-01': 1}


def presentation_key():
    # Django signs guest sessions. A new random key on every restart loses progress.
    # Since Python 3.13, mkdir(0700) on Windows restricts access to the user and admins.
    private = RUNTIME / '.private'
    private.mkdir(mode=0o700, exist_ok=True)
    key_path = private / '.env.presentation'
    if private.is_symlink() or private.is_junction() or key_path.is_symlink():
        raise RuntimeError('Неверный путь к локальному ключу презентации.')
    try:
        write_secret(key_path)  # Exclusive create. Never overwrite an existing key.
    except FileExistsError:
        pass
    key = key_path.read_text(encoding='ascii').strip()
    if not re.fullmatch(r'[A-Za-z0-9_-]{86}', key):
        raise RuntimeError('Повреждён локальный ключ презентации. Восстанови его из резервной копии.')
    return key


def fetch(port, path):
    # Local connection only. Never follow a redirect to a different origin.
    connection = http.client.HTTPConnection(HOST, port, timeout=3)
    try:
        connection.request('GET', path)
        response = connection.getresponse()
        if response.status != 200:
            raise RuntimeError(f'{path} — HTTP {response.status}.')
        return response.read(256 * 1024)
    finally:
        connection.close()


def check_presentation():
    for port in (8000, 5173):
        if json.loads(fetch(port, '/api/health/')) != {'status': 'ok'}:
            raise RuntimeError(f'Порт {port} занят другим приложением.')
    if b'/src/main.jsx' not in fetch(5173, '/'):
        raise RuntimeError('На порту 5173 нет интерфейса Easy Learn.')
    for mission_id, version in MISSIONS.items():
        mission = json.loads(fetch(5173, f'/api/challenges/{mission_id}/'))
        if (mission.get('id'), mission.get('content_version')) != (mission_id, version):
            raise RuntimeError(f'Недоступна нужная версия задания {mission_id}.')


def already_running():
    try:
        state = json.loads(STATE.read_text(encoding='utf-8'))
        if state.get('url') != URL or state.get('db') != str(DATABASE):
            return False
        check_presentation()
        return True
    except (OSError, ValueError, RuntimeError, AttributeError, http.client.HTTPException):
        return False


def launch():
    if sys.version_info < (3, 14):
        raise RuntimeError('Для запуска нужен Python 3.14.')
    node = shutil.which('node')
    if not node or not (ROOT / 'frontend/node_modules/vite/bin/vite.js').is_file():
        raise RuntimeError('Не найден Node.js или Vite. Проверь установку frontend.')
    # Do not migrate, seed or stop anything if a different server is listening.
    for port in (8000, 5173):
        with socket.socket() as probe:
            try:
                probe.bind((HOST, port))
            except OSError as error:
                raise RuntimeError(f'Порт {port} занят, работающая презентация не найдена. '
                                   'Закрой прежний сервер и повтори запуск.') from error

    RUNTIME.mkdir(parents=True, exist_ok=True)
    if DATABASE.resolve() != DATABASE or (DATABASE.exists() and DATABASE.stat().st_nlink > 1):
        raise RuntimeError('База презентации должна быть отдельным локальным файлом.')
    base_env = {key: value for key, value in os.environ.items()
                if not key.startswith(('VITE_', 'DJANGO_'))}
    django_env = dict(base_env, DJANGO_DEBUG='1', DJANGO_DB_PATH=str(DATABASE),
                      DJANGO_SECRET_KEY=presentation_key(), DJANGO_SECRET_KEY_FALLBACKS='[]',
                      DJANGO_ALLOWED_HOSTS='127.0.0.1,localhost')
    for command in ('migrate', 'seed_learning_catalog', 'publish_wave31', 'publish_intro_missions'):
        subprocess.run([sys.executable, 'manage.py', command], cwd=ROOT / 'backend',
                       env=django_env, check=True, stdout=subprocess.DEVNULL)

    children = []
    try:
        for name, command, cwd, env in (
            ('django', [sys.executable, 'manage.py', 'runserver', f'{HOST}:8000', '--noreload'],
             ROOT / 'backend', django_env),
            ('vite', [node, 'node_modules/vite/bin/vite.js', '--host', HOST, '--port', '5173',
                      '--strictPort'], ROOT / 'frontend', base_env),
        ):
            with (RUNTIME / f'{name}.log').open('w', encoding='utf-8') as log:
                children.append(subprocess.Popen(command, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
                                stdout=log, stderr=subprocess.STDOUT, creationflags=subprocess.CREATE_NO_WINDOW))
        deadline = time.monotonic() + 45
        while True:
            if any(child.poll() is not None for child in children):
                raise RuntimeError(f'Сервер остановился при запуске. Журналы в {RUNTIME}')
            try:
                if all(json.loads(fetch(port, '/api/health/')) == {'status': 'ok'} for port in (8000, 5173)):
                    break
            except (OSError, ValueError, RuntimeError, http.client.HTTPException):
                pass
            if time.monotonic() >= deadline:
                raise RuntimeError(f'Серверы не ответили за 45 секунд. Журналы в {RUNTIME}')
            time.sleep(.25)
        check_presentation()
        state = dict(url=URL, django_pid=children[0].pid, vite_pid=children[1].pid,
                     db=str(DATABASE), logs=str(RUNTIME))
        STATE.write_text(json.dumps(state, indent=2), encoding='utf-8')
    except BaseException:
        for child in children:
            if child.poll() is None:
                child.terminate()
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Only verify the already-running presentation.')
    args = parser.parse_args()
    if not already_running():
        if args.check:
            raise RuntimeError('Запущенная презентация с шестью заданиями не найдена.')
        print('Starting Easy Learn...', flush=True)
        launch()
    print(f'Easy Learn ready ({len(MISSIONS)} missions) at {URL}')


if __name__ == '__main__':
    try:
        main()
    except (OSError, RuntimeError, ValueError, subprocess.CalledProcessError, http.client.HTTPException) as error:
        sys.exit(f'Easy Learn: {error}')
