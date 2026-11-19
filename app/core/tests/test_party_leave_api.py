
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)


class PartyLeaveApiTest(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.player_1 = User.objects.create_user(
            username="Perceval",
            email="perceval@example.com",
            password="TestPassword123!",
        )
        self.player_2 = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )
        self.outsider = User.objects.create_user(
            username="Le Tavernier",
            email="le-tavernier@example.com",
            password="TestPassword123!",
        )

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
            status=PartyStatus.PLAYING,
        )

        self.session = GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
        )

        self.url = f"/api/parties/{self.party.pk}/leave/"

    def test_player_1_leaves_party(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            response.data["status"],
            PartyStatus.CLOSED,
        )
        self.assertEqual(
            response.data["session"]["result"],
            GameSessionResult.FORFEIT,
        )
        self.assertEqual(
            response.data["session"]["winner_slot"],
            2,
        )

        self.party.refresh_from_db()
        self.session.refresh_from_db()

        self.assertEqual(self.party.status, PartyStatus.CLOSED)
        self.assertEqual(
            self.session.status,
            GameSessionStatus.FINISHED,
        )

    def test_player_2_leaves_party(self):
        self.client.force_authenticate(user=self.player_2)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            response.data["session"]["winner_slot"],
            1,
        )
        self.assertEqual(
            response.data["session"]["result"],
            GameSessionResult.FORFEIT,
        )

    def test_leave_during_rematch(self):
        # La manche est déjà terminée par une victoire de X.
        self.session.status = GameSessionStatus.FINISHED
        self.session.result = GameSessionResult.X_WIN
        self.session.winner_slot = 1
        self.session.save()

        self.party.status = PartyStatus.REMATCH
        self.party.save(update_fields=["status"])

        self.client.force_authenticate(user=self.player_2)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            response.data["status"],
            PartyStatus.CLOSED,
        )
        self.assertEqual(
            response.data["session"]["result"],
            GameSessionResult.X_WIN,
        )

        self.session.refresh_from_db()
        self.assertEqual(self.session.winner_slot, 1)

    def test_outsider_cannot_leave(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data["detail"], "Vous ne participez pas à ce lobby.")

        self.party.refresh_from_db()
        self.assertEqual(self.party.status, PartyStatus.PLAYING)

    def test_cannot_leave_closed_party(self):
        self.party.status = PartyStatus.CLOSED
        self.party.save(update_fields=["status"])

        self.client.force_authenticate(user=self.player_1)

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Ce lobby est déjà fermé.")

    def test_leave_requires_authentication(self):
        response = self.client.post(self.url)

        self.assertIn(
            response.status_code,
            (
                status.HTTP_401_UNAUTHORIZED,
                status.HTTP_403_FORBIDDEN,
            ),
        )

        self.party.refresh_from_db()
        self.assertEqual(self.party.status, PartyStatus.PLAYING)
