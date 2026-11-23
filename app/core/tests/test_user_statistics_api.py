from django.test import TestCase
from django.urls import reverse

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


class UserStatisticsApiTest(TestCase):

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
            "user-statistics",
            kwargs={"id": self.player_1.pk},
        )

    def test_user_statistics(self):
        GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
            status=GameSessionStatus.FINISHED,
            result=GameSessionResult.X_WIN,
            winner_slot=1,
        )

        self.client.force_authenticate(user=self.player_1)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {
            "user_id": self.player_1.pk,
            "games_played": 1,
            "wins": 1,
            "losses": 0,
            "draws": 0,
            "no_result": 0,
        })

    def test_can_read_another_users_statistics(self):
        self.client.force_authenticate(user=self.player_2)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user_id"], self.player_1.pk)

    def test_user_without_games(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["games_played"], 0)

    def test_unknown_user_returns_202(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.get(
            reverse("user-statistics", kwargs={"id": 424242})
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertEqual(
            response.data["detail"],
            "Utilisateur introuvable.",
        )

    def test_requires_authentication(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )