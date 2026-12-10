
from django.conf import settings
from django.db import models

# player_1 and player_2 replace the party_member table, since there is only one game and at most two players per lobby.
# The first player is matched, then the second joins the lobby.
# player_2 is nullable because a party waiting for an opponent starts with only one player

# last_seen_at tracks player presence (for a planned AFK kick feature)
# wants_rematch is for a planned rematch offer feature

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

    # Prevent a user from occupying both slots in the lobby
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
