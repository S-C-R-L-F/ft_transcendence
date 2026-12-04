from django.core.exceptions import ValidationError

from core.models import (
    GameSessionResult,
    GameSymbol,
)

from core.services.tic_tac_toe import (
    is_valid_move,
    apply_move,
    check_winner,
    is_draw,
)

from .constants import (
    DEMO_FORFEIT_RATE,
    DEMO_DOUBLE_AFK_RATE,
)


def get_demo_available_positions(board):
    positions = []

    for position in range(9):
        if is_valid_move(board, position):
            positions.append(position)

    return positions

def simulate_demo_game(rng):
    board = "........."
    current_turn = GameSymbol.X

    while True:
        positions = get_demo_available_positions(board)

        position = rng.choice(positions)

        board = apply_move(
            board,
            position,
            current_turn,
        )

        # fin de manche
        if check_winner(board) is not None or is_draw(board):
            break

        # changement de joueur
        if current_turn == GameSymbol.X:
            current_turn = GameSymbol.O
        else:
            current_turn = GameSymbol.X

    return board, current_turn


def get_demo_game_result(board, x_slot):
    winner = check_winner(board)

    if winner == GameSymbol.X:
        return GameSessionResult.X_WIN, x_slot

    if winner == GameSymbol.O:
        o_slot = 2 if x_slot == 1 else 1
        return GameSessionResult.O_WIN, o_slot

    if is_draw(board):
        return GameSessionResult.DRAW, None

    raise ValidationError(
        "La manche de démonstration n'est pas terminée."
    )


def simulate_demo_unfinished_game(rng):
    board = "........."
    current_turn = GameSymbol.X

    # interruption de la manche avant une victoire possible
    move_count = rng.randint(0, 4)

    for _ in range(move_count):
        positions = get_demo_available_positions(board)
        position = rng.choice(positions)

        board = apply_move(
            board,
            position,
            current_turn,
        )

        if current_turn == GameSymbol.X:
            current_turn = GameSymbol.O
        else:
            current_turn = GameSymbol.X

    return board, current_turn



def get_demo_forfeit_winner(rng):
    # double AFK
    if rng.random() < DEMO_DOUBLE_AFK_RATE:
        return None

    return rng.randint(1, 2)

def generate_demo_game(rng, x_slot):
    if rng.random() < DEMO_FORFEIT_RATE:
        board, current_turn = simulate_demo_unfinished_game(rng)

        result = GameSessionResult.FORFEIT
        winner_slot = get_demo_forfeit_winner(rng)

    else:
        board, current_turn = simulate_demo_game(rng)

        result, winner_slot = get_demo_game_result(
            board,
            x_slot,
        )

    return board, current_turn, result, winner_slot

