from datetime import timedelta
from unittest.mock import patch

from django.test import SimpleTestCase, override_settings
from django.utils import timezone

from core.models import User


@override_settings(USER_STATUS_TIMEOUT=30)
class UserPresenceTests(SimpleTestCase):

    def setUp(self):
        self.now = timezone.now()

        self.user = User(
            username="PlayerOne",
            email="playerone@example.com",
        )

        patcher = patch(
            "core.models.user.timezone.now",
            return_value=self.now,
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_user_without_last_seen_is_offline(self):
        self.assertIsNone(self.user.last_seen)
        self.assertFalse(self.user.is_online)

    def test_user_with_current_last_seen_is_online(self):
        self.user.last_seen = self.now

        self.assertTrue(self.user.is_online)

    def test_user_with_recent_last_seen_is_online(self):
        self.user.last_seen = self.now - timedelta(seconds=10)

        self.assertTrue(self.user.is_online)

    def test_user_just_before_timeout_is_online(self):
        self.user.last_seen = self.now - timedelta(seconds=29)

        self.assertTrue(self.user.is_online)

    def test_user_at_timeout_is_offline(self):
        self.user.last_seen = self.now - timedelta(seconds=30)

        self.assertFalse(self.user.is_online)

    def test_user_after_timeout_is_offline(self):
        self.user.last_seen = self.now - timedelta(seconds=31)

        self.assertFalse(self.user.is_online)

    @override_settings(USER_STATUS_TIMEOUT=60)
    def test_user_presence_uses_configured_timeout(self):
        self.user.last_seen = self.now - timedelta(seconds=45)

        self.assertTrue(self.user.is_online)