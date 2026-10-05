from django.conf import settings
from django.db import models


class PartyStatus(models.TextChoices):
    WAITING = "WAITING", "Waiting"
    MATCHMAKING = "MATCHMAKING", "Matchmaking"
    PLAYING = "PLAYING", "Playing"
    CLOSED = "CLOSED", "Closed"


class Party(models.Model):
    leader = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="led_parties",
    )

    game = models.ForeignKey(
        "core.Game",
        on_delete=models.CASCADE,
        related_name="parties",
    )

    status = models.CharField(
        max_length=20,
        choices=PartyStatus.choices,
        default=PartyStatus.WAITING,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def __str__(self):
        return f"Party #{self.pk}"


class PartyMember(models.Model):
    party = models.ForeignKey(
        Party,
        on_delete=models.CASCADE,
        related_name="members",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="party_memberships",
    )

    joined_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["party", "user"],
                name="unique_party_member",
            ),
        ]

    def __str__(self):
        return f"{self.user} - Party #{self.party_id}"