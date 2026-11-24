
from datetime import timedelta

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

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


class UserMatchHistoryTest(TestCase):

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

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
            status=PartyStatus.CLOSED,
        )

        self.url = reverse(
            "user-match-history",
            kwargs={"id": self.player_1.pk},
        )

        self.client.force_authenticate(user=self.player_1)

    def create_finished_session(
        self,
        result,
        winner_slot=None,
        x_player_slot=1,
    ):
        return GameSession.objects.create(
            party=self.party,
            x_player_slot=x_player_slot,
            status=GameSessionStatus.FINISHED,
            result=result,
            winner_slot=winner_slot,
            ended_at=timezone.now(),
        )

    def test_empty_history(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user_id"], self.player_1.pk)
        self.assertEqual(response.data["matches"], [])

    def test_classic_win(self):
        session = self.create_finished_session(
            GameSessionResult.X_WIN,
            winner_slot=1,
        )

        response = self.client.get(self.url)
        match = response.data["matches"][0]

        self.assertEqual(match["id"], session.pk)
        self.assertEqual(match["party_id"], self.party.pk)
        self.assertEqual(match["result"], "WIN")
        self.assertEqual(match["game_result"], GameSessionResult.X_WIN)
        self.assertEqual(match["my_symbol"], "X")
        self.assertEqual(match["opponent"], {
            "id": self.player_2.pk,
            "username": self.player_2.username,
        })

    def test_forfeit_loss(self):
        self.create_finished_session(
            GameSessionResult.FORFEIT,
            winner_slot=2,
        )

        response = self.client.get(self.url)
        match = response.data["matches"][0]

        self.assertEqual(match["result"], "LOSS")
        self.assertEqual(match["game_result"], GameSessionResult.FORFEIT)

    def test_classic_draw(self):
        self.create_finished_session(
            GameSessionResult.DRAW,
        )

        response = self.client.get(self.url)
        match = response.data["matches"][0]

        self.assertEqual(match["result"], "DRAW")
        self.assertEqual(match["game_result"], GameSessionResult.DRAW)

    def test_double_afk_counts_as_draw(self):
        self.create_finished_session(
            GameSessionResult.FORFEIT,
            winner_slot=None,
        )

        response = self.client.get(self.url)
        match = response.data["matches"][0]

        self.assertEqual(match["result"], "DRAW")
        self.assertEqual(match["game_result"], GameSessionResult.FORFEIT)

    # un lobby qui fait des revanches doit incrémenter
    def test_multiple_sessions_in_same_party(self):
        self.create_finished_session(
            GameSessionResult.X_WIN,
            winner_slot=1,
        )
        self.create_finished_session(
            GameSessionResult.O_WIN,
            winner_slot=2,
            x_player_slot=2,
        )
        self.create_finished_session(
            GameSessionResult.DRAW,
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["matches"]), 3)

    def test_history_ordered_by_most_recent_first(self):
        older = self.create_finished_session(
            GameSessionResult.X_WIN,
            winner_slot=1,
        )
        newer = self.create_finished_session(
            GameSessionResult.O_WIN,
            winner_slot=2,
        )

        now = timezone.now()
        #QuerySet.update()
        GameSession.objects.filter(pk=older.pk).update(
            ended_at=now - timedelta(days=1),
        )
        GameSession.objects.filter(pk=newer.pk).update(
            ended_at=now,
        )

        response = self.client.get(self.url)

        match_ids = [
            match["id"]
            for match in response.data["matches"]
        ]

        self.assertEqual(match_ids, [newer.pk, older.pk])

    def test_unknown_user_returns_202(self):
        url = reverse(
            "user-match-history",
            kwargs={"id": 424242},
        )

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertEqual(response.data, {
            "success": False,
            "detail": "Utilisateur introuvable.",
        })

    def test_requires_authentication(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_player_2_history_with_reversed_symbols(self):
        self.create_finished_session(
            GameSessionResult.O_WIN,
            winner_slot=2,
            x_player_slot=2,
        )

        url = reverse(
            "user-match-history",
            kwargs={"id": self.player_2.pk},
        )

        response = self.client.get(url)
        match = response.data["matches"][0]

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(match["result"], "WIN")
        self.assertEqual(match["my_symbol"], "X")
        self.assertEqual(match["opponent"], {
            "id": self.player_1.pk,
            "username": self.player_1.username,
        })