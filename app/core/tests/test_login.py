from django.conf import settings
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

#POST /api/login/ endpoint tests:
# auth par email + password
#SimpleJWT stores tokens in HttpOnly cookies

# - valid credentials: HTTP 200, create access and refresh cookies
# - secure cookies: verify httpOnly, secure, sameSite, and path attributes

# - invalid credentials or nonexistent user: HTTP 202, success=False
# - required fields missing or empty: HTTP 202, field-specific errors
# - protection CSRF : HTTP 403
# - unauthorized GET request: HTTP 405

class UserLoginTests(APITestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.url = reverse("login")
        self.password = "TestPassword123!"

        self.user = get_user_model().objects.create_user(
            username="testuser",
            email="test@example.com",
            password=self.password,
        )
        #initialize the CSRF cookie (== frontend request)
        self.client.get(reverse("csrf"))
        self.csrf_token = self.client.cookies["csrftoken"].value

    # check that valid credentials create JWT cookies without exposing the tokens
    def test_login_valid_credentials(self):
        response = self.client.post(self.url, {
            "email": "test@example.com",
            "password": self.password,
        }, format="json", HTTP_X_CSRFTOKEN=self.csrf_token)

        self.assertEqual(response.status_code, status.HTTP_200_OK) 
        self.assertIs(response.data["success"], True)
        self.assertEqual(response.data["detail"], "Connexion réussie.")     
        self.assertIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertIn(settings.JWT_REFRESH_COOKIE, response.cookies)
        self.assertNotIn("access", response.data)
        self.assertNotIn("refresh", response.data)

    #check that the JWT cookies have the correct security attributes
    def test_login_secure_cookies(self):
        response = self.client.post(self.url, {
            "email": "test@example.com",
            "password": self.password,
        }, format="json", HTTP_X_CSRFTOKEN=self.csrf_token)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        for cookie_name in (
            settings.JWT_ACCESS_COOKIE,
            settings.JWT_REFRESH_COOKIE,
        ):
            cookie = response.cookies[cookie_name]

            self.assertTrue(cookie["httponly"])
            self.assertTrue(cookie["secure"])
            self.assertEqual(cookie["samesite"], settings.JWT_COOKIE_SAMESITE)
            self.assertEqual(cookie["path"], settings.JWT_COOKIE_PATH)

    #an invalid password is rejected without creating a JWT cookie
    def test_login_invalid_password(self):
        response = self.client.post(self.url, {
            "email": "test@example.com",
            "password": "WrongPassword123!",
        }, format="json", HTTP_X_CSRFTOKEN=self.csrf_token)

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Email ou mot de passe incorrect.")
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)

    #check that a nonexistent email cannot log in
    def test_login_unknown_user(self):
        response = self.client.post(self.url, {
            "email": "unknown@example.com",
            "password": self.password,
        }, format="json", HTTP_X_CSRFTOKEN=self.csrf_token)

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Email ou mot de passe incorrect.")
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)  

    #connection without a token is refused
    def test_login_without_csrf(self):
        response = self.client.post(self.url, {
            "email": "test@example.com",
            "password": self.password,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)

    # check that a header with invalid CSRF gives a 403
    def test_login_invalid_csrf(self):
        response = self.client.post(self.url, {
            "email": "test@example.com",
            "password": self.password,
        }, format="json", HTTP_X_CSRFTOKEN="invalid-csrf-token")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)


    #case-insensitive email field
    def test_login_email_case_insensitive(self):
        response = self.client.post(
            self.url,
            {
                "email": "TEST@EXAMPLE.COM",
                "password": self.password,
            },
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertIn(settings.JWT_REFRESH_COOKIE, response.cookies)

    #the username can no longer be used to authenticate
    def test_login_with_username_rejected(self):
        response = self.client.post(
            self.url,
            {
                "username": "testuser",
                "password": self.password,
            },
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertIn("email", response.data["errors"])
        self.assertEqual(response.data["detail"], "Les données de connexion sont invalides.")
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)


    # email field required
    def test_login_missing_email(self):
        response = self.client.post(
            self.url,
            {
                "password": self.password,
            },
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertIn("email", response.data["errors"])

    #password field required
    def test_login_missing_password(self):
        response = self.client.post(
            self.url,
            {
                "email": "test@example.com",
            },
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertIs(response.data["success"], False)
        self.assertIn("password", response.data["errors"])

    def test_login_blank_fields(self):
        response = self.client.post(
            self.url,
            {
                "email": "",
                "password": "",
            },
            format="json",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertIn("email", response.data["errors"])
        self.assertIn("password", response.data["errors"])
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)

    #login endpoint accepts only POST; GET is refused with 405
    def test_login_get_not_allowed(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)