
from datetime import timedelta

from django.test import TestCase
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken


from core.models import User


class AuthSessionTest(TestCase):

    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)

        self.user = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )

        self.url = "/api/auth/session/"

        # Initialiser le cookie CSRF, comme le fait le frontend.
        self.client.get("/api/csrf/")
        self.csrf_token = self.client.cookies["csrftoken"].value

    def post_session(self):
        return self.client.post(
            self.url,
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

    def test_no_tokens(self):
        response = self.post_session()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {
            "authenticated": False,
            "user": None,
        })

    def test_valid_access_token(self):
        refresh = RefreshToken.for_user(self.user)
        self.client.cookies["access_token"] = str(
            refresh.access_token
        )

        response = self.post_session()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["authenticated"])
        self.assertEqual(
            response.data["user"]["id"],
            self.user.pk,
        )
        self.assertEqual(response.data["user"]["username"], self.user.username)
        self.assertEqual(response.data["user"]["email"], self.user.email)
        self.assertIsNone(response.data["user"]["avatar"])
        self.assertIn("date_joined", response.data["user"])

    def test_expired_access_valid_refresh(self):
        refresh = RefreshToken.for_user(self.user)
        access = refresh.access_token

        # Simuler un access token déjà expiré.
        access.set_exp(
            lifetime=timedelta(seconds=-10)
        )

        self.client.cookies["access_token"] = str(access)
        self.client.cookies["refresh_token"] = str(refresh)

        response = self.post_session()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["authenticated"])

        # Le serveur a renvoyé un nouvel access token.
        self.assertIn("access_token", response.cookies)
        self.assertTrue(
            response.cookies["access_token"]["httponly"]
        )
        self.assertTrue(
            response.cookies["access_token"]["secure"]
        )
        self.assertEqual(
            response.cookies["access_token"]["samesite"],
            "Lax",
        )
        self.assertEqual(
            response.cookies["access_token"]["path"],
            "/api/",
        )

        # Le refresh token ne doit pas être renouvelé.
        self.assertNotIn("refresh_token", response.cookies)
        self.assertEqual(response.data["user"]["id"], self.user.pk)
        self.assertIsNone(response.data["user"]["avatar"])

    def test_missing_access_valid_refresh(self):
        refresh = RefreshToken.for_user(self.user)
        self.client.cookies["refresh_token"] = str(refresh)

        response = self.post_session()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["authenticated"])
        self.assertIn("access_token", response.cookies)
        self.assertEqual(response.data["user"]["id"], self.user.pk)
        self.assertIsNone(response.data["user"]["avatar"])

    def test_invalid_refresh_token(self):
        self.client.cookies["refresh_token"] = "invalid-token"

        response = self.post_session()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data["authenticated"])
        self.assertIsNone(response.data["user"])

    def test_blacklisted_refresh_token(self):
        refresh = RefreshToken.for_user(self.user)
        self.client.cookies["refresh_token"] = str(refresh)

        refresh.blacklist()

        response = self.post_session()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data["authenticated"])

    def test_missing_csrf_is_rejected(self):
        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_get_method_not_allowed(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    def test_valid_access_token_with_avatar(self):
        self.user.avatar = "avatars/test-avatar.png"
        self.user.save(update_fields=["avatar"])

        refresh = RefreshToken.for_user(self.user)
        self.client.cookies["access_token"] = str(
            refresh.access_token
        )

        response = self.post_session()
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["authenticated"])

        expected_url = reverse("user-avatar", kwargs={"id": self.user.id})
        expected_url = f"{expected_url}?v=test-avatar.png"
        self.assertEqual(
            response.data["user"]["avatar"],
            expected_url,
        )