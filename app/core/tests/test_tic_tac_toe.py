
from django.test import SimpleTestCase #not a test case because we do not need to create a test database

from core.services.tic_tac_toe import (
    is_valid_move,
    check_winner,
    is_draw,
    apply_move,
)


class TicTacToeServiceTest(SimpleTestCase):

    def test_valid_move_on_empty_cell(self):
        board = "........."

        self.assertTrue(is_valid_move(board, 4))

    def test_invalid_move_on_occupied_cell(self):
        board = "X........"

        self.assertFalse(is_valid_move(board, 0))

    def test_invalid_move_outside_board(self):
        board = "........."

        self.assertFalse(is_valid_move(board, -1))
        self.assertFalse(is_valid_move(board, 9))

    def test_invalid_move_with_wrong_type(self):
        board = "........."

        self.assertFalse(is_valid_move(board, "4"))
        self.assertFalse(is_valid_move(board, True))

    def test_winner_on_row(self):
        board = "XXXOO...."

        self.assertEqual(check_winner(board), "X")

    def test_winner_on_column(self):
        board = "XO.XO.X.O"

        self.assertEqual(check_winner(board), "X")

    def test_winner_on_diagonal(self):
        board = "XOO.X...X"

        self.assertEqual(check_winner(board), "X")

    def test_no_winner(self):
        board = "XO......."

        self.assertIsNone(check_winner(board))

    def test_draw(self):
        board = "XOXXOOOXX"

        self.assertTrue(is_draw(board))

    def test_no_draw_when_game_continues(self):
        board = "XO......."

        self.assertFalse(is_draw(board))

    def test_no_draw_when_player_wins(self):
        board = "XXXOOXOXO"

        self.assertFalse(is_draw(board))

    def test_apply_valid_move(self):
        board = "........."

        new_board = apply_move(board, 4, "X")

        self.assertEqual(new_board, "....X....")

    def test_apply_move_does_not_modify_original_board(self):
        board = "........."

        apply_move(board, 4, "X")

        self.assertEqual(board, ".........")

    def test_apply_move_on_occupied_cell(self):
        board = "X........"

        with self.assertRaises(ValueError):
            apply_move(board, 0, "O")

    def test_apply_move_with_invalid_symbol(self):
        board = "........."

        with self.assertRaises(ValueError):
            apply_move(board, 4, "A")


    def test_apply_move_after_winner(self):
        board = "XXXOO...."

        with self.assertRaisesRegex(
            ValueError,
            "Partie terminée.",
        ):
            apply_move(board, 5, "O")

    def test_apply_move_after_draw(self):
        board = "XOXXOOOXX"

        with self.assertRaisesRegex(
            ValueError,
            "Partie terminée.",
        ):
            apply_move(board, 4, "X")
