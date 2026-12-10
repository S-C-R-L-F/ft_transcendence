# Service responsible for matching players

# join matchmaking
# - Is the user already in matchmaking or in a lobby?
# - If no lobby exists, create one; otherwise, join as player_2
# - Create a GameSession and randomly assign X and O
# - Set the lobby status to PLAYING

# Forfeits and disconnections
# Leaving causes an immediate loss if a round is active
# If a player closes the browser, keep the lobby;
# if they reconnect within 60 seconds (the AFK timeout), they can resume the game
# otherwise, they lose by forfeit

# leave_parti(party, user)
# update_presence(party, user)
# check_inactive_players(party)

# Case to consider: what happens to the lobby if the first player disconnects while waiting for an opponent?

# Rematch handling: create a new GameSession if both players accept

# Allow players to decline a rematch or leave the lobby without penalty between rounds

import secrets
from datetime import timedelta

from django.core.exceptions import (
    ValidationError,
    PermissionDenied,
)
from django.db.models import Q
from django.db import connection, transaction
from django.utils import timezone

from core.models import (
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)

from contextlib import contextmanager
MATCHMAKING_LOCK = "ft_lock"

@contextmanager
def matchmaking_lock():
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT GET_LOCK(%s, %s)",
            [MATCHMAKING_LOCK, 5],
        )
        acquired = cursor.fetchone()[0]

    if acquired != 1:
        raise TimeoutError("Le matchmaking est occupé. Réessayez.")

    try:
        yield
    finally:
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT RELEASE_LOCK(%s)",
                [MATCHMAKING_LOCK],
            )


def create_waiting_party(user):
    # Check whether the user is already participating
    # in an active lobby as player_1 or player_2
    active_party = Party.objects.filter(
        Q(player_1=user) | Q(player_2=user)
    ).exclude(
        status=PartyStatus.CLOSED
    ).exists() # Avoids loading complete objects from MariaDB

    if active_party:
        raise ValidationError(
            "Vous participez déjà à un lobby actif."
        ) # TODO: Convert this error to an HTTP response in the DRF view

    # No active lobby: create a waiting lobby
    return Party.objects.create(
        player_1=user,
        status=PartyStatus.WAITING,
        player_1_last_seen_at=timezone.now(), #AFK init
    )


@transaction.atomic
def join_waiting_party(user):
    # A player cannot join another active lobby
    if Party.objects.filter(
        Q(player_1=user) | Q(player_2=user)
    ).exclude(status=PartyStatus.CLOSED).exists():
        raise ValidationError(
            "Vous participez déjà à un lobby actif."
        )

    # Choose the oldest available lobby
    party = (
        Party.objects
        .select_for_update()
        .filter(
            status=PartyStatus.WAITING,
            player_2__isnull=True,
        )
        .exclude(player_1=user)
        .order_by("created_at", "pk") # order_by => FIFO
        .first()
    )

    # No lobby available
    if party is None:
        return None

    # The second player joins the lobby
    party.player_2 = user
    party.player_2_last_seen_at = timezone.now()
    party.status = PartyStatus.PLAYING

    # Save the lobby
    party.save(update_fields=[
        "player_2",
        "player_2_last_seen_at",
        "status",
        "updated_at",
    ])

    # Randomly determine who plays X and O
    x_player_slot = secrets.randbelow(2) + 1 # Upper bound is exclusive

    # Create the first round
    GameSession.objects.create(
        party=party,
        x_player_slot=x_player_slot,
    )

    return party


def join_matchmaking(user):
    with matchmaking_lock():
        with transaction.atomic():
            # Clean up before searching for an opponent
            cleanup_expired_waiting_parties()

            # Retrieve the player's active lobby, if one exists
            existing_party = (
                Party.objects.select_for_update().filter(
                    Q(player_1=user) | Q(player_2=user)
                )
                .exclude(status=PartyStatus.CLOSED)
                .order_by("created_at", "pk")
                .first()
            )

            if existing_party is not None:
                result = _expire_locked_party(
                    existing_party,
                    timezone.now(),
                )
                if result == "unchanged":
                    return existing_party
            
            # Get the lobby or create one
            party = join_waiting_party(user)
            if party is None:
                party = create_waiting_party(user)

            return party



def cancel_matchmaking(user, party_id):
    with matchmaking_lock():
        with transaction.atomic():
            # SQL lock
            party = (
                Party.objects
                .select_for_update()
                .get(pk=party_id)
            )

            if party.player_1_id != user.pk:
                raise PermissionDenied(
                    "Vous ne pouvez pas annuler ce matchmaking."
                )

            # If there is no player 2, delete the lobby; otherwise, start the party
            # and handle it as "a player leaving = forfeit"
            if (
                party.status != PartyStatus.WAITING
                or party.player_2_id is not None
            ):
                raise ValidationError(
                    "Le matchmaking est déjà terminé."
                )
            party.delete()

# TODO: forfeit:
# Cases to handle depending on the status
# - waiting : cancel matchmaking
# - playing: end the round by forfeit
# - rematch: close the lobby without modifying the finished round
# - closed: reject
@transaction.atomic
def leave_party(user, party_id):
    party = Party.objects.select_for_update().get(pk=party_id)
    # External user
    if user.pk not in (party.player_1_id, party.player_2_id):
        raise PermissionDenied(
            "Vous ne participez pas à ce lobby."
        )
    # case waiting
    if party.status == PartyStatus.WAITING:
        raise ValidationError(
            "Annuler d'abord le matchmaking."
        )

    # Lobby is already closed
    if party.status == PartyStatus.CLOSED:
        raise ValidationError(
            "Ce lobby est déjà fermé."
        )

    # Game in progress
    if party.status == PartyStatus.PLAYING:
        # Lock the round
        session = (
            GameSession.objects.select_for_update().get(
                party=party,
                status=GameSessionStatus.RUNNING,
            )
        )
        # Set the opponent as the winner
        session.winner_slot = (
            2 if user.pk == party.player_1_id else 1
        )
        session.status = GameSessionStatus.FINISHED
        session.result = GameSessionResult.FORFEIT
        session.ended_at = timezone.now()
        session.save(update_fields=[
            "winner_slot",
            "status",
            "result",
            "ended_at",
            "updated_at",
        ])

    # Handle a rematch like a playing game, then delete the lobby
    party.status = PartyStatus.CLOSED
    party.player_1_wants_rematch = False
    party.player_2_wants_rematch = False
    party.save(update_fields=[
        "status",
        "player_1_wants_rematch",
        "player_2_wants_rematch",
        "updated_at",
    ])
    return party

# Alternate the symbols
def get_rematch_x_slot(previous_session):
    return 2 if previous_session.x_player_slot == 1 else 1

@transaction.atomic
def request_rematch(user, party_id):
    # Lock the party
    party = Party.objects.select_for_update().get(pk=party_id)

    #check 403
    if user.pk not in (party.player_1_id, party.player_2_id):
        raise PermissionDenied(
            "Vous ne participez pas à ce lobby."
        )
    #check status
    if party.status != PartyStatus.REMATCH:
        raise ValidationError(
            "Ce lobby n'est pas en attente de revanche."
        )

    # Get the latest finished round
    previous_session = (
        GameSession.objects
        .select_for_update()
        .filter(party=party)
        .order_by("-id")
        .first()
    )

    if (
        previous_session is None
        or previous_session.status != GameSessionStatus.FINISHED
    ):
        raise ValueError(
            "Lobby en REMATCH sans manche terminée."
        )

    if user.pk == party.player_1_id:
        party.player_1_wants_rematch = True
    else:
        party.player_2_wants_rematch = True

    if not (
        party.player_1_wants_rematch
        and party.player_2_wants_rematch
    ):
        party.save(update_fields=[
            "player_1_wants_rematch",
            "player_2_wants_rematch",
            "updated_at",
        ])
        return party

    # Both players accepted; start a new round
    next_x_slot = get_rematch_x_slot(previous_session)

    GameSession.objects.create(
        party=party,
        x_player_slot=next_x_slot,
    )

    party.status = PartyStatus.PLAYING
    party.player_1_wants_rematch = False
    party.player_2_wants_rematch = False

    party.save(update_fields=[
        "status",
        "player_1_wants_rematch",
        "player_2_wants_rematch",
        "updated_at",
    ])

    return party


@transaction.atomic
def update_player_presence(user, party_id):
    party = Party.objects.select_for_update().get(pk=party_id)
    if user.pk not in (party.player_1_id, party.player_2_id):
        raise PermissionDenied(
            "Vous n'êtes pas dans ce lobby."
        )
    if party.status == PartyStatus.CLOSED:
        raise ValidationError(
            "Ce lobby est fermé."
        )

    now = timezone.now()
    if user.pk == party.player_1_id:
        party.player_1_last_seen_at = now
        field = "player_1_last_seen_at"
    else:
        party.player_2_last_seen_at = now
        field = "player_2_last_seen_at"

    party.save(update_fields=[field])

    return party

# TODO: update this after the development phase
PRESENCE_TIMEOUT = timedelta(seconds=30) # 30 seconds for testing; increase to 60 later

def _expire_locked_party(party, now):

    if party.status == PartyStatus.CLOSED:
        return "unchanged"

    cutoff = now - PRESENCE_TIMEOUT

    player_1_seen = (party.player_1_last_seen_at or party.created_at)
    player_1_expired = player_1_seen <= cutoff

    if party.status == PartyStatus.WAITING:
        if player_1_expired:
            party.delete()
            return "deleted"

        return "unchanged"

    if party.player_2_id is None:
        raise ValueError("Lobby actif sans deuxième joueur.")

    player_2_seen = (party.player_2_last_seen_at or party.created_at)
    player_2_expired = player_2_seen <= cutoff

    if not player_1_expired and not player_2_expired:
        return "unchanged"

    if party.status == PartyStatus.PLAYING:
        session = (GameSession.objects.select_for_update()
            .get(party=party, status=GameSessionStatus.RUNNING)
        )

        if player_1_expired and player_2_expired:
            session.winner_slot = None
        elif player_1_expired:
            session.winner_slot = 2
        else:
            session.winner_slot = 1

        session.status = GameSessionStatus.FINISHED
        session.result = GameSessionResult.FORFEIT
        session.ended_at = now

        session.save(update_fields=[
            "winner_slot",
            "status",
            "result",
            "ended_at",
            "updated_at",
        ])

    party.status = PartyStatus.CLOSED
    party.player_1_wants_rematch = False
    party.player_2_wants_rematch = False

    party.save(update_fields=[
        "status",
        "player_1_wants_rematch",
        "player_2_wants_rematch",
        "updated_at",
    ])

    return "closed"

def expire_inactive_party(party_id, now=None):
    # Lock, as with matchmaking and cancellation
    with matchmaking_lock():
        with transaction.atomic():
            party = (
                Party.objects
                .select_for_update()
                .filter(pk=party_id)
                .first()
            )

            # Lobby already deleted or closed
            if party is None:
                return "unchanged"

            if now is None:
                now = timezone.now()

            return _expire_locked_party(party, now)

def cleanup_expired_waiting_parties():
    cutoff = timezone.now() - PRESENCE_TIMEOUT

    # Retrieve waiting lobbies with an AFK player
    expired_parties = (
        Party.objects
        .select_for_update()
        .filter(
            status=PartyStatus.WAITING,
            player_2__isnull=True, # Django ORM __isnull checks
            # whether a field contains an SQL NULL value
        )
        .filter(
            Q(player_1_last_seen_at__lte=cutoff) # __lte means "less than or equal"
            | Q(
                player_1_last_seen_at__isnull=True,
                created_at__lte=cutoff,
            )
        )
    )

    # Clean up lobbies with confirmed AFK players and lobbies without user_1
    for party in expired_parties:
        party.delete()
