"""
Django settings for transcendance project.

Version cible : Django 5.2 LTS (cf. requirements.txt).

Documentation :
https://docs.djangoproject.com/en/5.2/topics/settings/
https://docs.djangoproject.com/en/5.2/ref/settings/
"""

from pathlib import Path
import os
import hvac

# Envoi d'e-mails (Service Mailpit)
EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = os.environ.get("EMAIL_HOST", "mailpit")
EMAIL_PORT = int(os.environ.get("EMAIL_HOST", "1025"))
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


def _vault_secrets():
    client = hvac.Client(url="http://vault:8200")
    client.auth.approle.login(
        role_id=_read("/run/vault/role_id"),
        secret_id=_read("/run/vault/secret_id"),
    )
    return client.secrets.kv.v2.read_secret_version(
        path="django", mount_point="secret"
    )["data"]["data"]


_secrets = _vault_secrets()

SECRET_KEY = _secrets["secret_key"]

DEBUG = os.environ.get('DJANGO_DEBUG', '0') == '1'
ALLOWED_HOSTS = [
    h for h in os.environ.get('DJANGO_ALLOWED_HOSTS', '').split(',') if h
]
CSRF_TRUSTED_ORIGINS = [
    o for o in os.environ.get('DJANGO_CSRF_TRUSTED_ORIGINS', '').split(',') if o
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

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = '/static'

EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'

#cette config indique à django que les endpoints protégés pourront authentifier les user grâce à un jwt
# comportement standard de simple jwt : le frontend devra envoyer un access token dans le header :
# Authorization: Bearer <access_token> (https://django-rest-framework-simplejwt.readthedocs.io/en/stable/getting_started.html)

#endpoints privés par défaut
#auth jwt par cookie httponly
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

#TODO: finir/revoir le refresh pour um03 (blacklist, refresh)
SIMPLE_JWT = {
    "ROTATE_REFRESH_TOKENS": False,
}

# signifie que le refresh token reste le même durant son cycle de vie jusqu'à expiration ou révocation 

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
# => file /app/media/avatars/img.png
# bdd path : avatars/img.png
# url : /media/avatars/img.png