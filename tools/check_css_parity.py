"""Actual independent Python/JS IR comparison, not client evidence for server grading."""
import json
import os
from pathlib import Path
import random
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
import django
django.setup()
from apps.learning.css_check import CssRejected, parse_css_ir


def main():
    golden = json.loads((ROOT / 'docs/learning/final-04/css-parity-corpus.json').read_text('utf-8'))
    cases = list(golden)
    rng = random.Random(4404)
    for number in range(2, 8):
        packet = json.loads((ROOT / f'docs/learning/final-04/css-0{number}-v1.json').read_text('utf-8'))
        code = packet['reference_solution']
        for index in range(300):
            position = rng.randrange(len(code)+1)
            injection = rng.choice([' ', '/**/', '\n', '{', '}', '(', ')', ';', ':', '\\', '<', '0', 'e', '/*x*/', '\x00', 'é'])
            mutated = code[:position] + injection + code[position:]
            cases.append({'mission': packet['mission']['id'], 'id': f'fuzz-{index}', 'code': mutated})
    process = subprocess.run(['node', 'tools/css_client_ir.mjs'], cwd=ROOT, input=json.dumps(cases), text=True,
                             encoding='utf-8', capture_output=True, check=True, timeout=120)
    client = json.loads(process.stdout)
    assert len(client) == len(cases)
    for index, item in enumerate(cases):
        try:
            server = parse_css_ir(item['mission'], 1, item['code'])
        except CssRejected:
            server = None
        if index < len(golden):
            assert server == item['ir'], (item['mission'], item['id'], 'server golden mismatch')
        assert server == client[index], (item['mission'], item['id'], 'server/client IR mismatch', item['code'], server, client[index])
    print(f'PASS exact CSS IR parity: {len(golden)} golden + 1800 deterministic mutations = {len(cases)} cases')


if __name__ == '__main__':
    main()
