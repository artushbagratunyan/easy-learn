"""Approved runtime lab: owned temporary DB, no working learner DB writes."""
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

ROOT=Path(__file__).resolve().parents[1]


def assert_ports_available(ports):
    for port in ports:
        with socket.socket() as probe:
            # POSIX web servers may rebind after their own TIME_WAIT sockets.
            # SO_REUSEADDR does not permit binding over an active listener there;
            # never enable Windows' different, non-exclusive reuse behaviour.
            if os.name=='posix':probe.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            probe.bind(('127.0.0.1',port))


def child(mode):
    database=Path(os.environ['DJANGO_DB_PATH']).resolve()
    assert database.name=='gate.sqlite3'
    assert database.parent.name.startswith('easy-learn-python-lab-')
    assert database.parent.parent==Path(tempfile.gettempdir()).resolve()
    assert (database.parent/'owned-python-candidate-lab').is_file()
    sys.path.insert(0,str(ROOT/'backend'))
    os.environ['DJANGO_SETTINGS_MODULE']='config.settings'
    import django
    django.setup()
    from django.core.management import call_command
    if mode=='init':
        for command in ('migrate','seed_learning_catalog','publish_wave31','publish_intro_missions','publish_html_island','publish_css_kingdom','publish_javascript_city','publish_python_universe'):
            call_command(command,verbosity=0)
        if os.environ.get('FINAL_MISSION_GATE') == '1':
            call_command('publish_final_mission', dry_run=True, verbosity=0)
            call_command('publish_final_mission', verbosity=0)
            call_command('publish_final_mission', verbosity=0)
    elif mode=='reset':
        from apps.learning.models import CheckRateWindow
        CheckRateWindow.objects.all().delete()
    elif mode=='serve':call_command('runserver','127.0.0.1:8000',use_reloader=False)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--child',choices=('init','serve','reset'))
    parser.add_argument('--browser',choices=('chromium','firefox','edge','all'),default='all')
    parser.add_argument('--final-mission', action='store_true', help='Publish 29/29 and run the final portfolio UI/API acceptance.')
    args=parser.parse_args()
    if args.child:return child(args.child)
    assert_ports_available((8000,5174))
    python=sys.executable
    with tempfile.TemporaryDirectory(prefix='easy-learn-python-lab-') as temp:
        directory=Path(temp)
        (directory/'owned-python-candidate-lab').touch()
        env={k:v for k,v in os.environ.items() if not k.startswith('VITE_')}
        env.update(DJANGO_DEBUG='1',DJANGO_DB_PATH=str(directory/'gate.sqlite3'),
            DJANGO_SECRET_KEY=secrets.token_urlsafe(64),DJANGO_SECRET_KEY_FALLBACKS='[]',
            DJANGO_ALLOWED_HOSTS='127.0.0.1,localhost',PYTHONIOENCODING='utf-8')
        if args.final_mission:
            env['FINAL_MISSION_GATE'] = '1'
        command=[python,str(Path(__file__).resolve())]
        subprocess.run([*command,'--child','init'],cwd=ROOT,env=env,check=True,timeout=60)
        children=[];handles=[]
        try:
            for index,(argv,cwd) in enumerate([([*command,'--child','serve'],ROOT),(['node','node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5174','--strictPort'],ROOT/'frontend')]):
                handle=(directory/f'server-{index}.log').open('w',encoding='utf-8');handles.append(handle)
                children.append(subprocess.Popen(argv,cwd=cwd,env=env,stdout=handle,stderr=subprocess.STDOUT))
            for port in (8000,5174):
                deadline=time.monotonic()+35
                while True:
                    if any(c.poll() is not None for c in children):raise RuntimeError('Owned server exited')
                    try:
                        with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/health/',timeout=1) as response:
                            if response.status==200:break
                    except OSError:pass
                    if time.monotonic()>deadline:raise TimeoutError(port)
                    time.sleep(.2)
            browsers=('chromium','firefox','edge') if args.browser=='all' else (args.browser,)
            for index,browser in enumerate(browsers):
                if index:
                    # Separate browser suites have separate IP/cache rate windows;
                    # production throttles remain unchanged and are tested as-is.
                    children[0].terminate();children[0].wait(timeout=10)
                    subprocess.run([*command,'--child','reset'],cwd=ROOT,env=env,check=True,timeout=15)
                    children[0]=subprocess.Popen([*command,'--child','serve'],cwd=ROOT,env=env,stdout=handles[0],stderr=subprocess.STDOUT)
                    deadline=time.monotonic()+20
                    while True:
                        try:
                            with urllib.request.urlopen('http://127.0.0.1:8000/api/health/',timeout=1) as response:
                                if response.status==200:break
                        except OSError:pass
                        if time.monotonic()>deadline:raise TimeoutError('Restarted server')
                        time.sleep(.2)
                env['FINAL_SPRINT_BROWSER']=browser
                script = 'tools/final_mission_browser_check.mjs' if args.final_mission else 'tools/python_universe_browser_check.mjs'
                subprocess.run(['node',script],cwd=ROOT,env=env,check=True,timeout=240)
        finally:
            for process in reversed(children):
                process.terminate()
            for process in children:
                try:process.wait(timeout=10)
                except subprocess.TimeoutExpired:process.kill();process.wait(timeout=5)
            for handle in handles:handle.close()
            for file in directory.iterdir():
                if file.name.startswith(('gate.sqlite3','server-')) and file.is_file():
                    if any(marker in file.read_bytes() for marker in (b'final06-python-source-sentinel', b'final07-source-sentinel')):
                        raise AssertionError('Python source persisted in disposable DB/logs')
            out=ROOT/('.wave30-qa/final07-browser' if args.final_mission else '.wave30-qa/final06b-browser');out.mkdir(parents=True,exist_ok=True)
            for file in directory.glob('server-*.log'):(out/file.name).write_bytes(file.read_bytes())


if __name__=='__main__':main()
