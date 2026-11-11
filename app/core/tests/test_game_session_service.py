
from django.core.exceptions import PermissionDenied
from django.test import TestCase

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)
from core.services.game_session import play_move


class GameSessionServiceTest(TestCase):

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
        self.outsider = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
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

    def test_player_x_can_play(self):
        session = play_move(self.session.pk, self.player_1, 4)

        self.assertEqual(session.board, "....X....")
        self.assertEqual(session.current_turn, "O")

    def test_player_o_can_play_after_x(self):
        play_move(self.session.pk, self.player_1, 4)

        session = play_move(self.session.pk, self.player_2, 0)

        self.assertEqual(session.board, "O...X....")
        self.assertEqual(session.current_turn, "X")

    def test_player_cannot_play_out_of_turn(self):
        with self.assertRaises(ValueError):
            play_move(self.session.pk, self.player_2, 4)

        self.session.refresh_from_db()
        self.assertEqual(self.session.board, ".........")

    def test_outsider_cannot_play(self):
        with self.assertRaises(PermissionDenied):
            play_move(self.session.pk, self.outsider, 4)

    def test_winning_move_finishes_session(self):
        self.session.board = "XX.OO...."
        self.session.save(update_fields=["board"])

        session = play_move(self.session.pk, self.player_1, 2)

        self.assertEqual(session.board, "XXXOO....")
        self.assertEqual(session.status, GameSessionStatus.FINISHED)
        self.assertEqual(session.result, GameSessionResult.X_WIN)
        self.assertEqual(session.winner_slot, 1)
        self.assertIsNotNone(session.ended_at)

        self.party.refresh_from_db()
        self.assertEqual(self.party.status, PartyStatus.REMATCH)

    def test_draw_finishes_session(self):
        self.session.board = "XOXXOOOX."
        self.session.save(update_fields=["board"])

        session = play_move(self.session.pk, self.player_1, 8)

        self.assertEqual(session.board, "XOXXOOOXX")
        self.assertEqual(session.status, GameSessionStatus.FINISHED)
        self.assertEqual(session.result, GameSessionResult.DRAW)
        self.assertIsNone(session.winner_slot)
