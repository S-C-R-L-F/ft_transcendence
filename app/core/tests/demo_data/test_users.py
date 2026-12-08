from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from django.core.exceptions import ValidationError

from core.models import User

from core.services.demo_data.users import create_demo_users

from core.services.demo_data.constants import (
    DEMO_USERNAMES,
    DEMO_USER_COUNT,
    DEMO_EMAIL_DOMAIN,
    DEMO_PASSWORD,
    DEMO_ACCOUNT_AGE,
)


class DemoUserTests(TestCase):

    def setUp(self):
        self.now = timezone.now()

    def test_create_demo_users(self):
        users = create_demo_users(self.now)

        self.assertEqual(len(users), DEMO_USER_COUNT)
        self.assertEqual(
            User.objects.filter(
                username__in=DEMO_USERNAMES,
            ).count(),
            DEMO_USER_COUNT,
        )

    def test_demo_usernames_and_emails(self):
        users = create_demo_users(self.now)

        for user in users:
            with self.subTest(username=user.username):
                self.assertIn(
                    user.username,
                    DEMO_USERNAMES,
                )
                self.assertEqual(
                    user.email,
                    f"{user.username.lower()}@{DEMO_EMAIL_DOMAIN}",
                )

    def test_demo_passwords(self):
        users = create_demo_users(self.now)

        for user in users:
            with self.subTest(username=user.username):
                self.assertNotEqual(
                    user.password,
                    DEMO_PASSWORD,
                )
                self.assertTrue(
                    user.check_password(DEMO_PASSWORD)
                )

    def test_demo_account_dates(self):
        users = create_demo_users(self.now)

        expected_date = self.now - timedelta(
            days=DEMO_ACCOUNT_AGE,
        )

        for user in users:
            with self.subTest(username=user.username):
                self.assertEqual(
                    user.created_at,
                    expected_date,
                )
                self.assertEqual(
                    user.date_joined,
                    expected_date,
                )
                self.assertEqual(
                    user.updated_at,
                    expected_date,
                )

    def test_demo_users_are_offline(self):
        users = create_demo_users(self.now)

        for user in users:
            with self.subTest(username=user.username):
                self.assertIsNone(user.last_seen)
                self.assertFalse(user.is_online)

    def test_demo_users_are_not_privileged(self):
        users = create_demo_users(self.now)

        for user in users:
            with self.subTest(username=user.username):
                self.assertFalse(user.is_staff)
                self.assertFalse(user.is_superuser)
                self.assertTrue(user.is_active)

    def test_existing_username_prevents_generation(self):
        User.objects.create_user(
            username=DEMO_USERNAMES[-1],
            email="existing@example.com",
            password="Password123!",
        )

        initial_count = User.objects.count()

        with self.assertRaises(ValidationError):
            create_demo_users(self.now)

        self.assertEqual(
            User.objects.count(),
            initial_count,
        )

    def test_existing_email_prevents_generation(self):
        email = (
            f"{DEMO_USERNAMES[-1].lower()}" #dernier username
            f"@{DEMO_EMAIL_DOMAIN}"
        )

        User.objects.create_user(
            username="ExistingUser",
            email=email,
            password="Password123!",
        )

        initial_count = User.objects.count()

        with self.assertRaises(ValidationError):
            create_demo_users(self.now)

        self.assertEqual(
            User.objects.count(),
            initial_count,
        )

    def test_second_generation_is_rejected(self):
        create_demo_users(self.now)

        with self.assertRaises(ValidationError):
            create_demo_users(self.now)

        self.assertEqual(
            User.objects.filter(
                username__in=DEMO_USERNAMES,
            ).count(),
            DEMO_USER_COUNT,
        )