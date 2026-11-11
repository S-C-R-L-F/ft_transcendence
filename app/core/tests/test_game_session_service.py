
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

    def test_cannot_play_on_occupied_cell(self):
        # X joue au centre
        play_move(self.session.pk, self.player_1, 4)

        # O essaie de jouer sur la même case
        with self.assertRaisesRegex(ValueError, "Coup invalide"):
            play_move(self.session.pk, self.player_2, 4)

        # le plateau enregistré n'a normalement pas changé
        self.session.refresh_from_db()

        self.assertEqual(self.session.board, "....X....")
        self.assertEqual(self.session.current_turn, "O")

    def test_cannot_play_finished_session(self):
        self.session.status = GameSessionStatus.FINISHED
        self.session.save(update_fields=["status"])

        with self.assertRaisesRegex(ValueError, "La partie n'est pas en cours"):
            play_move(self.session.pk, self.player_1, 4)

        self.session.refresh_from_db()

        self.assertEqual(self.session.board, ".........")
        self.assertEqual(self.session.status, GameSessionStatus.FINISHED)

    def test_player_2_can_play_x(self):
        self.session.x_player_slot = 2
        self.session.save(update_fields=["x_player_slot"])

        with self.assertRaisesRegex(ValueError, "Ce n'est pas votre tour"):
            play_move(self.session.pk, self.player_1, 4)

        session = play_move(self.session.pk, self.player_2, 4)

        self.assertEqual(session.board, "....X....")
        self.assertEqual(session.current_turn, "O")

        session = play_move(self.session.pk, self.player_1, 0)

        self.assertEqual(session.board, "O...X....")
        self.assertEqual(session.current_turn, "X")

    def test_rematch_flags_reset_after_win(self):
        self.party.player_1_wants_rematch = True
        self.party.player_2_wants_rematch = True

        self.party.save(update_fields=[
            "player_1_wants_rematch",
            "player_2_wants_rematch",
        ])

        self.session.board = "XX.OO...."
        self.session.save(update_fields=["board"])

        play_move(self.session.pk, self.player_1, 2)

        self.party.refresh_from_db()

        self.assertEqual(self.party.status, PartyStatus.REMATCH)
        self.assertFalse(self.party.player_1_wants_rematch)
        self.assertFalse(self.party.player_2_wants_rematch)