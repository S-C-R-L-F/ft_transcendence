from django.conf import settings
from django.db import models


class MatchmakingStatus(models.TextChoices):
    WAITING = "WAITING", "Waiting"
    MATCHED = "MATCHED", "Matched"
    CANCELLED = "CANCELLED", "Cancelled"


class MatchmakingQueue(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="matchmaking_entries",
    )

    game = models.ForeignKey(
        "core.Game",
        on_delete=models.CASCADE,
        related_name="matchmaking_entries",
    )

    party = models.ForeignKey(
        "core.Party",
        on_delete=models.CASCADE,
        related_name="matchmaking_entries",
        null=True,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=MatchmakingStatus.choices,
        default=MatchmakingStatus.WAITING,
    )

    joined_at = models.DateTimeField(
        auto_now_add=True,
    )

    def __str__(self):
        return f"Matchmaking #{self.pk}"