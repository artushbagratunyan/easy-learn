"""Configuration exclusively for the private, single-user Codespaces demo."""
from config.settings import *  # noqa: F403,F401

# The Codespaces gateway terminates HTTPS; the API listens on private loopback.
# Never trust arbitrary X-Forwarded-* headers and do not install this
# configuration for public deployment.
SECURE_SSL_REDIRECT = False
_demo_host = os.environ.get("EASY_DEMO_HOST", "")  # noqa: F405
CSRF_TRUSTED_ORIGINS = [f"https://{_demo_host}"] if _demo_host else []
# Real Codespaces URLs are HTTPS; local smoke tests remain HTTP.
SESSION_COOKIE_SECURE = bool(_demo_host)
CSRF_COOKIE_SECURE = bool(_demo_host)
