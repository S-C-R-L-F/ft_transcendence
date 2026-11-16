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

                # On synchronise le départ des deux opérations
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
                    # Perceval tente de terminer la ligne O O O
                    play_move(self.session.pk, player, 5)
                    return "played"

                except ValueError:
                    # Le coup est refusé si l'abandon a gagné
                    return "rejected"

            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as executor:
            leave_future = executor.submit(leave)
            move_future = executor.submit(move)

            leave_result = leave_future.result(timeout=15)
            move_result = move_future.result(timeout=15)

        # On recharge les valeurs réellement enregistrées
        self.party.refresh_from_db()
        self.session.refresh_from_db()

        # L'abandon doit toujours fermer le lobby
        self.assertEqual(leave_result, "left")
        self.assertEqual(self.party.status, PartyStatus.CLOSED)

        # La manche doit être terminée
        self.assertEqual(
            self.session.status,
            GameSessionStatus.FINISHED,
        )
        self.assertIsNotNone(self.session.ended_at)

        # Perceval doit être déclaré gagnant
        self.assertEqual(self.session.winner_slot, 2)

        if move_result == "played":
            # Le coup gagnant a été enregistré en premier
            self.assertEqual(
                self.session.board,
                "XX.OOO..X",
            )
            self.assertEqual(
                self.session.result,
                GameSessionResult.O_WIN,
            )

        else:
            # L'abandon a été enregistré en premier
            self.assertEqual(move_result, "rejected")
            self.assertEqual(
                self.session.board,
                "XX.OO...X",
            )
            self.assertEqual(
                self.session.result,
                GameSessionResult.FORFEIT,
            )

        # Aucun lobby actif ni manche en cours ne subsiste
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
