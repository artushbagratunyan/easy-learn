# Source this from the repository root, only for the isolated Codespace demo.
# Never export credentials or accept wildcard callback domains.
set -eu
export EASY_DEMO_DIR="$PWD/.wave30-qa/codespaces"
mkdir -p "$EASY_DEMO_DIR"
chmod 700 "$EASY_DEMO_DIR"
export DJANGO_DB_PATH="$EASY_DEMO_DIR/demo.sqlite3"
export DJANGO_DEBUG=0
export DJANGO_ALLOWED_HOSTS="localhost,127.0.0.1"
export DJANGO_SETTINGS_MODULE=codespaces_settings
export PYTHONPATH="$PWD/.devcontainer:$PWD/backend"
export EASY_DEMO_HOST=""
if [[ "${CODESPACES:-}" == "true" ]]; then
  [[ "${CODESPACE_NAME:-}" =~ ^[a-z0-9-]+$ ]] && [[ "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" =~ ^[a-z0-9.-]+$ ]] || { echo "Missing or invalid Codespaces host."; return 1; }
  export EASY_DEMO_HOST="${CODESPACE_NAME}-5173.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
fi
if [[ ! -s "$EASY_DEMO_DIR/secret" ]]; then
  (umask 077; python3 -c 'import secrets; print(secrets.token_urlsafe(64))' > "$EASY_DEMO_DIR/secret")
fi
export DJANGO_SECRET_KEY="$(cat "$EASY_DEMO_DIR/secret")"
