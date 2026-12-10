from datetime import timedelta

from django.test import TestCase
from django.urls import reverse
from django.conf import settings

from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)


class LeaderboardApiTest(TestCase):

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

        self.url = reverse("leaderboard")

    def create_finished_session(self):
        return GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
            status=GameSessionStatus.FINISHED,
            result=GameSessionResult.X_WIN,
            winner_slot=1,
        )

# successful retrieval
    def test_leaderboard(self):
        self.create_finished_session()
        self.client.force_authenticate(user=self.player_2)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

        self.assertEqual(
            response.data[0]["user_id"],
            self.player_1.pk,
        )
        self.assertEqual(response.data[0]["rank"], 1)

        self.assertEqual(
            response.data[1]["user_id"],
            self.player_2.pk,
        )
        self.assertEqual(response.data[1]["rank"], 2)

# format response ok
    def test_leaderboard_response_format(self):
        self.create_finished_session()
        self.client.force_authenticate(user=self.player_1)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(response.data[0], {
            "user_id": self.player_1.pk,
            "username": "Karadoc",
            "games_played": 1,
            "wins": 1,
            "losses": 0,
            "draws": 0,
            "win_rate": 100.0,
            "rank": 1,
        })

        self.assertEqual(response.data[1], {
            "user_id": self.player_2.pk,
            "username": "Perceval",
            "games_played": 1,
            "wins": 0,
            "losses": 1,
            "draws": 0,
            "win_rate": 0.0,
            "rank": 2,
        })

# user who has never played
    def test_leaderboard_includes_users_without_games(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

        for stats in response.data:
            self.assertEqual(stats["games_played"], 0)
            self.assertEqual(stats["wins"], 0)
            self.assertEqual(stats["losses"], 0)
            self.assertEqual(stats["draws"], 0)
            self.assertIsNone(stats["win_rate"])

# authentication required
    def test_requires_authentication(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

# POST method not allowed
    def test_post_method_is_not_allowed(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

#check the number of SQL queries
    def test_leaderboard_query_count(self):
        self.create_finished_session()
        self.client.force_authenticate(user=self.player_1)

        with self.assertNumQueries(2):
            response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

        User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        self.create_finished_session()

        with self.assertNumQueries(2):
            response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 3)


class LeaderboardJwtIntegrationTest(APITestCase):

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

        self.url = reverse("leaderboard")
        self.access = AccessToken.for_user(self.karadoc)


    #JWT without CSRF
    def test_leaderboard_with_valid_jwt_without_csrf(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            self.access
        )

        self.assertNotIn("csrftoken", self.client.cookies)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(len(response.data), 2)
        self.assertEqual(
            response.data[0]["user_id"],
            self.karadoc.pk,
        )
        self.assertEqual(
            response.data[1]["user_id"],
            self.perceval.pk,
        )


#invalid JWT
    def test_leaderboard_with_invalid_access_token(self):
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = (
            "invalid-access-token"
        )

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )


#valid expired JWT
    def test_leaderboard_with_expired_access_token(self):
        self.access.set_exp(
            lifetime=timedelta(seconds=-1)
        )

        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            self.access
        )

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )


#refresh token used as access token
    def test_leaderboard_with_refresh_as_access(self):
        refresh = RefreshToken.for_user(self.karadoc)

        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            refresh
        )

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )