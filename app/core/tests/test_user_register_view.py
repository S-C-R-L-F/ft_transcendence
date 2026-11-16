from rest_framework import status
from rest_framework.test import APITestCase
#APITestCase etend le systeme de tests django
# et expose un client http pour api

from core.models.user import User


class UserRegisterViewTest(APITestCase):

    # check qu'une inscription valide
    # retourne un HTTP 201 created,
    # renvoie les informations publiques,
    # ne renvoie jamais le mot de passe,
    # et crée bien l'utilisateur en base
    def test_register_user_success(self):
        data = {
            "username": "testuser",
            "email": "test@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }
        #on construit une requête de test 
        response = self.client.post(
            "/api/register/",
            data,
            format="json",
        )
        # format = json évite de faire un json.dumps(data)
        # ni ajouter content-type: application/json

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertEqual(
            response.data["username"],
            "testuser",
        )

        self.assertEqual(
            response.data["email"],
            "test@example.com",
        )

        self.assertNotIn("password", response.data)
        self.assertNotIn("password_confirm", response.data)

        self.assertTrue(
            User.objects.filter(
                username="testuser",
                email="test@example.com",
            ).exists()
        )


    # check qu'une adresse mail invalide est refusé par l'api,
    # retourne un 400 bad request,
    # expose une erreur associée au champ email
    def test_register_user_invalid_email(self):
        data = {
            "username": "testuser",
            "email": "invalid-email",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }

        # APITestCase fournit un client HTTP adapté aux API
        # format="json" sérialise automatiquement les données en JSON
        # et ajoute le content-type approprié
        response = self.client.post(
            "/api/register/",
            data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertIn("email", response.data)

    # check que les 2 mots de passe différents empêchent la création de compte,
    # return un 400, expose une erreur sur password_confirm
    def test_register_user_password_mismatch(self):
        data = {
            "username": "testuser",
            "email": "test@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "DifferentPassword123!",
        }

        response = self.client.post(
            "/api/register/",
            data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertIn(
            "password_confirm",
            response.data,
        )

    # check qu'une adresse déjà utilisée bloque la création d'un second user
    def test_register_user_duplicate_email(self):
        User.objects.create_user(
            username="existinguser",
            email="test@example.com",
            password="ExistingPassword123!",
        )

        data = {
            "username": "newuser",
            "email": "test@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }

        response = self.client.post(
            "/api/register/",
            data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertIn("email", response.data)

    # check de l'endpoint sur autre méthod que post (ici get() correspond à la méthode GET) 
    def test_register_get_not_allowed(self):
        response = self.client.get("/api/register/")

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    # check qu'un username déjà utilisé empêche l'inscription
    def test_register_user_duplicate_username(self):
        # crée un utilisateur existant
        User.objects.create_user(
            username="existinguser",
            email="existing@example.com",
            password="ExistingPassword123!",
        )

        # on tente de créer un autre utilisateur avec le même username
        data = {
            "username": "existinguser",
            "email": "new@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }

        response = self.client.post(
            "/api/register/",
            data,
            format="json",
        )

        #l4API doit refuser l'inscription
        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        # l'erreur doit être associée au champ username
        self.assertIn("username", response.data)

        # le deuxième utilisateur ne doit pas avoir été créé : on ne doit avoir qu'un result à la querry
        self.assertEqual(
            User.objects.filter(username="existinguser").count(),
            1,
        )

        self.assertFalse(
            User.objects.filter(email="new@example.com").exists()
        )

    def test_register_duplicate_username_case_insensitive(self):
        User.objects.create_user(
            username="Toto",
            email="toto@example.com",
            password="Password123!"
        )

        response = self.client.post("/api/register/", {
            "username": "toto",
            "email": "autre@example.com",
            "password": "Password123!",
            "password_confirm": "Password123!"
        }, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.data)
        self.assertEqual(User.objects.count(), 1)

    def test_register_duplicate_email_case_insensitive(self):
        User.objects.create_user(
            username="Toto",
            email="Toto@Example.com",
            password="Password123!"
        )

        response = self.client.post("/api/register/", {
            "username": "AutreUser",
            "email": "toto@example.com",
            "password": "Password123!",
            "password_confirm": "Password123!"
        }, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)
        self.assertEqual(User.objects.count(), 1)


    def test_register_normalizes_email(self):
        data = {
            "username": "TestUser",
            "email": "TEST@EXAMPLE.COM",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }

        response = self.client.post(
            "/api/register/",
            data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        user = User.objects.get(username="TestUser")

        self.assertEqual(
            user.email,
            "test@example.com",
        )

        self.assertEqual(
            response.data["email"],
            "test@example.com",
        )