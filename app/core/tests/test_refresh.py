from django.conf import settings
from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class UserTokenRefreshTests(APITestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.url = reverse("token_refresh")

        self.user = get_user_model().objects.create_user(
            username="testuser",
            email="test@example.com",
            password="TestPassword123!",
        )

        self.refresh = RefreshToken.for_user(self.user)

        # Initialise le cookie CSRF pour les requêtes de test.
        self.client.get(reverse("csrf"))
        self.csrf_token = self.client.cookies["csrftoken"].value

    # Vérifie qu'un refresh valide génère un nouvel access token en cookie.
    def test_refresh_valid_token(self):
        self.client.cookies[settings.JWT_REFRESH_COOKIE] = str(self.refresh)

        response = self.client.post(
            self.url,
            {},
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn("access", response.data)

        cookie = response.cookies[settings.JWT_ACCESS_COOKIE]
        self.assertTrue(cookie["httponly"])
        self.assertTrue(cookie["secure"])
        self.assertEqual(cookie["samesite"], "Lax")
        self.assertEqual(cookie["path"], settings.JWT_COOKIE_PATH)

    # Vérifie qu'un refresh token invalide est refusé.
    def test_refresh_invalid_token(self):
        self.client.cookies[settings.JWT_REFRESH_COOKIE] = "invalid.token"

        response = self.client.post(
            self.url,
            {},
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # Vérifie que l'absence de refresh token entraîne une erreur 400.
    def test_refresh_missing_token(self):
        response = self.client.post(
            self.url,
            {},
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # Vérifie qu'une requête sans token CSRF est refusée.
    def test_refresh_without_csrf(self):
        self.client.cookies[settings.JWT_REFRESH_COOKIE] = str(self.refresh)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)