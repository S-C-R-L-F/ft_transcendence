from django.contrib.auth import get_user_model
from django.urls import reverse # pour retrouver l'url d'un endpoint avec son name
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class UserTokenRefreshTests(APITestCase):
    def setUp(self):
        self.url = reverse("token_refresh") # retourne l'url complet
        self.user = get_user_model().objects.create_user(
            username="testuser",
            email="test@example.com",
            password="TestPassword123!",
        )
        self.refresh = RefreshToken.for_user(self.user) # permet de générer un refresh token valide sans passer par appi/login

    # vérifie qu'un refresh token valide permet d'obtenir un nouveau access token
    def test_refresh_valid_token(self):
        response = self.client.post(self.url, {
            "refresh": str(self.refresh),
        }, format="json")
		#assertion methods de unittest hérité via ApiTestCase (https://docs.python.org/3/library/unittest.html#assert-methods)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)

	#vérifie qu'un refresh token invalid est refusé et retourne une 401
    def test_refresh_invalid_token(self):
        response = self.client.post(self.url, {
            "refresh": "invalid.token",
        }, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

	#vérifie si l'absece de refresh token entraine une erreur 400
    def test_refresh_missing_token(self):
        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)