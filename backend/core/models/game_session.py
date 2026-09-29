from django.conf import settings
from django.db import models


class GameSessionStatus(models.TextChoices):
    WAITING = "WAITING", "Waiting"
    RUNNING = "RUNNING", "Running"
    FINISHED = "FINISHED", "Finished"
    CANCELLED = "CANCELLED", "Cancelled"


class GameSession(models.Model):
    game = models.ForeignKey(
        "core.Game",
        on_delete=models.PROTECT,
        related_name="sessions",
    )

    status = models.CharField(
        max_length=20,
        choices=GameSessionStatus.choices,
        default=GameSessionStatus.WAITING,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    started_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    ended_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    def __str__(self):
        return f"Game session #{self.pk}"


class GameSessionParticipant(models.Model):
    session = models.ForeignKey(
        GameSession,
        on_delete=models.CASCADE,
        related_name="participants",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="game_participations",
    )

    score = models.IntegerField(
        null=True,
        blank=True,
    )

    result = models.CharField(
        max_length=20,
        blank=True,
    )

    joined_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["session", "user"],
                name="unique_session_participant",
            ),
        ]

    def __str__(self):
        return f"{self.user} - Session #{self.session_id}"