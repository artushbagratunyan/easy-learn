#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source .devcontainer/env.sh
python3 -c 'import sys; assert sys.version_info[:2] == (3, 14), sys.version'
node -e 'if (Number(process.versions.node.split(".")[0]) !== 24) process.exit(1)'
python3 -m venv .venv
.venv/bin/python -m pip install --require-hashes --only-binary=:all: -r backend/requirements-ci.lock
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/python -m pip check
npm ci --prefix frontend
npm run build --prefix frontend
manage() { .venv/bin/python backend/manage.py "$@"; }
manage check
manage migrate --noinput
manage seed_learning_catalog
manage publish_wave31
manage publish_intro_missions
manage publish_html_island
manage publish_css_kingdom
manage publish_javascript_city
manage publish_python_universe
manage publish_final_mission --dry-run
manage publish_final_mission
touch "$EASY_DEMO_DIR/setup-complete"
echo "Ready — all 29 missions published in the dedicated SQLite database."
