from django.urls import path

from core.views import UserRegisterView
from rest_framework_simplejwt.views import TokenObtainPairView
#utilise l'auth django pour vérifier les identifiants, puis génère 2 tokens : access token et refresh token
# access token : permet de s'authentifier auprès des endpoints protégés
# refresh token : demande un nouvel access token sans redemander le password

from rest_framework_simplejwt.views import TokenRefreshView

from core.views_auth import CookieTokenObtainPairView, csrf_cookie

from django.urls import path
from django.views.decorators.csrf import csrf_protect

from core.views import UserRegisterView
from core.views_auth import (
    CookieTokenObtainPairView,
    CookieTokenRefreshView,
    CookieLogoutView,
    csrf_cookie,
    csrf_protected_view,
)


# toutes les routes qui commencent par api/ seront traitées par ici
urlpatterns = [
    path("register/", UserRegisterView.as_view(), name="register"),
    path("csrf/", csrf_cookie, name="csrf"),
    path(
        "login/",
        csrf_protected_view(CookieTokenObtainPairView.as_view()),
        name="login",
    ),
    path(
        "token/refresh/",
        csrf_protected_view(CookieTokenRefreshView.as_view()),
        name="token_refresh",
    ),
    path(
		"logout/", csrf_protected_view(CookieLogoutView.as_view()),
		name="logout",
	),
]