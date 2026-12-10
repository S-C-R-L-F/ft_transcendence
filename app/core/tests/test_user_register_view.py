from rest_framework import status
from rest_framework.test import APITestCase
#APITestCase extends the Django test system
#and exposes an HTTP client for the API

from core.models.user import User


class UserRegisterViewTest(APITestCase):

    #check a valid registration
    #returns HTTP 201 Created,
    #returns public information,
    #never returns the password,
    # and correctly creates the user in the database
    def test_register_user_success(self):
        data = {
            "username": "testuser",
            "email": "test@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }
        #build a test request
        response = self.client.post(
            "/api/register/",
            data,
            format="json",
        )
        # format=json avoids using json.dumps(data)
        # nor add content-type: application/json

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )
        self.assertIs(response.data["success"], True)
        self.assertEqual(response.data["detail"], "Inscription réussie.")
        self.assertIn("id", response.data)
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
        self.assertNotIn("errors", response.data)

        self.assertTrue(
            User.objects.filter(
                username="testuser",
                email="test@example.com",
            ).exists()
        )


    # check that an invalid email address is refused by the API,
    #returns a 202,
    # expose an error associated with the email field
    def test_register_user_invalid_email(self):
        data = {
            "username": "testuser",
            "email": "invalid-email",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }

        # APITestCase provides an HTTP client suitable for APIs
        # format="json" automatically serializes the data as JSON
        # and adds the appropriate content type
        response = self.client.post(
            "/api/register/",
            data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Les données d'inscription sont invalides.")
        self.assertIn("email", response.data["errors"])
        self.assertFalse(User.objects.filter(username="testuser").exists())

    # check that two different passwords prevent account creation,
    #returns a 202 and exposes an error on password_confirm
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
            status.HTTP_202_ACCEPTED,
        )
        self.assertIs(response.data["success"], False)
        self.assertIn("password_confirm", response.data["errors"])
        self.assertEqual(User.objects.count(), 0)

    # check that an already-used address blocks creation of a second user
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
            status.HTTP_202_ACCEPTED,
        )
        self.assertIs(response.data["success"], False)
        self.assertIn("email", response.data["errors"])
        self.assertEqual(User.objects.count(), 1)
        self.assertFalse(User.objects.filter(username="newuser").exists())
        self.assertEqual(
            str(response.data["errors"]["email"][0]),
            "Cette adresse email est déjà utilisée.",
        )


    # check the endpoint with a method other than POST (here get() corresponds to GET)
    def test_register_get_not_allowed(self):
        response = self.client.get("/api/register/")

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    # check that an already-used username prevents registration
    def test_register_user_duplicate_username(self):
        # create an existing user
        User.objects.create_user(
            username="existinguser",
            email="existing@example.com",
            password="ExistingPassword123!",
        )

        # try to create another user with the same username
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

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertIs(response.data["success"], False)
        # the error must be associated with the username field
        self.assertIn("username", response.data["errors"])
        # the second user should not have been created: only one result should remain in the query
        self.assertEqual(
            User.objects.filter(username="existinguser").count(),
            1,
        )
        self.assertFalse(
            User.objects.filter(email="new@example.com").exists()
        )

    def test_register_duplicate_username_case_insensitive(self):
        User.objects.create_user(
            username="Toto123",
            email="toto@example.com",
            password="Password123!",
        )

        response = self.client.post(
            "/api/register/",
            {
                "username": "toto123",
                "email": "autre@example.com",
                "password": "Password123!",
                "password_confirm": "Password123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertIn("username", response.data["errors"])
        self.assertEqual(User.objects.count(), 1)

    def test_register_duplicate_email_case_insensitive(self):
        User.objects.create_user(
            username="Toto123",
            email="Toto@Example.com",
            password="Password123!",
        )

        response = self.client.post(
            "/api/register/",
            {
                "username": "AutreUser",
                "email": "toto@example.com",
                "password": "Password123!",
                "password_confirm": "Password123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertIn("email", response.data["errors"])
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
        self.assertIs(response.data["success"], True)
        user = User.objects.get(username="TestUser")
        self.assertEqual(
            user.email,
            "test@example.com",
        )
        self.assertEqual(
            response.data["email"],
            "test@example.com",
        )