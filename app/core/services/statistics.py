
from django.db.models import Q

from core.models import (
    GameSession,
    GameSessionResult,
    GameSessionStatus,
)


def get_user_statistics(user):
    # toutes les manches terminées auxquelles participe le joueur
    sessions = GameSession.objects.filter(
        Q(party__player_1=user) | Q(party__player_2=user),
        status=GameSessionStatus.FINISHED,
    )

    # le joueur a gagné s'il correspond au winner_slot
    wins_filter = (
        Q(party__player_1=user, winner_slot=1)
        | Q(party__player_2=user, winner_slot=2)
    )

    games_played = sessions.count()
    wins = sessions.filter(wins_filter).count()

    # matchs nuls classiques
    regular_draws = sessions.filter(
        result=GameSessionResult.DRAW,
    ).count()

    # victoires de l'adversaire, par forfait inclus
    losses = sessions.filter(
        winner_slot__isnull=False,
    ).exclude(wins_filter).count()

    #double afk
    no_result = sessions.filter(
        result = GameSessionResult.FORFEIT,
        winner_slot__isnull=True,
    ).count()

    # à voir si on compte les double afk comme draw, c'est un cas qui arrivera rarement mais sait on jamais
    draws = regular_draws + no_result

    return {
        "user_id": user.pk,
        "games_played": games_played,
        "wins": wins,
        "losses": losses,
        "draws": draws,
        "no_result": no_result,
    }


def get_user_match_history(user):
    sessions = (
        GameSession.objects.filter(
            Q(party__player_1=user) | Q(party__player_2=user),
            status=GameSessionStatus.FINISHED,
        )
        .select_related(
            "party",
            "party__player_1",
            "party__player_2",
        )
        .order_by("-ended_at", "-id")
    )

    matches = []

    for session in sessions:
        party = session.party

        my_slot = 1 if party.player_1_id == user.pk else 2
        opponent = party.player_2 if my_slot == 1 else party.player_1

        if session.result == GameSessionResult.DRAW:
            result = "DRAW"
        elif session.winner_slot is None:
            result = "DRAW"  # Double AFK
        elif session.winner_slot == my_slot:
            result = "WIN"
        else:
            result = "LOSS"

        my_symbol = (
            "X" if session.x_player_slot == my_slot else "O"
        )

        matches.append({
            "id": session.pk,
            "party_id": party.pk,
            "opponent": {
                "id": opponent.pk,
                "username": opponent.username,
            },
            "result": result,
            "game_result": session.result,
            "my_symbol": my_symbol,
            "started_at": session.started_at,
            "ended_at": session.ended_at,
        })

    return {
        "user_id": user.pk,
        "matches": matches,
    }