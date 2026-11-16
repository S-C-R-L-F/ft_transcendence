from django.db import (
    IntegrityError, #permet de vérifier qu'une contrainte sql refuse une insertion invalide
    transaction, # permet d'isoler une erreur sql pour que la transaction du test reste utilisale
)

# une transaction est un ensemble d'opérations sur la bdd qui doivent être exécutées comme un tout
# son fonctionnement est par principe :
# - commit : toutes les opérations sont validées
# - rollback : si une opération échoue, toutes les modifications de la transaction sont annulées.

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
            with transaction.atomic(): #transaction.atomic créé un point de sauvegarde qui permet d'isoler l'échec
                Party.objects.create(
                    player_1=self.player_1,
                    player_2=self.player_1,
                )
# vu que mariadb rejette une insertion, django throw une interity error, donc il faut vérifier que mariadb refuse l'insertion
# assert raise vérifie que mariadb refuse l'insertion
# transaction.atomic permet de gérer proprement l'échec sql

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
