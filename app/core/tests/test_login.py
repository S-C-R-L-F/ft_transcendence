from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

#identifiants valides : response 200 et génération jwt
#mauvais mdp : 401
# user non registered : 401
# quand le front end envoie une requête type
# POST /api/login/
# Content-Type: application/json
# "username":"toto"
# "password":"plop"
# simple répond avec un statut http 200 et un json avec les refresh et access token générés

class UserLoginTests(APITestCase):
    def setUp(self):
        self.url = reverse("login")
        self.password = "TestPassword123!"

        self.user = get_user_model().objects.create_user(
            username="testuser",
            email="test@example.com",
            password=self.password,
        )

    def test_login_valid_credentials(self):
        response = self.client.post(self.url, {
            "username": "testuser",
            "password": self.password,
        }, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_login_invalid_password(self):
        response = self.client.post(self.url, {
            "username": "testuser",
            "password": "WrongPassword123!",
        }, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_unknown_user(self):
        response = self.client.post(self.url, {
            "username": "unknown",
            "password": self.password,
        }, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
