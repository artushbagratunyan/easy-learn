#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source .devcontainer/env.sh
if [[ ! -f "$EASY_DEMO_DIR/setup-complete" ]]; then
  bash .devcontainer/setup.sh
fi
# Don't start duplicate services when the environment reconnects.
exec 9>"$EASY_DEMO_DIR/start.lock"
flock 9
wait_for() {
  for _ in {1..45}; do
    if curl --fail --silent --output /dev/null "$1"; then return 0; fi
    sleep 1
  done
  return 1
}
if ! curl --fail --silent --output /dev/null http://127.0.0.1:8000/api/health/; then
  nohup .venv/bin/python backend/manage.py runserver 127.0.0.1:8000 --noreload \
    >"$EASY_DEMO_DIR/django.log" 2>&1 < /dev/null 9>&- &
  wait_for http://127.0.0.1:8000/api/health/ || { echo "Django startup failed; see $EASY_DEMO_DIR/django.log"; exit 1; }
fi
if ! curl --fail --silent --output /dev/null http://127.0.0.1:5173/api/health/; then
  nohup frontend/node_modules/.bin/vite preview frontend --config frontend/vite.codespaces.config.js --host 127.0.0.1 --port 5173 --strictPort \
    >"$EASY_DEMO_DIR/vite.log" 2>&1 < /dev/null 9>&- &
  wait_for http://127.0.0.1:5173/api/health/ || { echo "Vite startup failed; see $EASY_DEMO_DIR/vite.log"; exit 1; }
fi
if [[ -n "$EASY_DEMO_HOST" ]]; then
  echo "Private app: https://$EASY_DEMO_HOST"
else
  echo "Private local app: http://127.0.0.1:5173/"
fi
echo "Keep port 5173 private. Stop the Codespace when finished."
