# 7 tests à prévoir
# - sans cookie jwt (401)
# - avec access token valide (200)
# - avec access token expiré (401)
# - avec refresh token utilisé comme access (401)
# - POST authentifié, sans csrf (403)
# - POST authentifié avec csrf valide (200)
# - POST authentifié avec csrf invalide (403)

from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import path, reverse

from rest_framework import status
from rest_framework.response import Response
from rest_framework.test import APIClient, APITestCase
from rest_framework.views import APIView

from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from core.views_auth import csrf_cookie


# vue temporaire : qui utilise l'authentification et  permissions DRF
class ProtectedTestView(APIView):
    def get(self, request):
        return Response({"username": request.user.username})

    def post(self, request):
        return Response({"detail": "Action autorisée."})


# routes accessibles uniquement pendant ces tests
urlpatterns = [
    path("test/protected/", ProtectedTestView.as_view(), name="test_protected"),
    path("test/csrf/", csrf_cookie, name="test_csrf"),
]


@override_settings(ROOT_URLCONF=__name__) # decorator pour limiter les routes uniquement à celles décarées dans ce fichier test
#__name__ est une variable python qui contient le nom du module courant (donc là "core.tests.test_authentication".)
class CookieJWTAuthenticationTests(APITestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.url = reverse("test_protected")

		# creation du user de test
        self.user = get_user_model().objects.create_user(
            username="testuser",
            email="test@example.com",
            password="TestPassword123!",
        )
		# creation de son access token
        self.access = AccessToken.for_user(self.user)

        # initialise le cookie CSRF.
        self.client.get(reverse("test_csrf"))
        self.csrf_token = self.client.cookies["csrftoken"].value

    # vérifie qu'un utilisateur sans cookie JWT est refusé (401)
    def test_auth_without_cookie(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # vérifie qu'un access token valide permet d'accéder à l'endpoint et identifier l'user
    def test_auth_valid_access_token(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "testuser")

    # vérifie qu'un access token expiré est refusé : 401
    def test_auth_expired_access_token(self):
        self.access.set_exp(lifetime=timedelta(seconds=-1)) # exp time négatif donc le token a déjà expiré pour le test
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # chck qu'un refresh token ne peut pas servir d'access token
    def test_auth_refresh_as_access(self):
        refresh = RefreshToken.for_user(self.user)
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(refresh)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # vérification qu'un POST authentifié sans CSRF est correctement refusé (403)
    def test_auth_post_without_csrf(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # check qu'un POST authentifié avec CSRF valide est bien autorisé
    def test_auth_post_valid_csrf(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

		# creation de la requete vue
        response = self.client.post(
            self.url,
            {},
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # check qu'un POST authentifié avec CSRF invalide est refusé (403)
    def test_auth_post_invalid_csrf(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

        response = self.client.post(
            self.url,
            {},
            format="json",
            HTTP_X_CSRFTOKEN="invalid-csrf-token",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)