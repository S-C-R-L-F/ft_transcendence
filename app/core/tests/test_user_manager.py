from django.test import TestCase

from core.models.user import User


class UserManagerTests(TestCase):

    def test_username_field_is_email(self):
        # django doit utiliser l'email comme identifiant
        self.assertEqual(User.USERNAME_FIELD, "email")

    def test_required_fields_contains_username(self):
        # le username reste requis pour createsuperuser
        self.assertIn("username", User.REQUIRED_FIELDS)

    def test_create_user_with_email(self):
        user = User.objects.create_user(
            email="test@example.com",
            username="TestUser",
            password="StrongPassword123!",
        )

        self.assertEqual(user.email, "test@example.com")
        self.assertEqual(user.username, "TestUser")
        self.assertTrue(user.check_password("StrongPassword123!"))

    def test_email_is_normalized(self):
        user = User.objects.create_user(
            email="TEST@EXAMPLE.COM",
            username="TestUser",
            password="StrongPassword123!",
        )

        self.assertEqual(user.email, "test@example.com")

    def test_create_user_without_email(self):
        with self.assertRaises(ValueError):
            User.objects.create_user(
                email="",
                username="TestUser",
                password="StrongPassword123!",
            )

    def test_create_user_without_username(self):
        with self.assertRaises(ValueError):
            User.objects.create_user(
                email="test@example.com",
                username="",
                password="StrongPassword123!",
            )

    def test_create_superuser(self):
        admin = User.objects.create_superuser(
            email="admin@example.com",
            username="AdminUser",
            password="StrongPassword123!",
        )

        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)
        self.assertTrue(admin.is_active)

    def test_create_superuser_without_staff_permission(self):
        with self.assertRaises(ValueError):
            User.objects.create_superuser(
                email="admin@example.com",
                username="AdminUser",
                password="StrongPassword123!",
                is_staff=False,
            )

    def test_create_superuser_without_superuser_permission(self):
        with self.assertRaises(ValueError):
            User.objects.create_superuser(
                email="admin@example.com",
                username="AdminUser",
                password="StrongPassword123!",
                is_superuser=False,
            )