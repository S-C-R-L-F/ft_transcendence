
from django.conf import settings
from django.urls import reverse
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from core.models.user import User


class UserProfileUpdateTests(APITestCase):

    def setUp(self):
        # on force l'activation des vérification csrf pour ses tests, désactivé par défaut par APITestCase
        self.client = APIClient(enforce_csrf_checks=True)
    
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

        self.url = reverse("current-user")

    def authenticate(self, user, with_csrf=True):
        refresh = RefreshToken.for_user(user)
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            refresh.access_token
        )

        if with_csrf:
            self.client.get(reverse("csrf"))
            return self.client.cookies["csrftoken"].value

        return None

    def patch_profile(self, data, csrf_token=None):
        headers = {}

        if csrf_token:
            headers["HTTP_X_CSRFTOKEN"] = csrf_token

        return self.client.patch(
            self.url,
            data,
            format="json",
            **headers,
        )

    def test_update_username(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "username": "NouveauToto",
                "current_password": "Password123!",
            },
            csrf,
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "NouveauToto")
        self.assertEqual(self.user.email, "toto@example.com")

    def test_update_email(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "email": "NOUVEAU@EXAMPLE.COM",
                "current_password": "Password123!",
            },
            csrf,
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, "nouveau@example.com")

    def test_update_username_and_email(self):
        csrf = self.authenticate(self.user)
        old_password_hashed= self.user.password

        response = self.patch_profile({
            "username": "NouveauToto",
            "email": "nouveau@example.com",
            "current_password": "Password123!",
        }, csrf)

        self.assertEqual(response.status_code, 200)
        self.assertIs(response.data["success"], True)
        self.assertEqual(response.data["detail"], "Profil mis à jour.")
        self.assertEqual(response.data["user"]["username"], "NouveauToto")
        self.assertEqual(response.data["user"]["email"], "nouveau@example.com")

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "NouveauToto")
        self.assertEqual(self.user.email, "nouveau@example.com")
        self.assertEqual(self.user.password, old_password_hashed)
        self.assertTrue(self.user.check_password("Password123!"))
        self.assertNotIn("current_password", response.data)
        self.assertNotIn("current_password", response.data["user"])
        self.assertNotIn("password", response.data["user"])


    def test_duplicate_username_case_insensitive(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "username": "autreuser",
                "current_password": "Password123!",
            },
            csrf,
        )
        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("username", response.data["errors"])


    def test_duplicate_email_case_insensitive(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "email": "AUTRE@example.com",
                "current_password":"Password123!",
            },
            csrf,
        )
        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("email", response.data["errors"])


    def test_change_own_username_case(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "username": "TOTO123",
                "current_password": "Password123!",
            },
            csrf,
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "TOTO123")

    def test_invalid_email(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "email": "invalid-email",
                "current_password":"Password123!",
            },
            csrf,
        )
        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("email", response.data["errors"])


    def test_update_unauthenticated(self):
        response = self.patch_profile(
            {
                "username": "NouveauToto",
                "current_password": "Password123!",
            }
        )

        self.assertEqual(response.status_code, 401)

    def test_update_without_csrf(self):
        self.authenticate(self.user, with_csrf=False)

        # on vérifie bien que le browser de test ne possède pas de cookie csrf
        self.assertNotIn("csrftoken", self.client.cookies)

        response = self.patch_profile(
            {
                "username": "NouveauToto",
                "current_password": "Password123!",
            }
        )

        self.assertEqual(response.status_code, 403)
        #la requête étant refusée, rien ne doit être updaté en base
        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "Toto123")

    def test_cannot_edit_other_user(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "username": "NouveauToto",
                "current_password": "Password123!",
            },
            csrf,
        )

        self.assertEqual(response.status_code, 200)

        self.other_user.refresh_from_db()
        self.assertEqual(self.other_user.username, "AutreUser")

    def test_cannot_modify_sensitive_fields(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile({
            "is_staff": True,
            "is_superuser": True,
            "password": "NotMyPassword123!",
        }, csrf)

        self.user.refresh_from_db()

        self.assertFalse(self.user.is_staff)
        self.assertFalse(self.user.is_superuser)
        self.assertTrue(self.user.check_password("Password123!"))
        self.assertEqual(response.status_code, 200)
        self.assertIs(response.data["success"], True)
        self.assertNotIn("password", response.data["user"])
        self.assertNotIn("is_staff", response.data["user"])
        self.assertNotIn("is_superuser", response.data["user"])

    # tester un jeton csrf invalide
    def test_update_invalid_csrf(self):
        self.authenticate(self.user)

        response = self.patch_profile(
            {
                "username": "NouveauToto",
                "current_password": "Password123!",
            },
            csrf_token="invalid-token",
        )

        self.assertEqual(response.status_code, 403)

    #tester une origine non autorisée
    def test_update_invalid_origin(self):
        csrf = self.authenticate(self.user)

        response = self.client.patch(
            self.url,
            {
                "username": "NouveauToto",
                "current_password": "Password123!",
            },
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
            HTTP_ORIGIN="https://malicious.example",
        )

        self.assertEqual(response.status_code, 403)


    def test_username_too_short(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "username": "Toto",
                "current_password": "Password123!",
            },
            csrf,
        )

        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("username", response.data["errors"])

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "Toto123")


    def test_username_too_long(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "username": "UsernameTooLong123",
                "current_password":"Password123!",
            },
            csrf,
        )

        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("username", response.data["errors"])

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "Toto123")


    def test_username_invalid_characters(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {
                "username": "Toto_123",
                "current_password":"Password123!",
            },
            csrf,
        )

        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("username", response.data["errors"])

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "Toto123")



    def test_update_username_without_password(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {"username": "NouveauToto"},
            csrf,
        )

        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("current_password", response.data["errors"])
        self.assertEqual(
            response.data["errors"]["current_password"][0],
            "Le mot de passe actuel est obligatoire.",
        )

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "Toto123")


    def test_update_email_without_password(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile(
            {"email": "nouveau@example.com"},
            csrf,
        )

        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("current_password", response.data["errors"])
        self.assertEqual(
            response.data["errors"]["current_password"][0],
            "Le mot de passe actuel est obligatoire.",
        )

        self.user.refresh_from_db()
        self.assertEqual(self.user.email, "toto@example.com")


    def test_update_with_incorrect_password(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile({
            "username": "NouveauToto",
            "email": "nouveau@example.com",
            "current_password": "WrongPassword123!",
        }, csrf)

        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("current_password", response.data["errors"])
        self.assertEqual(
            response.data["errors"]["current_password"][0],
            "Le mot de passe actuel est incorrect.",
        )

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "Toto123")
        self.assertEqual(self.user.email, "toto@example.com")
        self.assertTrue(self.user.check_password("Password123!"))


    def test_update_with_empty_password(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile({
            "username": "NouveauToto",
            "current_password": "",
        }, csrf)

        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("current_password", response.data["errors"])

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "Toto123")


    def test_update_with_null_password(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile({
            "email": "nouveau@example.com",
            "current_password": None,
        }, csrf)

        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("current_password", response.data["errors"])

        self.user.refresh_from_db()
        self.assertEqual(self.user.email, "toto@example.com")


    def test_update_with_password_containing_spaces(self):
        password = " Password123! "

        self.user.set_password(password)
        self.user.save(update_fields=["password"])

        csrf = self.authenticate(self.user)

        response = self.patch_profile({
            "username": "NouveauToto",
            "current_password": password,
        }, csrf)

        self.assertEqual(response.status_code, 200)

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "NouveauToto")
        self.assertTrue(self.user.check_password(password))


    def test_update_with_extra_spaces_in_password(self):
        csrf = self.authenticate(self.user)

        response = self.patch_profile({
            "username": "NouveauToto",
            "current_password": " Password123! ",
        }, csrf)

        self.assertEqual(response.status_code, 202)
        self.assertIs(response.data["success"], False)
        self.assertIn("current_password", response.data["errors"])

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "Toto123")