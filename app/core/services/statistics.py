
from django.db.models import Q

from core.models import (
    GameSession,
    GameSessionResult,
    GameSessionStatus,
    User,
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

def init_statistics():
    stats = {}
    for user in User.objects.only("id", "username"):
        stats[user.pk] = {
            "user_id": user.pk,
            "username": user.username,
            "games_played": 0,
            "wins": 0,
            "losses": 0,
            "draws": 0,
            "win_rate": None,
        }
    return stats

def get_finished_sessions():
    sessions = GameSession.objects.filter(status=GameSessionStatus.FINISHED).select_related("party")
    return sessions

def update_player_statistics(stats, session, player_slot):
    stats["games_played"] += 1

    if session.result == GameSessionResult.DRAW or (session.result == GameSessionResult.FORFEIT and session.winner_slot is None):
        stats["draws"] += 1

    elif session.winner_slot == player_slot:
        stats["wins"] += 1

    elif session.winner_slot is not None:
        stats["losses"] += 1

def update_leaderboard(leaderboard, finished_sessions):
    for session in finished_sessions:
        player_1_id = session.party.player_1_id
        player_2_id = session.party.player_2_id
        if player_1_id in leaderboard:
            update_player_statistics(leaderboard[player_1_id], session, 1)
        if player_2_id in leaderboard:
            update_player_statistics(leaderboard[player_2_id], session, 2)

def calculate_win_rates(leaderboard):
    for stats in leaderboard.values():
        if stats["games_played"] > 0:
            stats["win_rate"] = (stats["wins"] / stats["games_played"]) * 100


def leaderboard_sort_key(stats):
    win_rate = stats["win_rate"]

    if win_rate is None:
        win_rate = -1

    # prio nb win, puis winrate si égalité, puis id si égalité
    return (
        -stats["wins"],
        -win_rate,
        stats["user_id"],
    )

def sort_leaderboard(leaderboard):
    leaderboard = list(leaderboard.values())
    leaderboard.sort(key=leaderboard_sort_key)

    rank = 1
    for stats in leaderboard:
        stats["rank"] = rank
        if stats["win_rate"] is not None:
            stats["win_rate"] = round(stats["win_rate"], 2)
        rank += 1

    return leaderboard

def get_leaderboard():
    # # récupérer les users
    # # trier par ... ? à déterminer logique de tri
    # # default trié par user.pk
    # for user in User.objects.all():
    #     stats = get_user_statistics(user)
    #     leaderboard.append(stats)
    # return leaderboard

    leaderboard = init_statistics()
    finished_sessions= get_finished_sessions()
    update_leaderboard(leaderboard, finished_sessions)

    #
    calculate_win_rates(leaderboard)
    #

    return sort_leaderboard(leaderboard)