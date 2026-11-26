# règles du jeu

# vue index :              in game :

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
    """Coup refusé par les règles du morpion."""#convention python pour documenter une class les 3 " = docstring
    pass


def is_valid_move(board, position):
    if type(position) is not int:
        return False

    if position < 0 or position >= 9:
        return False

    return board[position] == "."

def check_winner(board):
    #on compare 3 éléments non "vides" du board
    for a, b, c in WINNING_COMBINATIONS:
        if board[a] != "." and board[a] == board[b] == board[c]:
            return board[a] # on return le char du winner

    return None

# map full no winner
def is_draw(board):
    return "." not in board and check_winner(board) is None

def apply_move(board, position, symbol):
    # throw early si les symboles ne sont ni X ni O
    if symbol not in ("X", "O"):
        raise ValueError("Symbole invalide")

    #une partie finie n'accepte plus de nouveaux coups
    if check_winner(board) is not None or is_draw(board):
            raise InvalidGameMove("Partie terminée.")

    # case dispo
    if not is_valid_move(board, position):
        raise InvalidGameMove("Coup invalide")

    # on aimerait bien dire board[4] = "X" mais non, vive la vie
    # les strings en python sont immuables
    #ça veut dire qu'on doit construire un nouveau plateau
    return board[:position] + symbol + board[position + 1:]
    #slicing ou découpage de séquence
    # string[debut:fin] récupère les char depuis l'index début inclus jusqu'à fin exclus 
    # si début non renseigné, on start au premier char, si fin non renseignée on grep jusqu'au dernier char

