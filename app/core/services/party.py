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
    # verrou commun à toutes les recherches de parties
    lock_name = "ft_transcendence_matchmaking"

    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT GET_LOCK(%s, %s)",
            [lock_name, 5],
        )
        lock_acquired = cursor.fetchone()[0]

    if lock_acquired != 1:
        raise TimeoutError(
            "Le matchmaking est occupé. Réessayez."
        )

    try:
        # toutes les opérations doivent réussir ensemble
        with transaction.atomic():
            # Rejoindre le plus ancien lobby disponible
            party = join_waiting_party(user)

            # sinon créer un nouveau lobby
            if party is None:
                party = create_waiting_party(user)

            return party

    finally:
        # release le verrou
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT RELEASE_LOCK(%s)",
                [lock_name],
            )

