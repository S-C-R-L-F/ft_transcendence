from django.db import (
    IntegrityError, #allows verifying that an SQL constraint rejects an invalid insert
    transaction, #isolates an SQL error so the test transaction remains usable
)

#a transaction is a set of database operations that must be executed as one unit
#its behavior is based on:
# - commit: all operations are validated
# - rollback: if an operation fails, all transaction changes are undone.

from django.test import TestCase

from core.models import User, Party, GameSession

def create_test_players():
    player_1 = User.objects.create_user(
        username="Karadoc",
        email="karadoc@example.com",
        password="TestPassword123!",
    )

    player_2 = User.objects.create_user(
        username="Perceval",
        email="provencal@example.com",
        password="TestPassword123!",
    )

    return player_1, player_2

class GameTestBase(TestCase):
    def setUp(self):
        self.player_1, self.player_2 = create_test_players()


class PartyModelTest(GameTestBase):


    def test_create_party_with_one_player(self):
        party = Party.objects.create(
            player_1=self.player_1,
        )

        self.assertEqual(party.player_1, self.player_1)
        self.assertIsNone(party.player_2)
        self.assertEqual(party.status, "WAITING")

    def test_create_party_with_two_players(self):
        party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
        )

        self.assertEqual(party.player_1, self.player_1)
        self.assertEqual(party.player_2, self.player_2)

    def test_cannot_create_party_with_same_player(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic(): #transaction.atomic creates a savepoint that isolates the failure
                Party.objects.create(
                    player_1=self.player_1,
                    player_2=self.player_1,
                )
#because MariaDB rejects an insert, Django raises an integrity error; therefore we verify that MariaDB rejects the insert
#assertRaises verifies that MariaDB rejects the insert
#transaction.atomic allows the SQL failure to be handled cleanly

class GameSessionModelTest(GameTestBase):

    def setUp(self):
        super().setUp()

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
        )

    def test_create_game_session(self):
        session = GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
        )

        self.assertEqual(session.party, self.party)
        self.assertEqual(session.x_player_slot, 1)
        self.assertEqual(session.board, ".........")
        self.assertEqual(session.current_turn, "X")
        self.assertEqual(session.status, "RUNNING")
        self.assertIsNone(session.winner_slot)
        self.assertEqual(session.result, "")

    def test_cannot_use_invalid_x_player_slot(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                GameSession.objects.create(
                    party=self.party,
                    x_player_slot=3,
                )

    def test_cannot_use_invalid_winner_slot(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                GameSession.objects.create(
                    party=self.party,
                    x_player_slot=1,
                    winner_slot=3,
                )
