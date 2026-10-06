from django.test import TestCase

from core.models.user import User


class UserPasswordHashingTest(TestCase):

    # on vérifie que le mot de passe n'est jamais stocké en clair en base
    def test_password_is_not_stored_in_plain_text(self):
        raw_password = "StrongPassword123!"

        user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password=raw_password,
        )

        self.assertNotEqual(user.password, raw_password)

    # on vérifie que django reconnait correctement le bon mot de passe avec check_password()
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

    # vérifie qu'un mauvais mot de passe est refusé
    def test_check_password_returns_false_for_wrong_password(self):
        user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password="StrongPassword123!",
        )

        self.assertFalse(
            user.check_password("WrongPassword123!")
        )

    # on vérifie que le mot de passe stocké utilise bien le système
    # de hash de django et non une valeur random
    def test_password_uses_django_password_hasher_format(self):
        user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password="StrongPassword123!",
        )

        self.assertIn("$", user.password)