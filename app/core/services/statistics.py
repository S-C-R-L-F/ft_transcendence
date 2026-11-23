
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
