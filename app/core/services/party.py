# service chargé de la rencontre entre joueurs

# join matchmaking
# - user déjà en matchmaking ou en lobby ?
# - si lobby non existant le créer, sinon ajouter en tant que player_2
# - créer une GameSession, attribution aléatoire de X et O
# - basculer l'état du lobby à PLAYING

# abandon et déconnexion
# quitter : défaite immédiate si manche active
# joueur ferme le navigateur : lobby conservé, 
# si reconnexion avant 60 secondes (AFK time) il retrouve sa partie
# sinon défaite par abandon

# leave_parti(party, user)
# update_presence(party, user)
# check_inactive_players(party)

# cas à penser : si premier joueur déco alors qu'il attend un adversaire : que devient le lobby

# gestion revanche : si les 2 joueurs ont accepté, création d'une nouvelle GameSession

# permission de refuser une revanche ou quitter le lobby sans pénalité entre 2 manches

import secrets

from django.core.exceptions import ValidationError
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
    # on vérifie si l'utilisateur participe déjà
    # à un lobby actif, en player_1 ou player_2
    active_party = Party.objects.filter(
        Q(player_1=user) | Q(player_2=user)
    ).exclude(
        status=PartyStatus.CLOSED
    ).exists() # évite de charger les objets complets depuis mariadb

    if active_party:
        raise ValidationError(
            "Vous participez déjà à un lobby actif."
        ) # TODO: convertir cette erreur en response http lors de la vue DRF

    # pas de lobby actif : on crée un lobby en attente
    return Party.objects.create(
        player_1=user,
        status=PartyStatus.WAITING,
        player_1_last_seen_at=timezone.now(), #AFK init
    )


@transaction.atomic
def join_waiting_party(user):
    # un joueur ne peut pas rejoindre un autre lobby actif
    if Party.objects.filter(
        Q(player_1=user) | Q(player_2=user)
    ).exclude(status=PartyStatus.CLOSED).exists():
        raise ValidationError(
            "Vous participez déjà à un lobby actif."
        )

    # on prend le lobby disponible le plus ancien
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

    # aucun lobby disponible
    if party is None:
        return None

    # le deuxième joueur rejoint le lobby
    party.player_2 = user
    party.player_2_last_seen_at = timezone.now()
    party.status = PartyStatus.PLAYING

    # enregistrement du lobby
    party.save(update_fields=[
        "player_2",
        "player_2_last_seen_at",
        "status",
        "updated_at",
    ])

    # /rand pour déterminer qui joue X et O
    x_player_slot = secrets.randbelow(2) + 1 # borne max exclu

    # création de la première manche
    GameSession.objects.create(
        party=party,
        x_player_slot=x_player_slot,
    )

    return party


def join_matchmaking(user):
    with matchmaking_lock():
        with transaction.atomic():
            #get lobby or create
            party = join_waiting_party(user)
            if party is None:
                party = create_waiting_party(user)

            return party



def cancel_matchmaking(user, party_id):
    with matchmaking_lock():
        with transaction.atomic():
            #lock sql
            party = (
                Party.objects
                .select_for_update()
                .get(pk=party_id)
            )

            if party.player_1_id != user.pk:
                raise ValidationError(
                    "Vous ne pouvez pas annuler ce matchmaking."
                )

            # si pas de player 2 on delete, sinon la party se lance 
            # et on rentre dans le cas de "un user qui quitte = abandon"
            if (
                party.status != PartyStatus.WAITING
                or party.player_2_id is not None
            ):
                raise ValidationError(
                    "Le matchmaking est déjà terminé."
                )
            party.delete()

# TODO: abandon : 
# cas à gérer en fonction du status
# - waiting : cancel matchmaking
# - playing : fin de manche par abandon
# - rematch : fermer lobby sans modifier manche terminée
# - closed : refus
@transaction.atomic
def leave_party(user, party_id):
    party = Party.objects.select_for_update().get(pk=party_id)
    # user externe
    if user.pk not in (party.player_1_id, party.player_2_id):
        raise ValidationError(
            "Vous ne participez pas à ce lobby."
        )
    # case waiting
    if party.status == PartyStatus.WAITING:
        raise ValidationError(
            "Annuler d'abord le matchmaking."
        )

    #case lobby déjà fermé
    if party.status == PartyStatus.CLOSED:
        raise ValidationError(
            "Ce lobby est déjà fermé."
        )

    # case partie en cours
    if party.status == PartyStatus.PLAYING:
        # lock de la manche
        session = (
            GameSession.objects.select_for_update().get(
                party=party,
                status=GameSessionStatus.RUNNING,
            )
        )
        # set l'adversaire comme winner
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

    # case rematch comme playing, on delete le lobby ensuite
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