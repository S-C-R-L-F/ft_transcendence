from threading import Barrier
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

from django.core.exceptions import ValidationError
from django.db import (
    close_old_connections,
    connections,
)
from django.test import TransactionTestCase
from django.utils import timezone


from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
)
from core.services.party import (
    join_matchmaking,
    create_waiting_party,
    cancel_matchmaking,
    expire_inactive_party,
)

class MatchmakingConcurrencyTest(TransactionTestCase):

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

    def test_two_players_join_simultaneously(self):
        barrier = Barrier(2)

        def search_match(player_id):
            #each thread uses its own Django connection
            close_old_connections()

            try:
                player = User.objects.get(pk=player_id)
                #both searches start together
                barrier.wait(timeout=5)

                party = join_matchmaking(player)
                return party.pk
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as executor:
            future_1 = executor.submit(
                search_match,
                self.player_1.pk,
            )
            future_2 = executor.submit(
                search_match,
                self.player_2.pk,
            )

            party_id_1 = future_1.result(timeout=15)
            party_id_2 = future_2.result(timeout=15)

        # both players must join the same lobby
        self.assertEqual(party_id_1, party_id_2)
        self.assertEqual(Party.objects.count(), 1)

        party = Party.objects.get(pk=party_id_1)

        self.assertEqual(party.status, PartyStatus.PLAYING)
        self.assertEqual(
            {party.player_1_id, party.player_2_id},
            {self.player_1.pk, self.player_2.pk},
        )

        # finally, only one round should have been created
        self.assertEqual(GameSession.objects.count(), 1)

    def test_matchmaking_respects_fifo(self):
        player_3 = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        first_party = create_waiting_party(self.player_1)
        second_party = create_waiting_party(self.player_2)

        matched_party = join_matchmaking(player_3)

        self.assertEqual(matched_party.pk, first_party.pk)

        second_party.refresh_from_db()
        self.assertEqual(second_party.status, PartyStatus.WAITING)

    def test_cancel_and_join_simultaneously(self):
        party = join_matchmaking(self.player_1)
        party_id = party.pk

        barrier = Barrier(2)

        def cancel():
            close_old_connections()
            try:
                barrier.wait(timeout=5)

                try:
                    cancel_matchmaking(self.player_1, party_id)
                    return "cancelled"
                except ValidationError:
                    return "already_started"
            finally:
                connections.close_all()

        def join():
            close_old_connections()
            try:
                barrier.wait(timeout=5)

                matched_party = join_matchmaking(self.player_2)
                return matched_party.pk
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as executor:
            cancel_future = executor.submit(cancel)
            join_future = executor.submit(join)

            cancel_result = cancel_future.result(timeout=15)
            joined_party_id = join_future.result(timeout=15)

        if cancel_result == "cancelled":
            self.assertFalse(
                Party.objects.filter(pk=party_id).exists()
            )
            self.assertNotEqual(joined_party_id, party_id)

            new_party = Party.objects.get(pk=joined_party_id)
            self.assertEqual(new_party.status, PartyStatus.WAITING)
            self.assertEqual(new_party.player_1, self.player_2)

            self.assertEqual(GameSession.objects.count(), 0)

        else:
            self.assertEqual(cancel_result, "already_started")
            self.assertEqual(joined_party_id, party_id)

            party.refresh_from_db()

            self.assertEqual(party.status, PartyStatus.PLAYING)
            self.assertEqual(party.player_2, self.player_2)

            self.assertEqual(
                GameSession.objects.filter(party=party).count(),
                1,
            )

    def test_matchmaking_and_expiration_simultaneously(self):
        # lobby created while waiting by Karadoc
        party = Party.objects.create(
            player_1=self.player_1,
            status=PartyStatus.WAITING,
            player_1_last_seen_at=(
                timezone.now() - timedelta(seconds=90)
            ),
        )

        old_party_id = party.pk
        barrier = Barrier(2)

        #Perceval searches for an opponent
        def join():
            close_old_connections()

            try:
                player = User.objects.get(pk=self.player_2.pk)

                # tempo until cleanup is ready
                barrier.wait(timeout=5)

                new_party = join_matchmaking(player)
                return new_party.pk

            finally:
                connections.close_all()

        #2nd thread -> the cleanup server removes the old lobby
        def expire():
            close_old_connections()

            try:
                # wait until matchmaking is ready
                barrier.wait(timeout=5)

                return expire_inactive_party(old_party_id)

            finally:
                connections.close_all()

        # the two operations run in separate threads
        with ThreadPoolExecutor(max_workers=2) as executor:
            join_future = executor.submit(join)
            expire_future = executor.submit(expire)

            new_party_id = join_future.result(timeout=15)
            expiration_result = expire_future.result(timeout=15)

        # the expired lobby must no longer be present
        self.assertFalse(
            Party.objects.filter(pk=old_party_id).exists()
        )

        #Perceval is not in the old lobby
        self.assertNotEqual(new_party_id, old_party_id)

        # but must have created its own search
        new_party = Party.objects.get(pk=new_party_id)

        self.assertEqual(new_party.player_1, self.player_2)
        self.assertIsNone(new_party.player_2)
        self.assertEqual(new_party.status, PartyStatus.WAITING)

        # at this point, we have only one match
        self.assertEqual(Party.objects.count(), 1)

        # and no round started
        self.assertEqual(GameSession.objects.count(), 0)

        # depends on the thread order:
        # - "deleted": cleanup removed the lobby
        # - "unchanged": matchmaking had already removed it
        self.assertIn(
            expiration_result,
            ("deleted", "unchanged"),
        )
