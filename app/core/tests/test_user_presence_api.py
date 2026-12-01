from datetime import timedelta
from unittest.mock import patch

from django.urls import reverse
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import User


class GeneralHeartbeatViewTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username="PlayerOne",
            email="playerone@example.com",
            password="Password123!",
        )

        self.other_user = User.objects.create_user(
            username="PlayerTwo",
            email="playertwo@example.com",
            password="Password123!",
        )

        self.url = reverse("general-heartbeat")
        self.client.force_authenticate(user=self.user)

    def test_heartbeat_returns_204(self):
        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )
        self.assertEqual(response.content, b"")

    def test_first_heartbeat_initializes_last_seen(self):
        self.assertIsNone(self.user.last_seen)
        now = timezone.now()

        with patch(
            "core.views_heartbeat.timezone.now",
            return_value=now,
        ):
            response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.user.refresh_from_db()

        self.assertEqual(self.user.last_seen, now)

    def test_heartbeat_updates_existing_last_seen(self):
        now = timezone.now()
        previous_last_seen = now - timedelta(seconds=10)

        User.objects.filter(pk=self.user.pk).update(
            last_seen=previous_last_seen,
        )

        with patch(
            "core.views_heartbeat.timezone.now",
            return_value=now,
        ):
            response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.user.refresh_from_db()

        self.assertEqual(self.user.last_seen, now)
        self.assertGreater(
            self.user.last_seen,
            previous_last_seen,
        )

    def test_heartbeat_does_not_update_other_users(self):
        previous_last_seen = timezone.now() - timedelta(seconds=60)

        User.objects.filter(pk=self.other_user.pk).update(
            last_seen=previous_last_seen,
        )

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.other_user.refresh_from_db()

        self.assertEqual(
            self.other_user.last_seen,
            previous_last_seen,
        )

    def test_heartbeat_does_not_modify_updated_at(self):
        previous_updated_at = self.user.updated_at
        now = timezone.now() + timedelta(seconds=10)

        with patch(
            "core.views_heartbeat.timezone.now",
            return_value=now,
        ):
            response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.user.refresh_from_db()

        self.assertEqual(
            self.user.updated_at,
            previous_updated_at,
        )

    def test_heartbeat_ignores_provided_user_id(self):
        response = self.client.post(
            self.url,
            {"user_id": self.other_user.pk},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.user.refresh_from_db()
        self.other_user.refresh_from_db()

        self.assertIsNotNone(self.user.last_seen)
        self.assertIsNone(self.other_user.last_seen)

    def test_unauthenticated_heartbeat_is_rejected(self):
        self.client.force_authenticate(user=None)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        self.user.refresh_from_db()
        self.assertIsNone(self.user.last_seen)

    def test_get_method_is_not_allowed(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

        self.user.refresh_from_db()
        self.assertIsNone(self.user.last_seen)