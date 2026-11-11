# gestion d'une manche en BDD

# identifier le joueur
# vérifier son tour
# enregistrer le coup
# terminer une manche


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
)
from core.services.tic_tac_toe import (
    apply_move,
    check_winner,
    is_draw,
)


@transaction.atomic
def play_move(session_id, user, position):
    # on récupère et verrouille la manche pendant le coup
    session = (
        GameSession.objects
        .select_related("party") # vérouille la Party
        .select_for_update() # vérouille les lignes d'une transaction, protège contre 2 coups simultanés,
        # on peut voir ça un ppeu comme un mutex, 
        # mais au niveau base de données plutôt que threads
        .get(pk=session_id)
    )

    party = session.party

    # check que le user appartient au lobby
    if user.pk not in (party.player_1_id, party.player_2_id):
        raise PermissionDenied("Vous ne participez pas à cette partie.")

    # check que la manche est active
    if party.status != PartyStatus.PLAYING or session.status != GameSessionStatus.RUNNING:
        raise ValueError("La partie n'est pas en cours.")

    # récupération du symbole du joueur connecté
    player_slot = 1 if user.pk == party.player_1_id else 2

    symbol = (
        GameSymbol.X
        if player_slot == session.x_player_slot
        else GameSymbol.O
    )

    # on vérifie que c'est bien son tour
    if session.current_turn != symbol:
        raise ValueError("Ce n'est pas votre tour.")

    # on effectue le coup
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
        # partie toujours en cours -> on change de tour
        session.current_turn = (
            GameSymbol.O if symbol == GameSymbol.X else GameSymbol.X
        )

    # si la manche est terminée, le lobby attend une revanche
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
