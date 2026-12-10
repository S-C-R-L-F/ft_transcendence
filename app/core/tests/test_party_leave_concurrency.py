from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from django.db import (
    close_old_connections,
    connections,
)
from django.test import TransactionTestCase

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)

from core.services.party import leave_party
from core.services.game_session import play_move

class LeavePartyConcurrencyTest(TransactionTestCase):

    def setUp(self):
        self.player_1 = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )

        self.player_2 = User.objects.create_user(
            username="Perceval",
            email="perceval@example.com",
            password="TestPassword123!",
        )

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
            status=PartyStatus.PLAYING,
        )

        self.session = GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
            board="XX.OO...X",
            current_turn="O",
        )

    def test_leave_and_winning_move_simultaneously(self):
        barrier = Barrier(2)

        def leave():
            close_old_connections()

            try:
                player = User.objects.get(pk=self.player_1.pk)

                # Synchronize the start of the two operations
                barrier.wait(timeout=5)

                leave_party(player, self.party.pk)
                return "left"

            finally:
                connections.close_all()

        def move():
            close_old_connections()

            try:
                player = User.objects.get(pk=self.player_2.pk)

                barrier.wait(timeout=5)

                try:
                    #Perceval tries to complete the O O O line
                    play_move(self.session.pk, player, 5)
                    return "played"

                except ValueError:
                    # The move is refused if the resignation has won
                    return "rejected"

            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as executor:
            leave_future = executor.submit(leave)
            move_future = executor.submit(move)

            leave_result = leave_future.result(timeout=15)
            move_result = move_future.result(timeout=15)

        # Reload the values actually recorded
        self.party.refresh_from_db()
        self.session.refresh_from_db()

        #The resignation must always close the lobby
        self.assertEqual(leave_result, "left")
        self.assertEqual(self.party.status, PartyStatus.CLOSED)

        # The round must be ended
        self.assertEqual(
            self.session.status,
            GameSessionStatus.FINISHED,
        )
        self.assertIsNotNone(self.session.ended_at)

        # Perceval must be declared the winner
        self.assertEqual(self.session.winner_slot, 2)

        if move_result == "played":
            # The winning move was recorded first
            self.assertEqual(
                self.session.board,
                "XX.OOO..X",
            )
            self.assertEqual(
                self.session.result,
                GameSessionResult.O_WIN,
            )

        else:
            # The resignation was recorded first
            self.assertEqual(move_result, "rejected")
            self.assertEqual(
                self.session.board,
                "XX.OO...X",
            )
            self.assertEqual(
                self.session.result,
                GameSessionResult.FORFEIT,
            )

        # No active lobby or ongoing round remains
        self.assertEqual(
            Party.objects.exclude(
                status=PartyStatus.CLOSED,
            ).count(),
            0,
        )
        self.assertEqual(
            GameSession.objects.filter(
                status=GameSessionStatus.RUNNING,
            ).count(),
            0,
        )
