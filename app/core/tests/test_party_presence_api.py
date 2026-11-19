
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from core.models import User, Party, PartyStatus


class PartyPresenceApiTest(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.player_1 = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )

        self.outsider = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        self.party = Party.objects.create(
            player_1=self.player_1,
            status=PartyStatus.WAITING,
        )

        self.url = (
            f"/api/parties/{self.party.pk}/heartbeat/"
        )

    def test_authenticated_player_can_send_heartbeat(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.party.refresh_from_db()
        self.assertIsNotNone(
            self.party.player_1_last_seen_at,
        )

    def test_outsider_cannot_send_heartbeat(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data["detail"], "Vous n'êtes pas dans ce lobby.")

        self.party.refresh_from_db()
        self.assertIsNone(
            self.party.player_1_last_seen_at,
        )

    def test_heartbeat_requires_authentication(self):
        response = self.client.post(self.url)

        self.assertIn(
            response.status_code,
            (
                status.HTTP_401_UNAUTHORIZED,
                status.HTTP_403_FORBIDDEN,
            ),
        )

    def test_unknown_party_returns_404(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post(
            "/api/parties/424242/heartbeat/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_cannot_send_heartbeat_to_closed_party(self):
        self.client.force_authenticate(user=self.player_1)

        self.party.status = PartyStatus.CLOSED
        self.party.save(update_fields=["status"])

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Ce lobby est fermé.")

        self.party.refresh_from_db()
        self.assertIsNone(self.party.player_1_last_seen_at)