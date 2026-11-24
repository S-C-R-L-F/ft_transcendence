
from django.conf import settings
from django.test import TestCase
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from core.models import User


class PasswordChangeApiTest(TestCase):

    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)

        self.user = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="OldPassword123!",
        )

        self.url = reverse("password-change")

        self.client.get("/api/csrf/")
        self.csrf_token = self.client.cookies["csrftoken"].value

        refresh = RefreshToken.for_user(self.user)
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            refresh.access_token
        )

        self.payload = {
            "current_password": "OldPassword123!",
            "new_password": "NewPassword456!",
            "new_password_confirm": "NewPassword456!",
        }

    def post_password(self, data=None):
        return self.client.post(
            self.url,
            data if data is not None else self.payload,
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

    def test_password_change_success(self):
        response = self.post_password()

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertIs(response.data["success"], True)

        self.user.refresh_from_db()

        self.assertTrue(
            self.user.check_password("NewPassword456!")
        )
        self.assertFalse(
            self.user.check_password("OldPassword123!")
        )

    def test_wrong_current_password(self):
        self.payload["current_password"] = "WrongPassword123!"

        response = self.post_password()

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertIs(response.data["success"], False)
        self.assertIn(
            "current_password",
            response.data["errors"],
        )

        self.user.refresh_from_db()
        self.assertTrue(
            self.user.check_password("OldPassword123!")
        )

    def test_password_confirmation_mismatch(self):
        self.payload["new_password_confirm"] = "DifferentPassword456!"

        response = self.post_password()

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertIn(
            "new_password_confirm",
            response.data["errors"],
        )

    def test_weak_password(self):
        self.payload["new_password"] = "123"
        self.payload["new_password_confirm"] = "123"

        response = self.post_password()

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertIn(
            "new_password",
            response.data["errors"],
        )

    def test_requires_authentication(self):
        self.client.cookies.pop(
            settings.JWT_ACCESS_COOKIE,
            None,
        )

        response = self.post_password()

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_requires_csrf(self):
        response = self.client.post(
            self.url,
            self.payload,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )
