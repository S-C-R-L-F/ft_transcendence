from django.test import TestCase

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)
from core.services.statistics import (
    get_leaderboard,
    get_user_statistics,
    init_statistics,
    get_finished_sessions,
    update_leaderboard,
)


class LeaderboardServiceTest(TestCase):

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

        self.player_3 = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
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


    # 0 user
    def test_empty_leaderboard(self):
        User.objects.all().delete()

        leaderboard = get_leaderboard()

        self.assertEqual(leaderboard, [])


    # 0 history
    def test_users_without_games(self):
        leaderboard = get_leaderboard()

        self.assertEqual(len(leaderboard), 3)

        for stats in leaderboard:
            self.assertEqual(stats["games_played"], 0)
            self.assertEqual(stats["wins"], 0)
            self.assertEqual(stats["losses"], 0)
            self.assertEqual(stats["draws"], 0)
            self.assertIsNone(stats["win_rate"])


    # victoire legit
    def test_regular_victory(self):
        self.create_finished_session(
            GameSessionResult.X_WIN,
            winner_slot=1,
        )

        leaderboard = get_leaderboard()

        winner = leaderboard[0]
        loser = leaderboard[1]

        self.assertEqual(winner["user_id"], self.player_1.pk)
        self.assertEqual(winner["games_played"], 1)
        self.assertEqual(winner["wins"], 1)
        self.assertEqual(winner["losses"], 0)
        self.assertEqual(winner["win_rate"], 100.0)

        self.assertEqual(loser["user_id"], self.player_2.pk)
        self.assertEqual(loser["games_played"], 1)
        self.assertEqual(loser["wins"], 0)
        self.assertEqual(loser["losses"], 1)
        self.assertEqual(loser["win_rate"], 0.0)


    #multiple rounds in the same match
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

        leaderboard = get_leaderboard()

        for stats in leaderboard[:2]:
            self.assertEqual(stats["games_played"], 3)
            self.assertEqual(stats["wins"], 1)
            self.assertEqual(stats["losses"], 1)
            self.assertEqual(stats["draws"], 1)
            self.assertEqual(stats["win_rate"], 33.33)


    # match nul
    def test_draw(self):
        self.create_finished_session(
            GameSessionResult.DRAW,
        )

        leaderboard = get_leaderboard()

        for stats in leaderboard[:2]:
            self.assertEqual(stats["games_played"], 1)
            self.assertEqual(stats["wins"], 0)
            self.assertEqual(stats["losses"], 0)
            self.assertEqual(stats["draws"], 1)
            self.assertEqual(stats["win_rate"], 0.0)


    # forfait
    def test_forfeit_counts_as_victory(self):
        self.create_finished_session(
            GameSessionResult.FORFEIT,
            winner_slot=2,
        )

        leaderboard = get_leaderboard()

        winner = leaderboard[0]
        loser = leaderboard[1]

        self.assertEqual(winner["user_id"], self.player_2.pk)
        self.assertEqual(winner["wins"], 1)

        self.assertEqual(loser["user_id"], self.player_1.pk)
        self.assertEqual(loser["losses"], 1)


    # double afk == no result == draw
    def test_double_afk_counts_as_draw(self):
        self.create_finished_session(
            GameSessionResult.FORFEIT,
            winner_slot=None,
        )

        leaderboard = get_leaderboard()

        for stats in leaderboard[:2]:
            self.assertEqual(stats["games_played"], 1)
            self.assertEqual(stats["wins"], 0)
            self.assertEqual(stats["losses"], 0)
            self.assertEqual(stats["draws"], 1)
            self.assertEqual(stats["win_rate"], 0.0)
            self.assertNotIn("no_result", stats)


    #only finished matches are counted
    def test_running_session_is_not_counted(self):
        GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
            status=GameSessionStatus.RUNNING,
        )

        leaderboard = get_leaderboard()

        for stats in leaderboard:
            self.assertEqual(stats["games_played"], 0)
            self.assertEqual(stats["wins"], 0)
            self.assertEqual(stats["losses"], 0)
            self.assertEqual(stats["draws"], 0)
            self.assertIsNone(stats["win_rate"])


    # classement par nb win
    def test_leaderboard_is_sorted_by_wins(self):
        self.create_finished_session(
            GameSessionResult.O_WIN,
            winner_slot=2,
        )
        self.create_finished_session(
            GameSessionResult.O_WIN,
            winner_slot=2,
        )
        self.create_finished_session(
            GameSessionResult.X_WIN,
            winner_slot=1,
        )

        leaderboard = get_leaderboard()

        self.assertEqual(
            leaderboard[0]["user_id"],
            self.player_2.pk,
        )
        self.assertEqual(leaderboard[0]["rank"], 1)
        self.assertEqual(leaderboard[0]["wins"], 2)

        self.assertEqual(
            leaderboard[1]["user_id"],
            self.player_1.pk,
        )
        self.assertEqual(leaderboard[1]["rank"], 2)
        self.assertEqual(leaderboard[1]["wins"], 1)


    # if tied on win count, order by win rate
    def test_equal_wins_are_sorted_by_win_rate(self):
        self.create_finished_session(
            GameSessionResult.X_WIN,
            winner_slot=1,
        )
        self.create_finished_session(
            GameSessionResult.O_WIN,
            winner_slot=2,
        )

        other_party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_3,
            status=PartyStatus.CLOSED,
        )

        GameSession.objects.create(
            party=other_party,
            x_player_slot=1,
            status=GameSessionStatus.FINISHED,
            result=GameSessionResult.DRAW,
        )

        leaderboard = get_leaderboard()

        self.assertEqual(
            leaderboard[0]["user_id"],
            self.player_2.pk,
        )
        self.assertEqual(leaderboard[0]["win_rate"], 50.0)

        self.assertEqual(
            leaderboard[1]["user_id"],
            self.player_1.pk,
        )
        self.assertEqual(leaderboard[1]["win_rate"], 33.33)


    #if tied on win rate, order by id
    def test_equal_statistics_are_sorted_by_user_id(self):
        self.create_finished_session(
            GameSessionResult.DRAW,
        )

        leaderboard = get_leaderboard()

        self.assertEqual(
            leaderboard[0]["user_id"],
            self.player_1.pk,
        )
        self.assertEqual(
            leaderboard[1]["user_id"],
            self.player_2.pk,
        )

        self.assertEqual(leaderboard[0]["rank"], 1)
        self.assertEqual(leaderboard[1]["rank"], 2)


    # if no score, place at the bottom of the list
    def test_users_without_games_are_ranked_last(self):
        other_party = Party.objects.create(
            player_1=self.player_2,
            player_2=self.player_3,
            status=PartyStatus.CLOSED,
        )

        GameSession.objects.create(
            party=other_party,
            x_player_slot=1,
            status=GameSessionStatus.FINISHED,
            result=GameSessionResult.DRAW,
        )

        leaderboard = get_leaderboard()

        self.assertEqual(len(leaderboard), 3)

        self.assertEqual(
            leaderboard[2]["user_id"],
            self.player_1.pk,
        )
        self.assertEqual(leaderboard[2]["games_played"], 0)
        self.assertIsNone(leaderboard[2]["win_rate"])
        self.assertEqual(leaderboard[2]["rank"], 3)


#compare with user statistics
    def test_leaderboard_matches_user_statistics(self):
        self.create_finished_session(
            GameSessionResult.X_WIN,
            winner_slot=1,
        )
        self.create_finished_session(
            GameSessionResult.FORFEIT,
            winner_slot=2,
        )
        self.create_finished_session(
            GameSessionResult.DRAW,
        )
        self.create_finished_session(
            GameSessionResult.FORFEIT,
            winner_slot=None,
        )

        leaderboard = get_leaderboard()

        for stats in leaderboard:
            user = User.objects.get(pk=stats["user_id"])
            user_stats = get_user_statistics(user)

            self.assertEqual(
                stats["games_played"],
                user_stats["games_played"],
            )
            self.assertEqual(
                stats["wins"],
                user_stats["wins"],
            )
            self.assertEqual(
                stats["losses"],
                user_stats["losses"],
            )
            self.assertEqual(
                stats["draws"],
                user_stats["draws"],
            )


# if everything works correctly, the number of SQL calls is constant
    def test_leaderboard_query_count(self):
        self.create_finished_session(
            GameSessionResult.X_WIN,
            winner_slot=1,
        )

        with self.assertNumQueries(2):
            leaderboard = get_leaderboard()

        self.assertEqual(len(leaderboard), 3)

        User.objects.create_user(
            username="Merlin",
            email="merlin@example.com",
            password="TestPassword123!",
        )

        self.create_finished_session(
            GameSessionResult.O_WIN,
            winner_slot=2,
        )

        with self.assertNumQueries(2):
            leaderboard = get_leaderboard()

        self.assertEqual(len(leaderboard), 4)

    # initialization test: new user ignored on call without blocking opponent stats
    def test_user_created_after_statistics_initialization(self):
        leaderboard = init_statistics()

        new_user = User.objects.create_user(
            username="Merlin",
            email="merlin@example.com",
            password="TestPassword123!",
        )

        party = Party.objects.create(
            player_1=new_user,
            player_2=self.player_1,
            status=PartyStatus.CLOSED,
        )

        GameSession.objects.create(
            party=party,
            x_player_slot=1,
            status=GameSessionStatus.FINISHED,
            result=GameSessionResult.X_WIN,
            winner_slot=1,
        )

        finished_sessions = get_finished_sessions()
        update_leaderboard(leaderboard, finished_sessions)

        self.assertNotIn(new_user.pk, leaderboard)
        self.assertEqual(len(leaderboard), 3)
        self.assertEqual(
            leaderboard[self.player_1.pk]["games_played"], 1
        )
        self.assertEqual(
            leaderboard[self.player_1.pk]["losses"], 1
        )