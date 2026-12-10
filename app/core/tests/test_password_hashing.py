from django.test import TestCase

from core.models.user import User


class UserPasswordHashingTest(TestCase):

    # verify that the password is never stored in plaintext in the database
    def test_password_is_not_stored_in_plain_text(self):
        raw_password = "StrongPassword123!"

        user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password=raw_password,
        )

        self.assertNotEqual(user.password, raw_password)

    # verify that Django recognizes the correct password with check_password()
    def test_check_password_returns_true_for_correct_password(self):
        raw_password = "StrongPassword123!"

        user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password=raw_password,
        )

        self.assertTrue(
            user.check_password(raw_password)
        )

    #verify that a bad password is rejected
    def test_check_password_returns_false_for_wrong_password(self):
        user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password="StrongPassword123!",
        )

        self.assertFalse(
            user.check_password("WrongPassword123!")
        )

    # verify that the stored password uses the Django hashing system
    # rather than a random value
    def test_password_uses_django_password_hasher_format(self):
        user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password="StrongPassword123!",
        )

        self.assertIn("$", user.password)