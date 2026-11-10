
from django.db import models

#chaque game_session représente une manche
# la session conserve le déroulement du jeu

class GameSessionStatus(models.TextChoices):
    RUNNING = "RUNNING", "Running"
    FINISHED = "FINISHED", "Finished"


class GameSessionResult(models.TextChoices):
    X_WIN = "X_WIN", "X wins"
    O_WIN = "O_WIN", "O wins"
    DRAW = "DRAW", "Draw"
    FORFEIT = "FORFEIT", "Forfeit"

class GameSymbol(models.TextChoices):
    X = "X", "X"
    O = "O", "O"

class GameSession(models.Model):
    party = models.ForeignKey(
        "core.Party",
        on_delete=models.CASCADE,
        related_name="sessions",
    )

    # 1 : player_1 joue X ; 2 : player_2 joue X
    x_player_slot = models.PositiveSmallIntegerField()

    # Plateau : X, O ou . pour une case vide
    board = models.CharField(
        max_length=9,
        default=".........",
    )

    current_turn = models.CharField(
        max_length=1,
        choices=GameSymbol.choices,
        default=GameSymbol.X,
    )

    status = models.CharField(
        max_length=20,
        choices=GameSessionStatus.choices,
        default=GameSessionStatus.RUNNING,
    )

    # 1 ou 2 pour le gagnant, NULL pour une égalité
    winner_slot = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )

    result = models.CharField(
        max_length=20,
        choices=GameSessionResult.choices,
        blank=True,
        default="",
    )

    started_at = models.DateTimeField(
        auto_now_add=True,
    )

    ended_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(x_player_slot__in=[1, 2]),
                name="session_valid_x_slot",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(winner_slot__in=[1, 2])
                    | models.Q(winner_slot__isnull=True)
                ),
                name="session_valid_winner_slot",
            ),
        ]

    def __str__(self):
        return f"Game session #{self.pk}"
