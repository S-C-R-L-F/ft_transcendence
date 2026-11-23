
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSymbol,
)


class PartyRematchApiTest(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.player_1 = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )

        self.player_2 = User.objects.create_user(
            username="Perceval",
            email="perceval@example.com",
            password="TestPassword123!",
        )

        self.outsider = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
            status=PartyStatus.REMATCH,
        )

        self.previous_session = GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
            status=GameSessionStatus.FINISHED,
        )
        self.url = "/api/parties/" + str(self.party.pk) + "/rematch/"
    
    def test_player_1_can_request_rematch(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            response.data["status"],
            PartyStatus.REMATCH,
        )
        self.assertTrue(
            response.data["player_1_wants_rematch"],
        )
        self.assertFalse(
            response.data["player_2_wants_rematch"],
        )

        self.party.refresh_from_db()
        self.assertTrue(self.party.player_1_wants_rematch)
        self.assertFalse(self.party.player_2_wants_rematch)

        self.assertEqual(
            GameSession.objects.filter(party=self.party).count(),
            1,
        )

    def test_player_2_can_request_rematch_first(self):
        self.client.force_authenticate(user=self.player_2)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            response.data["status"],
            PartyStatus.REMATCH,
        )
        self.assertFalse(
            response.data["player_1_wants_rematch"],
        )
        self.assertTrue(
            response.data["player_2_wants_rematch"],
        )

        self.assertEqual(
            GameSession.objects.filter(party=self.party).count(),
            1,
        )

    def test_both_players_accept_starts_new_session(self):
        self.client.force_authenticate(user=self.player_1)
        first_response = self.client.post(self.url)

        self.assertEqual(
            first_response.status_code,
            status.HTTP_200_OK,
        )

        self.client.force_authenticate(user=self.player_2)
        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            response.data["status"],
            PartyStatus.PLAYING,
        )
        self.assertFalse(
            response.data["player_1_wants_rematch"],
        )
        self.assertFalse(
            response.data["player_2_wants_rematch"],
        )

        self.assertEqual(
            GameSession.objects.filter(party=self.party).count(),
            2,
        )

        new_session = (
            GameSession.objects
            .filter(party=self.party)
            .order_by("-id")
            .first()
        )

        self.assertEqual(
            response.data["session"]["id"],
            new_session.pk,
        )
        self.assertEqual(
            response.data["session"]["status"],
            GameSessionStatus.RUNNING,
        )
        self.assertEqual(
            response.data["session"]["board"],
            ".........",
        )
        self.assertEqual(
            response.data["session"]["current_turn"],
            GameSymbol.X,
        )
        self.assertEqual(
            response.data["session"]["x_player_slot"],
            2,
        )

        self.previous_session.refresh_from_db()
        self.assertEqual(
            self.previous_session.status,
            GameSessionStatus.FINISHED,
        )

    def test_repeated_request_does_not_create_session(self):
        self.client.force_authenticate(user=self.player_1)

        first_response = self.client.post(self.url)
        second_response = self.client.post(self.url)

        self.assertEqual(
            first_response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            second_response.status_code,
            status.HTTP_200_OK,
        )
        self.assertTrue(
            second_response.data["player_1_wants_rematch"],
        )
        self.assertEqual(
            GameSession.objects.filter(party=self.party).count(),
            1,
        )

    def test_outsider_cannot_request_rematch(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            response.data["detail"],
            "Vous ne participez pas à ce lobby.",
        )

        self.party.refresh_from_db()
        self.assertFalse(self.party.player_1_wants_rematch)
        self.assertFalse(self.party.player_2_wants_rematch)

    def test_rematch_rejected_when_party_not_in_rematch(self):
        self.client.force_authenticate(user=self.player_1)

        for party_status in (
            PartyStatus.WAITING,
            PartyStatus.PLAYING,
            PartyStatus.CLOSED,
        ):
            with self.subTest(party_status=party_status):
                self.party.status = party_status
                self.party.save(update_fields=["status"])

                response = self.client.post(self.url)

                self.assertEqual(
                    response.status_code,
                    status.HTTP_202_ACCEPTED,
                )
                self.assertIs(
                    response.data["success"],
                    False,
                )
                self.assertEqual(
                    response.data["detail"],
                    "Ce lobby n'est pas en attente de revanche.",
                )

        self.assertEqual(
            GameSession.objects.filter(party=self.party).count(),
            1,
        )

    def test_unknown_party_returns_404(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post(
            "/api/parties/424242/rematch/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_rematch_requires_authentication(self):
        response = self.client.post(self.url)

        self.assertIn(
            response.status_code,
            (
                status.HTTP_401_UNAUTHORIZED,
                status.HTTP_403_FORBIDDEN,
            ),
        )

        self.party.refresh_from_db()
        self.assertFalse(self.party.player_1_wants_rematch)
        self.assertFalse(self.party.player_2_wants_rematch)
