# 7 tests to plan
# - without a JWT cookie (401)
# - with a valid access token (200)
# - with an expired access token (401)
# - with a refresh token used as an access token (401)
# - authenticated POST without CSRF (403)
# - authenticated POST with valid CSRF (200)
# - authenticated POST with invalid CSRF (403)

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


# temporary view using DRF authentication and permissions
class ProtectedTestView(APIView):
    def get(self, request):
        return Response({"username": request.user.username})

    def post(self, request):
        return Response({"detail": "Action autorisée."})


# routes accessible only during these tests
urlpatterns = [
    path("test/protected/", ProtectedTestView.as_view(), name="test_protected"),
    path("test/csrf/", csrf_cookie, name="test_csrf"),
]


@override_settings(ROOT_URLCONF=__name__) # decorator to limit routes only to those declared in this test file
#__name__ is a Python variable containing the name of the current module (here "core.tests.test_authentication".)
class CookieJWTAuthenticationTests(APITestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.url = reverse("test_protected")

		# create the test user
        self.user = get_user_model().objects.create_user(
            username="testuser",
            email="test@example.com",
            password="TestPassword123!",
        )
		# create its access token
        self.access = AccessToken.for_user(self.user)

        # initialize the CSRF cookie.
        self.client.get(reverse("test_csrf"))
        self.csrf_token = self.client.cookies["csrftoken"].value

    # verifies that a user without a JWT cookie is refused (401)
    def test_auth_without_cookie(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # verifies that a valid access token allows access to the endpoint and identifies the user
    def test_auth_valid_access_token(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "testuser")

    # verifies that an expired access token is refused: 401
    def test_auth_expired_access_token(self):
        self.access.set_exp(lifetime=timedelta(seconds=-1)) # negative exp time, so the token has already expired for the test
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # check that a refresh token cannot serve as an access token
    def test_auth_refresh_as_access(self):
        refresh = RefreshToken.for_user(self.user)
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(refresh)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # verify that an authenticated POST without CSRF is correctly refused (403)
    def test_auth_post_without_csrf(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # check that an authenticated POST with valid CSRF is authorized
    def test_auth_post_valid_csrf(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

		# create the view request
        response = self.client.post(
            self.url,
            {},
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # check that an authenticated POST with invalid CSRF is refused (403)
    def test_auth_post_invalid_csrf(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(self.access)

        response = self.client.post(
            self.url,
            {},
            format="json",
            HTTP_X_CSRFTOKEN="invalid-csrf-token",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)