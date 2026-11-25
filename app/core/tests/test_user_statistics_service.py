
from django.test import TestCase

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)
from core.services.statistics import get_user_statistics


class UserStatisticsServiceTest(TestCase):

    def setUp(self):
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

    def create_finished_session(self, result, winner_slot=None):
        return GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
            status=GameSessionStatus.FINISHED,
            result=result,
            winner_slot=winner_slot,
        )

    def test_user_without_games(self):
        stats = get_user_statistics(self.player_1)

        self.assertEqual(stats["games_played"], 0)
        self.assertEqual(stats["wins"], 0)
        self.assertEqual(stats["losses"], 0)
        self.assertEqual(stats["draws"], 0)
        self.assertEqual(stats["no_result"], 0)

    def test_multiple_sessions_in_same_party(self):
        self.create_finished_session(
            GameSessionResult.X_WIN,
            winner_slot=1,
        )
        self.create_finished_session(
            GameSessionResult.O_WIN,
            winner_slot=2,
        )
        self.create_finished_session(
            GameSessionResult.DRAW,
        )

        stats = get_user_statistics(self.player_1)

        self.assertEqual(stats["games_played"], 3)
        self.assertEqual(stats["wins"], 1)
        self.assertEqual(stats["losses"], 1)
        self.assertEqual(stats["draws"], 1)

    def test_forfeit_counts_as_victory(self):
        self.create_finished_session(
            GameSessionResult.FORFEIT,
            winner_slot=1,
        )

        winner_stats = get_user_statistics(self.player_1)
        loser_stats = get_user_statistics(self.player_2)

        self.assertEqual(winner_stats["wins"], 1)
        self.assertEqual(loser_stats["losses"], 1)

    def test_double_afk_has_no_winner(self):
        self.create_finished_session(
            GameSessionResult.FORFEIT,
            winner_slot=None,
        )

        stats = get_user_statistics(self.player_1)

        self.assertEqual(stats["games_played"], 1)
        self.assertEqual(stats["wins"], 0)
        self.assertEqual(stats["losses"], 0)
        self.assertEqual(stats["draws"], 1)
        self.assertEqual(stats["no_result"], 1)

    def test_running_session_is_not_counted(self):
        GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
            status=GameSessionStatus.RUNNING,
        )

        stats = get_user_statistics(self.player_1)

        self.assertEqual(stats["games_played"], 0)
