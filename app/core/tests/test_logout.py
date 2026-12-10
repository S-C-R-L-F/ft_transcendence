#basic tests:

# - valid logout: server returns 200
# - cookies removed: Set-Cookie expired the cookies at the correct path
# - blacklisted token
# - refresh impossible after logout: reusing an old refresh token produces a 401


from django.conf import settings
from django.contrib.auth import get_user_model

from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
from rest_framework_simplejwt.tokens import RefreshToken

from datetime import timedelta
from rest_framework_simplejwt.tokens import AccessToken
from unittest.mock import patch
from django.db import DatabaseError

#JTI: JWT ID: unique ID used to find the token in the database

class LogoutTests(APITestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)

        self.user = get_user_model().objects.create_user(
            username="testlogout",
            email="testlogout@example.com",
            password="TestPassword123!",
        )

        # initialize CSRF :
        self.client.get("/api/csrf/", secure=True)

        self.csrf_token = self.client.cookies["csrftoken"].value

        #connect with valid CSRF
        response = self.client.post(
            "/api/login/",
            {
                "email": "testlogout@example.com",
                "password": "TestPassword123!",
            },
            format="json",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        #copy of the old refresh token
        self.refresh_token = self.client.cookies[
            settings.JWT_REFRESH_COOKIE
        ].value

    #1st test: valid logout
    def test_logout_valid(self):
        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["detail"],
            "Déconnexion réussie",
        )


    #2nd test: cookie removal:
    def test_logout_deletes_jwt_cookies(self):
        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        for cookie_name in (
            settings.JWT_ACCESS_COOKIE,
            settings.JWT_REFRESH_COOKIE,
        ):
            self.assertIn(cookie_name, response.cookies)

            cookie = response.cookies[cookie_name]

            self.assertEqual(cookie.value, "")
            self.assertEqual(cookie["max-age"], 0)
            self.assertEqual(cookie["path"], settings.JWT_COOKIE_PATH)

    # 3rd test: refresh token is blacklisted:
    # verify the data recorded by SimpleJWT directly
    def test_logout_blacklists_refresh_token(self):
        # retrieve the JTI before blacklisting the token
        token = RefreshToken(self.refresh_token)
        jti = token["jti"]

        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # verify that the corresponding token is blacklisted
        self.assertTrue(
            BlacklistedToken.objects.filter(
                token__jti=jti
            ).exists()
        )

    # 4th test: old refresh token refused
    def test_refresh_rejected_after_logout(self):
        # log out the user
        logout_response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            logout_response.status_code,
            status.HTTP_200_OK,
        )

        # reuse of the old refresh token
        self.client.cookies[
            settings.JWT_REFRESH_COOKIE
        ] = self.refresh_token

        response = self.client.post(
            "/api/token/refresh/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    #logout without refresh token -> HTTP 200
    def test_logout_without_refresh_token(self):
        # Remove only the refresh token from the simulated browser.
        self.client.cookies.pop(settings.JWT_REFRESH_COOKIE, None)

        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertIn(settings.JWT_REFRESH_COOKIE, response.cookies)

    #logout with invalid refresh token -> HTTP 200
    def test_logout_with_invalid_refresh_token(self):
        self.client.cookies[settings.JWT_REFRESH_COOKIE] = "invalid-token"

        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.cookies[settings.JWT_REFRESH_COOKIE].value,
            "",
        )

    # logout with expired refresh token -> HTTP 200
    def test_logout_with_expired_refresh_token(self):
        token = RefreshToken.for_user(self.user)
        token.set_exp(lifetime=timedelta(seconds=-1))

        self.client.cookies[settings.JWT_REFRESH_COOKIE] = str(token)

        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.cookies[settings.JWT_REFRESH_COOKIE].value,
            "",
        )

    # logout with an already-blacklisted refresh token -> HTTP 200
    def test_logout_with_blacklisted_refresh_token(self):
        token = RefreshToken(self.refresh_token)
        token.blacklist()

        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.cookies[settings.JWT_REFRESH_COOKIE].value,
            "",
        )

# logout with an expired access token -> HTTP 200
    def test_logout_with_expired_access_token(self):
        access = AccessToken.for_user(self.user)
        access.set_exp(lifetime=timedelta(seconds=-1))

        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(access)

        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

#logout without CSRF -> HTTP 403
    def test_logout_without_csrf_header(self):
        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        # rejected request does not blacklist the refresh token
        jti = RefreshToken(self.refresh_token)["jti"]

        self.assertFalse(
            BlacklistedToken.objects.filter(token__jti=jti).exists()
        )

#logout with invalid CSRF -> HTTP 403
    def test_logout_with_invalid_csrf_header(self):
        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN="invalid-csrf-token",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

#logout with a bad HTTPS origin -> HTTP 403
    def test_logout_with_invalid_origin(self):
        response = self.client.post(
        "/api/logout/",
        secure=True,
        HTTP_ORIGIN="https://toto.origin",
        HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

# repeated logout -> HTTP 200
    def test_logout_twice(self):
        # first logout
        first_response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            first_response.status_code,
            status.HTTP_200_OK,
        )

        # second logout with the same client
        second_response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            second_response.status_code,
            status.HTTP_200_OK,
        )

# simulated database error: no false HTTP 200 success; exception must propagate
    def test_logout_blacklist_database_error(self):
        with patch.object(
            RefreshToken,
            "blacklist",
            side_effect=DatabaseError("database error"),
        ):
            with self.assertRaises(DatabaseError):
                self.client.post(
                    "/api/logout/",
                    secure=True,
                    HTTP_ORIGIN="https://testserver",
                    HTTP_X_CSRFTOKEN=self.csrf_token,
                )

