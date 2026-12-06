from random import Random
from unittest.mock import patch

from django.core.exceptions import ValidationError
from django.test import SimpleTestCase

from core.models import (
    GameSessionResult,
    GameSymbol,
)
from core.services.tic_tac_toe import (
    check_winner,
    is_draw,
)
from core.services.demo_data.constants import DEMO_RANDOM_SEED
from core.services.demo_data.game_simulation import (
    get_demo_game_result,
    generate_demo_game,
)


class DemoGameSimulationTests(SimpleTestCase):

    def setUp(self):
        self.rng = Random(DEMO_RANDOM_SEED)

    def test_completed_games_are_valid(self):
        with patch.object(self.rng, "random", return_value=1.0):
            for _ in range(50):
                board, current_turn, result, winner_slot = (
                    generate_demo_game(self.rng, x_slot=1)
                )

                self.assertEqual(len(board), 9)

                for symbol in board:
                    self.assertIn(symbol, (".", "X", "O"))

                x_count = board.count("X")
                o_count = board.count("O")

                if current_turn == GameSymbol.X:
                    self.assertEqual(x_count, o_count + 1)
                else:
                    self.assertEqual(x_count, o_count)

                self.assertTrue(
                    check_winner(board) is not None
                    or is_draw(board)
                )

                expected_result, expected_winner = (
                    get_demo_game_result(board, x_slot=1)
                )

                self.assertEqual(result, expected_result)
                self.assertEqual(winner_slot, expected_winner)

    def test_x_win_result(self):
        board = "XXXOO...."

        for x_slot in (1, 2):
            with self.subTest(x_slot=x_slot):
                result, winner_slot = get_demo_game_result(
                    board,
                    x_slot,
                )

                self.assertEqual(result, GameSessionResult.X_WIN)
                self.assertEqual(winner_slot, x_slot)

    def test_o_win_result(self):
        board = "OOOXX.X.."

        for x_slot in (1, 2):
            with self.subTest(x_slot=x_slot):
                result, winner_slot = get_demo_game_result(
                    board,
                    x_slot,
                )

                expected_slot = 2 if x_slot == 1 else 1

                self.assertEqual(result, GameSessionResult.O_WIN)
                self.assertEqual(winner_slot, expected_slot)

    def test_draw_result(self):
        board = "XOXXOOOXX"

        result, winner_slot = get_demo_game_result(
            board,
            x_slot=1,
        )

        self.assertEqual(result, GameSessionResult.DRAW)
        self.assertIsNone(winner_slot)

    def test_unfinished_game_result_is_rejected(self):
        board = "XO......."

        with self.assertRaises(ValidationError):
            get_demo_game_result(board, x_slot=1)

    def test_forfeit_game(self):
        with patch.object(
            self.rng,
            "random",
            side_effect=[0.0, 1.0],
        ):
            board, current_turn, result, winner_slot = (
                generate_demo_game(self.rng, x_slot=1)
            )

        self.assertEqual(result, GameSessionResult.FORFEIT)
        self.assertIn(winner_slot, (1, 2))

        self.assertIsNone(check_winner(board))
        self.assertFalse(is_draw(board))

        self.assertEqual(len(board), 9)

        x_count = board.count("X")
        o_count = board.count("O")

        if current_turn == GameSymbol.X:
            self.assertEqual(x_count, o_count)
        else:
            self.assertEqual(x_count, o_count + 1)

    def test_double_afk_game(self):
        with patch.object(
            self.rng,
            "random",
            side_effect=[0.0, 0.0],
        ):
            board, current_turn, result, winner_slot = (
                generate_demo_game(self.rng, x_slot=1)
            )

        self.assertEqual(result, GameSessionResult.FORFEIT)
        self.assertIsNone(winner_slot)

        self.assertIsNone(check_winner(board))
        self.assertFalse(is_draw(board))