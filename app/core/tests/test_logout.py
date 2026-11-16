# tests de base :

# - déconnexion valide : serveur renvoie une 200
# - cookies supprimés : set-cookie expire les cookies au bon path
# - blacklisted token
# - refresh impossible après logout : réinjecter un ancien refresh token pour produire un 401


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

#JTI : JWT ID : id unique pour retrouver token dans base de données

class LogoutTests(APITestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)

        self.user = get_user_model().objects.create_user(
            username="testlogout",
            email="testlogout@example.com",
            password="TestPassword123!",
        )

        # init CSRF :
        self.client.get("/api/csrf/", secure=True)

        self.csrf_token = self.client.cookies["csrftoken"].value

        # connecter avec le CSRF valide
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

        # copie de l'ancien refresh token
        self.refresh_token = self.client.cookies[
            settings.JWT_REFRESH_COOKIE
        ].value

    #1er test : déconnexion valide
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


    # 2e test suppression de cookies :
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

    # 3e test : refresh token est blacklisté : 
    # on vérifie directement les données enregistrées par simplejwt
    def test_logout_blacklists_refresh_token(self):
        # on récupère le JTI avant de blacklister le token
        token = RefreshToken(self.refresh_token)
        jti = token["jti"]

        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # vérifier que le token correspondant est bien blacklisté
        self.assertTrue(
            BlacklistedToken.objects.filter(
                token__jti=jti
            ).exists()
        )

    # 4e test : ancien refresh token refusé
    def test_refresh_rejected_after_logout(self):
        # on déconnecte l'utilisateur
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

        # réutilisation de l'ancien refresh token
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

    # logout sans refresh token -> HTTP 200
    def test_logout_without_refresh_token(self):
        # Retire uniquement le refresh token du navigateur simulé.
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

    # logout avec refresh invalide -> HTTP 200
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

    # logout avec refresh expiré -> HTTP 200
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

    # logout avec refresh déjà blacklisté -> HTTP 200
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

# logout avec access token expiré -> HTTP 200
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

# logout sans CSRF -> HTTP 403
    def test_logout_without_csrf_header(self):
        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        # requête rejetée ne blacklist pas le refresh token
        jti = RefreshToken(self.refresh_token)["jti"]

        self.assertFalse(
            BlacklistedToken.objects.filter(token__jti=jti).exists()
        )

# logout avec CSRF invalide -> HTTP 403
    def test_logout_with_invalid_csrf_header(self):
        response = self.client.post(
            "/api/logout/",
            secure=True,
            HTTP_ORIGIN="https://testserver",
            HTTP_X_CSRFTOKEN="invalid-csrf-token",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

# logout avec mauvaise origine HTTPS -> HTTP 403
    def test_logout_with_invalid_origin(self):
        response = self.client.post(
        "/api/logout/",
        secure=True,
        HTTP_ORIGIN="https://toto.origin",
        HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

# déconnexion répétée -> HTTP 200
    def test_logout_twice(self):
        # première déconnexion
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

        # deuxième déconnexion avec le même client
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

# erreur simulée de base de données	pas de faux succès HTTP 200 : exception doit remonter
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

