# /api/auth/session/ gives a new access token when the current one ends soon (< 30 s).
# So the token cannot end between this check and the real request of the front.

from datetime import timedelta

from django.conf import settings
from django.test import TestCase
from django.urls import reverse

from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from core.models.user import User


class AuthSessionRenewTests(TestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )
        self.client = APIClient()
        self.url = reverse("auth-session")

    def access_token(self, seconds):
        token = AccessToken.for_user(self.user)
        token.set_exp(lifetime=timedelta(seconds=seconds))
        return str(token)

    def test_access_far_from_expiry_is_kept(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = self.access_token(300)
        self.client.cookies[settings.JWT_REFRESH_COOKIE] = str(RefreshToken.for_user(self.user))

        response = self.client.post(self.url)

        self.assertIs(response.data["authenticated"], True)
        # no new cookie: the current access token is still good
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)

    def test_access_expiring_soon_is_renewed(self):
        old_access = self.access_token(10)
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = old_access
        self.client.cookies[settings.JWT_REFRESH_COOKIE] = str(RefreshToken.for_user(self.user))

        response = self.client.post(self.url)

        self.assertIs(response.data["authenticated"], True)
        self.assertIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        new_access = response.cookies[settings.JWT_ACCESS_COOKIE].value
        self.assertNotEqual(new_access, old_access)
        # the new token lasts much longer than the 30 s margin
        self.assertGreater(AccessToken(new_access)["exp"] - AccessToken(old_access)["exp"], 30)

    def test_access_expiring_soon_without_refresh_ends_session(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = self.access_token(10)

        response = self.client.post(self.url)

        # the front goes to /login instead of sending a request that would get a 401
        self.assertIs(response.data["authenticated"], False)
        self.assertIsNone(response.data["user"])

    def test_no_cookie_is_not_authenticated(self):
        response = self.client.post(self.url)

        self.assertIs(response.data["authenticated"], False)
