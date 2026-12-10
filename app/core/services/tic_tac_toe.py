# Game rules

# View index:              in game:

#  0 | 1 | 2              X | O | .
# ---+---+---            ---+---+---
#  3 | 4 | 5              . | X | .
# ---+---+---            ---+---+---
#  6 | 7 | 8              O | . | .

# board = "XO..X.O.."

WINNING_COMBINATIONS = (
    (0, 1, 2),
    (3, 4, 5),
    (6, 7, 8),
    (0, 3, 6),
    (1, 4, 7),
    (2, 5, 8),
    (0, 4, 8),
    (2, 4, 6),
)

class InvalidGameMove(ValueError):
    """Coup refusé par les règles du morpion."""# Python convention for documenting a class: use triple quotes

    pass


def is_valid_move(board, position):
    if type(position) is not int:
        return False

    if position < 0 or position >= 9:
        return False

    return board[position] == "."

def check_winner(board):
    # Compare three non-empty cells on the board
    for a, b, c in WINNING_COMBINATIONS:
        if board[a] != "." and board[a] == board[b] == board[c]:
            return board[a] # Return the winner's symbol

    return None

# Board is full; no winner
def is_draw(board):
    return "." not in board and check_winner(board) is None

def apply_move(board, position, symbol):
    # Raise early if the symbols are not X or O
    if symbol not in ("X", "O"):
        raise ValueError("Symbole invalide")

    # A finished game does not accept any more moves
    if check_winner(board) is not None or is_draw(board):
            raise InvalidGameMove("Partie terminée.")

    # Available cell
    if not is_valid_move(board, position):
        raise InvalidGameMove("Coup invalide")

    # It would be nice to write board[4] = "X", but Python strings are immutable
    # This means we need to build a new board
    return board[:position] + symbol + board[position + 1:]
    # Slicing, or sequence slicing
    # string[start:end] gets characters from the start index (inclusive) to the end index (exclusive)
    # If start is omitted, slicing begins at the first character; if end is omitted, it continues to the last character

