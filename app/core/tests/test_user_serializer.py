from django.test import TestCase

from core.models.user import User
from core.serializers.user import UserRegisterSerializer


class UserRegisterSerializerTest(TestCase):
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