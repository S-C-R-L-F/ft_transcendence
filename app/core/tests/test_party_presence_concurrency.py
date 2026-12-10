
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier

from django.core.exceptions import ValidationError
from django.db import close_old_connections, connections
from django.test import TransactionTestCase
from django.utils import timezone

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)

from core.services.party import (
    update_player_presence,
    expire_inactive_party,
)


class PartyPresenceConcurrencyTest(TransactionTestCase):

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

        now = timezone.now()

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
            status=PartyStatus.PLAYING,
            player_1_last_seen_at=now - timedelta(seconds=90),
            player_2_last_seen_at=now - timedelta(seconds=10),
        )

        self.session = GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
        )

    def test_heartbeat_and_expiration_simultaneously(self):
        barrier = Barrier(2)

        def send_heartbeat():
            #each thread uses its own Django connection
            close_old_connections()

            try:
                player = User.objects.get(pk=self.player_1.pk)

                # simultaneous start of the two operations
                barrier.wait(timeout=5)

                try:
                    update_player_presence(player, self.party.pk)
                    return "heartbeat_accepted"

                except ValidationError:
                    # expiration already closed the lobby
                    return "heartbeat_rejected"

            finally:
                connections.close_all()

        def expire_party():
            close_old_connections()

            try:
                barrier.wait(timeout=5)
                return expire_inactive_party(self.party.pk)

            finally:
                connections.close_all()

        # normally Python executes instructions one after another procedurally
        # here we need to execute them in parallel, so we use threads
        # max workers = maximum number of simultaneous threads
        #executor: object that performs the tasks
        # with guarantees threads are finished and resources released when leaving the scope
        with ThreadPoolExecutor(max_workers=2) as executor:
            heartbeat_future = executor.submit(send_heartbeat)
            expiration_future = executor.submit(expire_party)

            heartbeat_result = heartbeat_future.result(timeout=15)
            expiration_result = expiration_future.result(timeout=15)

        self.party.refresh_from_db()
        self.session.refresh_from_db()

        if heartbeat_result == "heartbeat_accepted": #we are in
            #configuration where the AFK ping response is handled before inactive lobbies
            self.assertEqual(expiration_result, "unchanged")
            self.assertEqual(
                self.party.status,
                PartyStatus.PLAYING,
            )
            self.assertEqual(
                self.session.status,
                GameSessionStatus.RUNNING,
            )
            self.assertGreater(
                self.party.player_1_last_seen_at,
                timezone.now() - timedelta(seconds=60),
            )

        else:
            # closing the lobby first was handled first
            self.assertEqual(
                heartbeat_result,
                "heartbeat_rejected",
            )
            self.assertEqual(expiration_result, "closed")

            self.assertEqual(
                self.party.status,
                PartyStatus.CLOSED,
            )
            self.assertEqual(
                self.session.status,
                GameSessionStatus.FINISHED,
            )
            self.assertEqual(
                self.session.result,
                GameSessionResult.FORFEIT,
            )
            self.assertEqual(self.session.winner_slot, 2)
            self.assertIsNotNone(self.session.ended_at)
