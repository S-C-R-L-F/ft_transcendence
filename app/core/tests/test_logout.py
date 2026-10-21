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
                "username": "testlogout",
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

# logout sans refresh token 							-> HTTP 200
# logout avec refresh invalide							-> HTTP 200
# logout avec refresh expiré							-> HTTP 200
# logout avec refresh déjà blacklisté					-> HTTP 200
# logout avec access token expiré						-> HTTP 200
# logout sans CSRF										-> HTTP 403
# logout avec CSRF invalide								-> HTTP 403
# logout avec mauvaise origine HTTPS 					-> HTTP 403
# déconnexion répétée									-> HTTP 200
# erreur simulée de base de données	pas de faux succès 	-> HTTP 200

