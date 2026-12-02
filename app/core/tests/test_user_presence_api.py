from datetime import timedelta
from unittest.mock import patch

from django.conf import settings
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from rest_framework_simplejwt.tokens import AccessToken

from core.models import User, Party, PartyStatus
from core.models.friendship import Friendship, FriendshipStatus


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


@override_settings(USER_STATUS_TIMEOUT=30)
class UserPresenceIntegrationTests(APITestCase):

    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)

        self.karadoc = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )

        self.perceval = User.objects.create_user(
            username="Perceval",
            email="perceval@example.com",
            password="TestPassword123!",
        )

        self.url = reverse("general-heartbeat")

        self.access = AccessToken.for_user(self.karadoc)
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            self.access
        )

        self.client.get(reverse("csrf"))
        self.csrf_token = self.client.cookies["csrftoken"].value

    # tests jwt / csrf valides
    def test_heartbeat_with_valid_jwt_and_csrf(self):
        response = self.client.post(
            self.url,
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.karadoc.refresh_from_db()

        self.assertIsNotNone(self.karadoc.last_seen)
        self.assertTrue(self.karadoc.is_online)

    # header csrf absent
    def test_heartbeat_without_csrf_is_rejected(self):
        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.karadoc.refresh_from_db()
        self.assertIsNone(self.karadoc.last_seen)

    def test_heartbeat_with_invalid_csrf_is_rejected(self):
        response = self.client.post(
            self.url,
            HTTP_X_CSRFTOKEN="invalid-csrf-token",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.karadoc.refresh_from_db()
        self.assertIsNone(self.karadoc.last_seen)

    def test_heartbeat_with_expired_access_token_is_rejected(self):
        self.access.set_exp(
            lifetime=timedelta(seconds=-1)
        )

        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            self.access
        )

        response = self.client.post(
            self.url,
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        self.karadoc.refresh_from_db()
        self.assertIsNone(self.karadoc.last_seen)

    def test_general_heartbeat_does_not_update_party(self):
        party = Party.objects.create(
            player_1=self.karadoc,
            status=PartyStatus.WAITING,
        )

        self.assertIsNone(party.player_1_last_seen_at)

        response = self.client.post(
            self.url,
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.karadoc.refresh_from_db()
        party.refresh_from_db()

        self.assertIsNotNone(self.karadoc.last_seen)
        self.assertIsNone(party.player_1_last_seen_at)
        self.assertEqual(party.status, PartyStatus.WAITING)

    def test_friend_online_status_lifecycle(self):
        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        perceval_client = APIClient()
        perceval_access = AccessToken.for_user(self.perceval)

        perceval_client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            perceval_access
        )

        friends_url = reverse("friendship-friends")

        now = timezone.now()

        # Karadoc n'a pas encore envoyé de heartbeat.
        response = perceval_client.get(friends_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertIs(response.data[0]["is_online"], False)

        # Karadoc envoie son premier heartbeat.
        with patch("core.views_heartbeat.timezone.now", return_value=now):
            response = self.client.post(
                self.url,
                HTTP_X_CSRFTOKEN=self.csrf_token,
            )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        # Perceval voit maintenant Karadoc ONLINE.
        with patch("core.models.user.timezone.now", return_value=now):
            response = perceval_client.get(friends_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIs(response.data[0]["is_online"], True)

        # Simulation de 31 secondes sans heartbeat.
        later = now + timedelta(seconds=31)

        with patch("core.models.user.timezone.now", return_value=later):
            response = perceval_client.get(friends_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIs(response.data[0]["is_online"], False)

        # Karadoc envoie un nouveau heartbeat.
        with patch("core.views_heartbeat.timezone.now", return_value=later):
            response = self.client.post(
                self.url,
                HTTP_X_CSRFTOKEN=self.csrf_token,
            )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        # Perceval voit de nouveau Karadoc ONLINE.
        with patch("core.models.user.timezone.now", return_value=later):
            response = perceval_client.get(friends_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIs(response.data[0]["is_online"], True)