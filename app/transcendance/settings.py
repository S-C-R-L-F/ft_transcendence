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

# Envoi d'e-mails (Service Mailpit)
EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = os.environ.get("EMAIL_HOST", "mailpit")
EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "1025"))
EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = os.environ.get("EMAIL_USE_TLS", "0") == "1"
EMAIL_TIMEOUT = 10
DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL", "Trance <no-reply@trance.local>")

# Racine du projet Django (dossier contenant manage.py)
BASE_DIR = Path(__file__).resolve().parent.parent

def _read(path):
    with open(path) as f:
        return f.read().strip()

# Gestion Vault par defaut (conteneur) et de secours pour les tests
# Dans le 'else' les secret_key et db_password, ne seront pas presentes
#   dans notre .env mais dans un coffre github action dedies (no problem pour la securite, c'est chiffre)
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

# Django hashe et sale les mots de passe nativement (PBKDF2 par defaut)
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

# Authentification personnalisée :
# SimpleJWT génère et vérifie les JWT.
# Les tokens sont transmis via des cookies HttpOnly,
# et non via le header Authorization.
#
# CookieJWTAuthentication récupère le cookie access_token,
# valide le JWT et authentifie l'utilisateur.
# Les requêtes non sûres sont également soumises au contrôle CSRF.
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
JWT_COOKIE_SAMESITE = "Lax" # pour réduire des risques csrf sans perturber le fonctionnement
JWT_COOKIE_HTTPONLY = True
JWT_COOKIE_PATH = "/api/"

# si besoin de changer une config simpleJWT, voir
# https://django-rest-framework-simplejwt.readthedocs.io/en/stable/settings.html
SIMPLE_JWT = {
    "ROTATE_REFRESH_TOKENS": False,
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=5),
	# "ACCESS_TOKEN_LIFETIME": timedelta(minutes=1),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    # "REFRESH_TOKEN_LIFETIME": timedelta(minutes=2),
    "ROTATE_REFRESH_TOKENS": False,#false par défaut, changer par true si on implémente la déco du user (session jwt) après changement de mdp
}

# signifie que le refresh token reste le même durant son cycle de vie jusqu'à expiration ou révocation 

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
# => file /app/media/avatars/img.png
# bdd path : avatars/img.png
# url : /media/avatars/img.png

#timeout sans heartbeat in game
GAME_TURN_TIMEOUT_SECONDS = 30
# durée max sans heartbeat avant de considérer un user hors ligne
USER_STATUS_TIMEOUT = 30