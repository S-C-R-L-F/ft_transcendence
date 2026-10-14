from django.urls import path

from core.views import UserRegisterView
from rest_framework_simplejwt.views import TokenObtainPairView
#utilise l'auth django pour vérifier les identifiants, puis génère 2 tokens : access token et refresh token
# access token : permet de s'authentifier auprès des endpoints protégés
# refresh token : demande un nouvel access token sans redemander le password

from rest_framework_simplejwt.views import TokenRefreshView

from core.views_auth import CookieTokenObtainPairView, csrf_cookie

# toutes les routes qui commencent par api/ seont traitées par ici
urlpatterns = [
    path("register/", UserRegisterView.as_view(), name="register"),
    path("login/", CookieTokenObtainPairView.as_view(), name="login"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
	path("csrf/", csrf_cookie, name="csrf"),

]