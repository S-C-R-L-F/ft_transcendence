from datetime import timedelta

from core.models import (
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)

from .constants import (
    DEMO_PARTY_COUNT,
    DEMO_HISTORY_DAYS,
    DEMO_MIN_SESSIONS_PER_PARTY,
    DEMO_MAX_SESSIONS_PER_PARTY,
    DEMO_MIN_GAME_DURATION,
    DEMO_MAX_GAME_DURATION,
    DEMO_MIN_REMATCH_DELAY,
    DEMO_MAX_REMATCH_DELAY,
)

from .game_simulation import generate_demo_game


def create_demo_game_session(party, started_at, x_slot, rng):
    board, current_turn, result, winner_slot = generate_demo_game(
        rng,
        x_slot,
    )

    duration = rng.randint(
        DEMO_MIN_GAME_DURATION,
        DEMO_MAX_GAME_DURATION,
    )

    ended_at = started_at + timedelta(seconds=duration)

    session = GameSession.objects.create(
        party=party,
        x_player_slot=x_slot,
        board=board,
        current_turn=current_turn,
        status=GameSessionStatus.FINISHED,
        winner_slot=winner_slot,
        result=result,
        ended_at=ended_at,
    )

    # update pour contourner les timestamps automatiques
    GameSession.objects.filter(pk=session.pk).update(
        started_at=started_at,
        updated_at=ended_at,
    )

    return session


def create_demo_party(users, rng):
    player_1, player_2 = rng.sample(users, 2)

    return Party.objects.create(
        player_1=player_1,
        player_2=player_2,
        status=PartyStatus.CLOSED,
    )

def update_demo_party_dates(party, created_at, ended_at):
    Party.objects.filter(pk=party.pk).update(
        created_at=created_at,
        updated_at=ended_at,
        player_1_last_seen_at=ended_at,
        player_2_last_seen_at=ended_at,
    )

def create_demo_party_sessions(party, started_at, rng):
    session_count = rng.randint(
        DEMO_MIN_SESSIONS_PER_PARTY,
        DEMO_MAX_SESSIONS_PER_PARTY,
    )

    x_slot = rng.randint(1, 2)
    played_sessions = 0

    for _ in range(session_count):
        session = create_demo_game_session(
            party,
            started_at,
            x_slot,
            rng,
        )

        played_sessions += 1
        ended_at = session.ended_at

        # un forfait entraîne la fermeture du lobby
        if session.result == GameSessionResult.FORFEIT:
            break

        # alternance des symboles lors d'une revanche
        if x_slot == 1:
            x_slot = 2
        else:
            x_slot = 1

        # délai avant le lancement de la revanche
        started_at = ended_at + timedelta(
            seconds=rng.randint(
                DEMO_MIN_REMATCH_DELAY,
                DEMO_MAX_REMATCH_DELAY,
            )
        )

    return played_sessions, ended_at

def create_demo_parties(users, now, rng):
    total_sessions = 0

    for _ in range(DEMO_PARTY_COUNT):
        created_at = now - timedelta(
            days=rng.randint(1, DEMO_HISTORY_DAYS)
        )

        party = create_demo_party(users, rng)

        session_count, ended_at = create_demo_party_sessions(
            party,
            created_at,
            rng,
        )

        update_demo_party_dates(
            party,
            created_at,
            ended_at,
        )

        total_sessions += session_count

    return total_sessions

