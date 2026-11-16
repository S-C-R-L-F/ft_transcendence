from django.test import TestCase

from core.models.user import User
from core.serializers.user import UserRegisterSerializer


class UserRegisterSerializerTest(TestCase):

    def make_data(self, username="TestUser123", email="test@example.com", password="StrongPassword123!"):
        return {
            "username": username,
            "email": email,
            "password": password,
            "password_confirm": password,
        }

    def test_valid_user_data(self):
        data = {
            "username": "testuser",
            "email": "test@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }

        serializer = UserRegisterSerializer(data=data)

        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_invalid_email(self):
        data = {
            "username": "testuser",
            "email": "invalid-email",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("email", serializer.errors)

    def test_password_confirmation_mismatch(self):
        data = {
            "username": "testuser",
            "email": "test@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "DifferentPassword123!",
        }

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("password_confirm", serializer.errors)

    def test_weak_password(self):
        data = {
            "username": "testuser",
            "email": "test@example.com",
            "password": "123",
            "password_confirm": "123",
        }

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("password", serializer.errors)

    def test_duplicate_email(self):
        User.objects.create_user(
            username="existinguser",
            email="test@example.com",
            password="StrongPassword123!",
        )

        data = {
            "username": "newuser",
            "email": "test@example.com",
            "password": "AnotherStrongPassword123!",
            "password_confirm": "AnotherStrongPassword123!",
        }

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("email", serializer.errors)
        self.assertEqual(
            str(serializer.errors["email"][0]),
            "Cette adresse email est déjà utilisée."
        )

    def test_duplicate_username(self):
        User.objects.create_user(
            username="testuser",
            email="existing@example.com",
            password="StrongPassword123!",
        )

        data = {
            "username": "testuser",
            "email": "new@example.com",
            "password": "AnotherStrongPassword123!",
            "password_confirm": "AnotherStrongPassword123!",
        }

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("username", serializer.errors)
        self.assertEqual(
            str(serializer.errors["username"][0]),
            "Ce nom d'utilisateur est déjà utilisé."
        )

    def test_create_user_hashes_password(self):
        data = {
            "username": "testuser",
            "email": "test@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        }

        serializer = UserRegisterSerializer(data=data)

        self.assertTrue(serializer.is_valid(), serializer.errors)

        user = serializer.save()

        self.assertEqual(user.username, "testuser")
        self.assertEqual(user.email, "test@example.com")

        self.assertNotEqual(user.password, "StrongPassword123!")
        self.assertTrue(user.check_password("StrongPassword123!"))

    def test_register_duplicate_username_case_insensitive(self):
        # on fait qu'un utilisateur existe déjà avec le username "Toto"
        User.objects.create_user(
            username="Toto123",
            email="toto@example.com",
            password="Password123!"
        )

        # test d'inscription avec une casse différente sur username
        serializer = UserRegisterSerializer(data={
            "username": "toto123",
            "email": "autre@example.com",
            "password": "Password123!",
            "password_confirm": "Password123!"
        })

        self.assertFalse(serializer.is_valid())
        self.assertIn("username", serializer.errors)
        self.assertEqual(
            str(serializer.errors["username"][0]),
            "Ce nom d'utilisateur est déjà utilisé."
        )

    def test_register_duplicate_email_case_insensitive(self):
        User.objects.create_user(
            username="Toto",
            email="Toto@Example.com",
            password="Password123!"
        )

        # test d'inscription avec une casse différente sur mail
        serializer = UserRegisterSerializer(data={
            "username": "AutreUser",
            "email": "toto@example.com",
            "password": "Password123!",
            "password_confirm": "Password123!"
        })

        self.assertFalse(serializer.is_valid())
        self.assertIn("email", serializer.errors)
        self.assertEqual(
            str(serializer.errors["email"][0]),
            "Cette adresse email est déjà utilisée."
        )

    def test_register_preserves_username_case(self):
        # on vérifie que le username conserve sa casse à l'enregistrement
        serializer = UserRegisterSerializer(data={
            "username": "ToTo123",
            "email": "nouveau@example.com",
            "password": "Password123!",
            "password_confirm": "Password123!"
        })

        self.assertTrue(serializer.is_valid(), serializer.errors)
        user = serializer.save()

        self.assertEqual(user.username, "ToTo123")


    def test_duplicate_username_and_email(self):
        User.objects.create_user(
            username="Toto123",
            email="toto@example.com",
            password="Password123!",
        )

        serializer = UserRegisterSerializer(data={
            "username": "toto123",
            "email": "TOTO@example.com",
            "password": "Password123!",
            "password_confirm": "Password123!",
        })

        self.assertFalse(serializer.is_valid())

        self.assertEqual(
            str(serializer.errors["username"][0]),
            "Ce nom d'utilisateur est déjà utilisé."
        )
        self.assertEqual(
            str(serializer.errors["email"][0]),
            "Cette adresse email est déjà utilisée."
        )

# TODO: ajouter ces tests
# 000Hello&	400 — format invalide
# Hello	400 — trop court
# Hello01234567890	400 — trop long
# Hello123	201 — valide
# Motdepasse1	400 — caractère spécial manquant
# Motdepasse1!	201 — valide, si les autres champs sont valides
# Mot de passe de 41 caractères	400 — trop long
# hello123 alors que Hello123 existe	400 — username déjà utilisé

    def test_username_invalid_characters(self):
        data = self.make_data(username="000Hello&")

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("username", serializer.errors)
        self.assertEqual(
            str(serializer.errors["username"][0]),
            "Le pseudo doit contenir uniquement des lettres et des chiffres."
        )


    def test_username_too_short(self):
        data = self.make_data(username="Hello")

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("username", serializer.errors)
        self.assertEqual(
            str(serializer.errors["username"][0]),
            "Le pseudo doit contenir au moins 6 caractères."
        )


    def test_username_too_long(self):
        data = self.make_data(username="Hello01234567890")

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("username", serializer.errors)
        self.assertEqual(
            str(serializer.errors["username"][0]),
            "Le pseudo ne doit pas dépasser 15 caractères."
        )


    def test_username_valid(self):
        data = self.make_data(username="Hello123")

        serializer = UserRegisterSerializer(data=data)

        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_password_without_special_character(self):
        data = self.make_data(password="Motdepasse1")

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("password", serializer.errors)
        self.assertEqual(
            str(serializer.errors["password"][0]),
            "Le mot de passe doit contenir au moins un caractère spécial."
        )


    def test_password_with_special_character(self):
        data = self.make_data(password="Motdepasse1!")

        serializer = UserRegisterSerializer(data=data)

        self.assertTrue(serializer.is_valid(), serializer.errors)


    def test_password_too_long(self):
        # 41 caractères : 39 lettres, 1 chiffre et 1 caractère spécial
        password = "A" * 39 + "1!"

        data = self.make_data(password=password)

        serializer = UserRegisterSerializer(data=data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("password", serializer.errors)
        self.assertEqual(
            str(serializer.errors["password"][0]),
            "Le mot de passe ne doit pas dépasser 40 caractères."
        )

    def test_username_minimum_length_accepted(self):
        data = self.make_data(username="ABC123")
        serializer = UserRegisterSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)


    def test_username_maximum_length_accepted(self):
        data = self.make_data(username="ABCDEFGHIJK1234")
        serializer = UserRegisterSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_password_maximum_length_accepted(self):
        password = "A" * 38 + "1!"
        data = self.make_data(password=password)
        serializer = UserRegisterSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)