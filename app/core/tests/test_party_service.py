
from django.core.exceptions import ValidationError
from django.test import TestCase

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
)

from core.services.party import (
    create_waiting_party,
    join_waiting_party,
    join_matchmaking,
)

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier # synchroniser plusieurs threads : simuler plusieurs users

from django.db import close_old_connections, connections
from django.test import TransactionTestCase


class PartyServiceTest(TestCase):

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

    def test_create_waiting_party(self):
        party = create_waiting_party(self.player_1)

        self.assertEqual(party.player_1, self.player_1)
        self.assertIsNone(party.player_2)
        self.assertEqual(party.status, PartyStatus.WAITING)
        self.assertIsNotNone(party.player_1_last_seen_at)

    def test_cannot_create_two_active_parties(self):
        create_waiting_party(self.player_1)

        with self.assertRaises(ValidationError):
            create_waiting_party(self.player_1)

        self.assertEqual(Party.objects.count(), 1)

    def test_cannot_create_party_if_already_player_2(self):
        Party.objects.create(
            player_1=self.player_2,
            player_2=self.player_1,
            status=PartyStatus.PLAYING,
        )

        with self.assertRaises(ValidationError):
            create_waiting_party(self.player_1)

        self.assertEqual(Party.objects.count(), 1)

    def test_can_create_party_after_previous_closed(self):
        old_party = create_waiting_party(self.player_1)

        old_party.status = PartyStatus.CLOSED
        old_party.save(update_fields=["status"])

        new_party = create_waiting_party(self.player_1)

        self.assertNotEqual(old_party.pk, new_party.pk)
        self.assertEqual(new_party.status, PartyStatus.WAITING)
        self.assertEqual(Party.objects.count(), 2)

    # rejoindre un lobby dispo
    def test_join_waiting_party(self):
        waiting_party = create_waiting_party(self.player_1)

        party = join_waiting_party(self.player_2)

        self.assertEqual(party.pk, waiting_party.pk)
        self.assertEqual(party.player_2, self.player_2)
        self.assertEqual(party.status, PartyStatus.PLAYING)
        self.assertIsNotNone(party.player_2_last_seen_at)

        session = GameSession.objects.get(party=party)

        self.assertEqual(session.status, GameSessionStatus.RUNNING)
        self.assertEqual(session.board, ".........")
        self.assertIn(session.x_player_slot, (1, 2))

    # test du FIFO
    def test_join_oldest_waiting_party(self):
        player_3 = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        first_party = create_waiting_party(self.player_1)
        second_party = create_waiting_party(self.player_2)

        party = join_waiting_party(player_3)

        self.assertEqual(party.pk, first_party.pk)

        second_party.refresh_from_db()
        self.assertEqual(second_party.status, PartyStatus.WAITING)
        self.assertIsNone(second_party.player_2)

    #aucun lobby disponible
    def test_join_when_no_party_available(self):
        party = join_waiting_party(self.player_1)

        self.assertIsNone(party)
        self.assertEqual(Party.objects.count(), 0)
        self.assertEqual(GameSession.objects.count(), 0)

    #refuser un joueur déjà dans un autre lobby
    def test_cannot_join_if_already_in_active_party(self):
        create_waiting_party(self.player_1)

        with self.assertRaises(ValidationError):
            join_waiting_party(self.player_1)

        self.assertEqual(Party.objects.count(), 1)
        self.assertEqual(GameSession.objects.count(), 0)

#création de lobby
    def test_matchmaking_creates_waiting_party(self):
        party = join_matchmaking(self.player_1)

        self.assertEqual(party.player_1, self.player_1)
        self.assertIsNone(party.player_2)
        self.assertEqual(party.status, PartyStatus.WAITING)
        self.assertEqual(GameSession.objects.count(), 0)

    #création de manche
    def test_matchmaking_starts_game_with_two_players(self):
        first_party = join_matchmaking(self.player_1)

        second_party = join_matchmaking(self.player_2)

        self.assertEqual(first_party.pk, second_party.pk)
        self.assertEqual(second_party.player_2, self.player_2)
        self.assertEqual(second_party.status, PartyStatus.PLAYING)

        self.assertEqual(Party.objects.count(), 1)

        session = GameSession.objects.get(party=second_party)
        self.assertEqual(session.status, GameSessionStatus.RUNNING)
        self.assertIn(session.x_player_slot, (1, 2))

    #3e joueur créé un nouveau lobby
    def test_matchmaking_third_player_creates_new_party(self):
        player_3 = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        first_party = join_matchmaking(self.player_1)
        join_matchmaking(self.player_2)

        new_party = join_matchmaking(player_3)

        self.assertNotEqual(first_party.pk, new_party.pk)
        self.assertEqual(new_party.status, PartyStatus.WAITING)
        self.assertEqual(new_party.player_1, player_3)

        self.assertEqual(Party.objects.count(), 2)
        self.assertEqual(GameSession.objects.count(), 1)

    # un joueur ne peut pas relancer le matchamking
    def test_matchmaking_refuses_already_active_player(self):
        first_party = join_matchmaking(self.player_1)

        with self.assertRaises(ValidationError):
            join_matchmaking(self.player_1)

        self.assertEqual(Party.objects.count(), 1)
        self.assertEqual(
            Party.objects.first().pk,
            first_party.pk,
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
            # chaque thread utilise sa propre connexion Django
            close_old_connections()

            try:
                player = User.objects.get(pk=player_id)
                # les deux recherches partent ensemble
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

        # les deux joueurs doivent rejoindre le même lobby
        self.assertEqual(party_id_1, party_id_2)
        self.assertEqual(Party.objects.count(), 1)

        party = Party.objects.get(pk=party_id_1)

        self.assertEqual(party.status, PartyStatus.PLAYING)
        self.assertEqual(
            {party.player_1_id, party.player_2_id},
            {self.player_1.pk, self.player_2.pk},
        )

        # enfin, une seule manche doit avoir été créée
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
