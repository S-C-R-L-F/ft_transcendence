from django.conf import settings
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

# tests endpoint POST /api/login/ :
# auth par email + password
# simplejwt stock les tokens dans des cookies httponly

# - identifiants valides : HTTP 200, création des cookies access et refresh
# - cookies sécurisés : vérification des attributs httpOnly, secure, sameSite et path

# - identifiants invalides ou utilisateur inexistant : HTTP 202, success=False
# - champs obligatoires manquants ou vides : HTTP 202, erreurs par champ
# - protection CSRF : HTTP 403
# - requête GET non autorisée : HTTP 405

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
        #init du cookie csrf (== requête front)
        self.client.get(reverse("csrf"))
        self.csrf_token = self.client.cookies["csrftoken"].value

    # check que identifiants valides créént bien les cookies jwt sans exposer les tokens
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

    #check que les cookies jwt ont les bons attributs de sécurité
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

    #un mdp invalid est refusé sans créer de cookie jwt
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

    #check qu'un email inexistant ne peut pas se connecter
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

    #connexion sans token refusée
    def test_login_without_csrf(self):
        response = self.client.post(self.url, {
            "email": "test@example.com",
            "password": self.password,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)

    # check qu'un header avec CSRF invalide une 403
    def test_login_invalid_csrf(self):
        response = self.client.post(self.url, {
            "email": "test@example.com",
            "password": self.password,
        }, format="json", HTTP_X_CSRFTOKEN="invalid-csrf-token")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)


    #insensible à la casse sur champ email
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

    #le username ne fonctionne plus pour s'authentifer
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


    # champ email obligatoire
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

    #champ password obligatoire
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

    # endpoint login accepte uniquement POST, GET refuse avec une 405
    def test_login_get_not_allowed(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
        self.assertNotIn(settings.JWT_ACCESS_COOKIE, response.cookies)
        self.assertNotIn(settings.JWT_REFRESH_COOKIE, response.cookies)