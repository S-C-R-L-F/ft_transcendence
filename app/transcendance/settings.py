"""
Django settings for transcendance project.

Version cible : Django 5.2 LTS (cf. requirements.txt).

Documentation :
https://docs.djangoproject.com/en/5.2/topics/settings/
https://docs.djangoproject.com/en/5.2/ref/settings/
"""
# Import Vault:
import sys
import time
import requests

from pathlib import Path
import os
import hvac
from datetime import timedelta

# Email sending (Mailpit service)
EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = os.environ.get("EMAIL_HOST", "mailpit")
EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "1025"))
EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = os.environ.get("EMAIL_USE_TLS", "0") == "1"
EMAIL_TIMEOUT = 10
DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL", "Trance <no-reply@trance.local>")

# Django project root (directory containing manage.py)
BASE_DIR = Path(__file__).resolve().parent.parent

def _read(path):
    with open(path) as f:
        return f.read().strip()

# Use Vault by default (container), with a fallback for tests
# In the "else" branch, secret_key and db_password are not present
# in our .env; they are stored in a dedicated GitHub Actions vault (encrypted, so this is secure)
USE_VAULT= os.environ.get("USE_VAULT", "1") == "1"
VAULT_URL = "https://vault:8200"
VAULT_CA = "/run/vault-ca/vault.crt" # Public certs of Vault
VAULT_SECRET_PATH = os.environ.get("VAULT_SECRET_PATH", "django")

# Errors that only mean "Vault isn't ready yet"->retried instead of crashing"
_VAULT_NOT_READY = (
        FileNotFoundError,                      #creds not written yet by vault-init
        requests.exceptions.ConnectionError,    #vault container not reachable yet
        hvac.exceptions.VaultDown,             #vault reachable but still sealed
)

def _vault_secrets(attempts=30, delay=2):
    for attempt in range(1, attempts + 1):
        try:
            if not os.path.exists(VAULT_CA):
                raise FileNotFoundError(VAULT_CA) # cert not generated
            client = hvac.Client(url=VAULT_URL, verify=VAULT_CA)
            client.auth.approle.login(
                    role_id=_read("/run/vault/role_id"),
                    secret_id=_read("/run/vault/secret_id"),
            )
            return client.secrets.kv.v2.read_secret_version(
                    path=VAULT_SECRET_PATH, mount_point="secret"
            )["data"]["data"]
        except _VAULT_NOT_READY as exc:
            if isinstance(exc, requests.exceptions.SSLError):
                raise       # Certif refused: config error, retry won't help
            if attempt == attempts:
                raise
            print(
                f"Vault not ready ({attempt}/{attempts}): {type(exc).__name__}, retrying in {delay}s",
                file=sys.stderr, flush=True
            )
            time.sleep(delay)

if USE_VAULT:
    _secrets = _vault_secrets()
else:
    print(
        "[WARNING]: USE_VAULT=0, secrets read from environment variables instead of Vault",
        file=sys.stderr, flush=True,
    )
    _secrets = {
            "secret_key": os.environ["SECRET_KEY"],
            "db_password": os.environ["DB_PASSWORD"],
    }

SECRET_KEY = _secrets["secret_key"]

DEBUG = False 
#os.environ.get('DJANGO_DEBUG', '0') == '1'
ALLOWED_HOSTS = [
        "localhost",
        "127.0.0.1",
]

CSRF_TRUSTED_ORIGINS = [
        "https://localhost:8443",
        "https://127.0.0.1:8443",
]
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
CSRF_COOKIE_HTTPONLY = False
SECURE_SSL_REDIRECT = False
SECURE_HSTS_SECONDS = 0

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
	
	"core",
]

AUTH_USER_MODEL = 'core.User'

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'transcendance.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'transcendance.wsgi.application'

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': os.environ['DB_NAME'],
        'USER': os.environ['DB_USER'],
        'PASSWORD': _secrets['db_password'],
        'HOST': os.environ.get('DB_HOST', 'db'),
        'PORT': os.environ.get('DB_PORT', '3306'),
        'OPTIONS': {'charset': 'utf8mb4'},
    }
}

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Django natively hashes and salts passwords (PBKDF2 by default)
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

LANGUAGE_CODE = "fr-fr"
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = '/static'

#EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'

# Custom authentication:
# SimpleJWT generates and verifies JWTs.
# Tokens are sent in HttpOnly cookies,
# not in the Authorization header.
#
# CookieJWTAuthentication retrieves the access_token cookie,
# validates the JWT, and authenticates the user.
# Unsafe requests are also subject to CSRF validation.
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "core.authentication.CookieJWTAuthentication",
    ],

    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
}

#JWT configuration 
JWT_ACCESS_COOKIE = "access_token"
JWT_REFRESH_COOKIE = "refresh_token"

JWT_COOKIE_SECURE = True
JWT_COOKIE_SAMESITE = "Lax" # Reduces CSRF risks without disrupting functionality
JWT_COOKIE_HTTPONLY = True
JWT_COOKIE_PATH = "/api/"

# To change a SimpleJWT setting, see
# https://django-rest-framework-simplejwt.readthedocs.io/en/stable/settings.html
SIMPLE_JWT = {
    "ROTATE_REFRESH_TOKENS": False,
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=5),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    "ROTATE_REFRESH_TOKENS": False, # False by default; set to true if implementing user logout (JWT session) after a password change
}

# This means the refresh token remains the same throughout its lifetime, until it expires or is revoked.

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
# => File path: /app/media/avatars/img.png
# Database path: avatars/img.png
# URL: /media/avatars/img.png

# Timeout without an in-game heartbeat
GAME_TURN_TIMEOUT_SECONDS = 30
# Maximum time without a heartbeat before considering a user offline
USER_STATUS_TIMEOUT = 30