# Manage a round in the database

# Identify the player
# Check whose turn it is
# Record the move
# Finish a round


# play_move()


from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.utils import timezone

from core.models import (
    GameSession,
    GameSessionStatus,
    GameSessionResult,
    GameSymbol,
    PartyStatus,
    Party
)
from core.services.tic_tac_toe import (
    apply_move,
    check_winner,
    is_draw,
    InvalidGameMove,
)


@transaction.atomic
def play_move(session_id, user, position):
    party_id = GameSession.objects.values_list(
        "party_id",
        flat=True,
    ).get(pk=session_id)

    party = Party.objects.select_for_update().get(pk=party_id)

    session = GameSession.objects.select_for_update().get(pk=session_id)

    # Check that the user belongs to the lobby
    if user.pk not in (party.player_1_id, party.player_2_id):
        raise PermissionDenied("Vous ne participez pas à cette partie.")

    # Check that the round is active
    if party.status != PartyStatus.PLAYING or session.status != GameSessionStatus.RUNNING:
        raise InvalidGameMove("La partie n'est pas en cours.")

    # Get the connected player's symbol
    player_slot = 1 if user.pk == party.player_1_id else 2

    symbol = (
        GameSymbol.X
        if player_slot == session.x_player_slot
        else GameSymbol.O
    )

    # Check that it is this player's turn
    if session.current_turn != symbol:
        raise InvalidGameMove("Ce n'est pas votre tour.")

    # Make the move
    session.board = apply_move(session.board, position, symbol)

    winner = check_winner(session.board)

    if winner is not None:
        session.status = GameSessionStatus.FINISHED
        session.result = (
            GameSessionResult.X_WIN
            if winner == GameSymbol.X
            else GameSessionResult.O_WIN
        )
        session.winner_slot = player_slot
        session.ended_at = timezone.now()

    elif is_draw(session.board):
        session.status = GameSessionStatus.FINISHED
        session.result = GameSessionResult.DRAW
        session.ended_at = timezone.now()

    else:
        # The game is still in progress -> switch turns
        session.current_turn = (
            GameSymbol.O if symbol == GameSymbol.X else GameSymbol.X
        )

    # If the round is over, the lobby waits for a rematch
    if session.status == GameSessionStatus.FINISHED:
        party.status = PartyStatus.REMATCH
        party.player_1_wants_rematch = False
        party.player_2_wants_rematch = False
        party.save(update_fields=[
            "status",
            "player_1_wants_rematch",
            "player_2_wants_rematch",
            "updated_at",
        ])

    session.save(update_fields=[
        "board",
        "current_turn",
        "status",
        "result",
        "winner_slot",
        "ended_at",
        "updated_at",
    ])

    return session
