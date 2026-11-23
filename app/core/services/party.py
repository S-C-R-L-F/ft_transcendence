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
            #on nettoie avant de chercher un adversaire 
            cleanup_expired_waiting_parties()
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
                raise PermissionDenied(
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
        raise PermissionDenied(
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

#on alterne les symboles
def get_rematch_x_slot(previous_session):
    return 2 if previous_session.x_player_slot == 1 else 1

@transaction.atomic
def request_rematch(user, party_id):
    # verrou party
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

    # get dernière manche terminée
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

    # les 2 ont accepté, nouvelle manche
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

#TODO: maj ici après phase de dev
PRESENCE_TIMEOUT = timedelta(seconds=30) # 30 secondes pour test, on changera pour 60 plus tard


def expire_inactive_party(party_id, now=None):
    #  verrou comme pour le matchmaking et son annulation
    with matchmaking_lock():
        with transaction.atomic():
            party = (
                Party.objects
                .select_for_update()
                .filter(pk=party_id)
                .first()
            )

            # lobby déjà supprimé ou fermé
            if party is None or party.status == PartyStatus.CLOSED:
                return "unchanged"

            if now is None:
                now = timezone.now()

            cutoff = now - PRESENCE_TIMEOUT

            # si présence jamais renseignée , alors on utilise la date
            # de création comme value initiale
            player_1_seen = (
                party.player_1_last_seen_at or party.created_at
            )

            player_1_expired = player_1_seen <= cutoff

            # lobby en attente, on delete
            if party.status == PartyStatus.WAITING:
                if player_1_expired:
                    party.delete()
                    return "deleted"

                return "unchanged"

            # PLAYING ou REMATCH : les deux joueurs existent
            if party.player_2_id is None:
                raise ValueError(
                    "Lobby actif sans deuxième joueur."
                )

            player_2_seen = (
                party.player_2_last_seen_at or party.created_at
            )

            player_2_expired = player_2_seen <= cutoff

            # les deux joueurs sont encore présents
            if not player_1_expired and not player_2_expired:
                return "unchanged"

            if party.status == PartyStatus.PLAYING:
                session = (
                    GameSession.objects
                    .select_for_update()
                    .get(
                        party=party,
                        status=GameSessionStatus.RUNNING,
                    )
                )

                # un joueur absent : l'autre gagne
                # si 2 absents : aucun gagnant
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

            # PLAYING ou REMATCH : fermeture du lobby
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


def cleanup_expired_waiting_parties():
    cutoff = timezone.now() - PRESENCE_TIMEOUT

    # récupération des lobbies en attente ayant un joueur AFK
    expired_parties = (
        Party.objects
        .select_for_update()
        .filter(
            status=PartyStatus.WAITING,
            player_2__isnull=True,#django ORM __isnull permet de vérifier 
            # si un champ contient une aleur sql NULL
        )
        .filter(
            Q(player_1_last_seen_at__lte=cutoff) # __lte pour signifier "less than or equal"
            | Q(
                player_1_last_seen_at__isnull=True,
                created_at__lte=cutoff,
            )
        )
    )

    # clean les lobbies avec AFK confirmé, et les lobbies sans user_1
    for party in expired_parties:
        party.delete()
