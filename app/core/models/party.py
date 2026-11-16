
from django.conf import settings
from django.db import models

# player_1 et player_2 remplacent la tablea party_member puisqu'on aura qu'un seul jeu et max 2 joueurs par lobby.
# le 1er joueur arrive par matchmaking, puis le 2e rejoint le lobby.
# player_2 est nullable vu qu'une party en attente n'a qu'un seul joueur à l'init

# last_seen_at permet de suivre la présence des joueurs (vu qu'on compte implémenter un kick AFK)
# wants rematch si on décide d'implémenter la proposition de revanche

class PartyStatus(models.TextChoices):
    WAITING = "WAITING", "Waiting"
    PLAYING = "PLAYING", "Playing"
    REMATCH = "REMATCH", "Rematch"
    CLOSED = "CLOSED", "Closed"


class Party(models.Model):
    player_1 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="parties_as_player_1",
    )

    player_2 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="parties_as_player_2",
        null=True,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=PartyStatus.choices,
        default=PartyStatus.WAITING,
    )

    player_1_last_seen_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    player_2_last_seen_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    player_1_wants_rematch = models.BooleanField(
        default=False,
    )

    player_2_wants_rematch = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    # interdiction qu'un user occupe les 2 emplacements du lobby
    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=~models.Q(
                    player_1=models.F("player_2")
                ),
                name="party_different_players",
            ),
        ]

    def __str__(self):
        return f"Party #{self.pk}"
