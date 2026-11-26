#cas principaux de consultation
# utilisation de jwt, mais juste TU insuffisant, il faudra tester manuellement chemin utilisateur : parcours login et règles csrf
from django.conf import settings
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework import status

from core.models.user import User


class UserProfileTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username="Toto123",
            email="toto@example.com",
            password="Password123!",
        )

        self.other_user = User.objects.create_user(
            username="AutreUser",
            email="autre@example.com",
            password="Password123!",
        )

    def authenticate(self, user):
        refresh = RefreshToken.for_user(user)
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            refresh.access_token
        )

    def test_me_authenticated(self):
        self.authenticate(self.user)

        response = self.client.get(reverse("current-user"))

        self.assertEqual(response.status_code, 200)
        self.assertIs(response.data["success"], True)
        self.assertEqual(response.data["user"]["id"], self.user.id)
        self.assertEqual(response.data["user"]["username"], "Toto123")
        self.assertEqual(response.data["user"]["email"], "toto@example.com")
        self.assertIsNone(response.data["user"]["avatar"])
        self.assertNotIn("password", response.data["user"])

    def test_me_unauthenticated(self):
        response = self.client.get(reverse("current-user"))

        self.assertEqual(response.status_code, 401)

    def test_profile_authenticated(self):
        self.authenticate(self.user)

        response = self.client.get(
            reverse("user-profile", kwargs={"id": self.other_user.id})
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["username"],
            self.other_user.username
        )
        self.assertNotIn("email", response.data)
        self.assertNotIn("password", response.data)

    def test_profile_not_found(self):
        self.authenticate(self.user)

        response = self.client.get(
            reverse("user-profile", kwargs={"id": 999999})
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
            )
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Utilisateur introuvable.")

    def test_profile_unauthenticated(self):
        response = self.client.get(
            reverse("user-profile", kwargs={"id": self.user.id})
        )

        self.assertEqual(response.status_code, 401)

    def test_me_only_returns_current_user(self):
        self.authenticate(self.other_user)

        response = self.client.get(reverse("current-user"))

        self.assertEqual(response.status_code, 200)
        self.assertIs(response.data["success"], True)
        self.assertEqual(response.data["user"]["id"], self.other_user.id)
        self.assertEqual(response.data["user"]["email"], self.other_user.email)
