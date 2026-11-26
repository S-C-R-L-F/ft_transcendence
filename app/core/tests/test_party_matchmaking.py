from datetime import timedelta

from django.core.exceptions import (
    ValidationError,
    PermissionDenied,
)
from django.test import TestCase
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
    create_waiting_party,
    join_matchmaking,
    join_waiting_party,
    cancel_matchmaking,
)

class MatchmakingServiceTest(TestCase):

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

    def test_matchmaking_returns_existing_active_party(self):
        first_party = join_matchmaking(self.player_1)
        second_party = join_matchmaking(self.player_1)

        self.assertEqual(first_party.pk, second_party.pk)
        self.assertEqual(second_party.status, PartyStatus.WAITING)
        self.assertEqual(Party.objects.count(), 1)

    #annulation d'un lobby en attente
    def test_cancel_waiting_matchmaking(self):
        party = join_matchmaking(self.player_1)
        party_id = party.pk

        cancel_matchmaking(self.player_1, party_id)

        self.assertFalse(
            Party.objects.filter(pk=party_id).exists()
        )
        self.assertEqual(GameSession.objects.count(), 0)

    #un user ne petu pas annuler la recherche d'un autre
    def test_cannot_cancel_other_player_matchmaking(self):
        party = join_matchmaking(self.player_1)

        with self.assertRaisesMessage(
            PermissionDenied,
            "Vous ne pouvez pas annuler ce matchmaking.",
        ):
            cancel_matchmaking(self.player_2, party.pk)

        party.refresh_from_db()

        self.assertEqual(party.status, PartyStatus.WAITING)
        self.assertEqual(party.player_1, self.player_1)

    #impossible d'annuler si une manche a déjà commencé
    def test_cannot_cancel_started_matchmaking(self):
        party = join_matchmaking(self.player_1)
        join_matchmaking(self.player_2)

        with self.assertRaises(ValidationError):
            cancel_matchmaking(self.player_1, party.pk)

        party.refresh_from_db()

        self.assertEqual(party.status, PartyStatus.PLAYING)
        self.assertEqual(party.player_2, self.player_2)
        self.assertEqual(
            GameSession.objects.filter(party=party).count(),
            1,
        )

    def test_matchmaking_removes_expired_waiting_party(self):
        old_party = create_waiting_party(self.player_1)

        # Karadoc AFK 90s
        old_time = timezone.now() - timedelta(seconds=90)

        Party.objects.filter(pk=old_party.pk).update(
            player_1_last_seen_at=old_time
        )

        # Perceval lance une recherche
        new_party = join_matchmaking(self.player_2)

        # ancien lobby supprimé
        self.assertFalse(
            Party.objects.filter(pk=old_party.pk).exists()
        )

        # Perceval se retrouve dans un nouveau lobby, en attente
        self.assertEqual(new_party.player_1, self.player_2)
        self.assertIsNone(new_party.player_2)
        self.assertEqual(new_party.status, PartyStatus.WAITING)

        self.assertEqual(Party.objects.count(), 1)
        self.assertEqual(GameSession.objects.count(), 0)


    def test_matchmaking_keeps_active_waiting_party(self):
        waiting_party = create_waiting_party(self.player_1)

        # Karadoc toujours présent
        joined_party = join_matchmaking(self.player_2)

        self.assertEqual(joined_party.pk, waiting_party.pk)
        self.assertEqual(joined_party.status, PartyStatus.PLAYING)
        self.assertEqual(Party.objects.count(), 1)
        self.assertEqual(GameSession.objects.count(), 1)


    def test_matchmaking_fifo_skips_expired_party(self):
        player_3 = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        first_party = create_waiting_party(self.player_1)
        second_party = create_waiting_party(self.player_2)

        # le premier lobby est expiré
        old_time = timezone.now() - timedelta(seconds=90)

        Party.objects.filter(pk=first_party.pk).update(
            player_1_last_seen_at=old_time
        )

        # Arthur doit rejoindre le deuxième lobby
        joined_party = join_matchmaking(player_3)

        self.assertEqual(joined_party.pk, second_party.pk)
        self.assertEqual(joined_party.player_2, player_3)
        self.assertEqual(joined_party.status, PartyStatus.PLAYING)

        self.assertFalse(
            Party.objects.filter(pk=first_party.pk).exists()
        )

        self.assertEqual(Party.objects.count(), 1)
        self.assertEqual(GameSession.objects.count(), 1)

    def test_reconnect_during_playing_preserves_session(self):
        party = join_matchmaking(self.player_1)
        join_matchmaking(self.player_2)

        party.refresh_from_db()
        session = GameSession.objects.get(party=party)

        # manche déjà commencée
        GameSession.objects.filter(pk=session.pk).update(
            board="X...O....",
            current_turn="X",
        )

        reconnected_party = join_matchmaking(self.player_1)
        session.refresh_from_db()

        self.assertEqual(reconnected_party.pk, party.pk)
        self.assertEqual(reconnected_party.status, PartyStatus.PLAYING)
        self.assertEqual(session.board, "X...O....")
        self.assertEqual(session.current_turn, "X")
        self.assertEqual(GameSession.objects.filter(party=party).count(), 1)
        self.assertEqual(Party.objects.count(), 1)

    def test_player_2_reconnects_to_existing_party(self):
        party = join_matchmaking(self.player_1)
        join_matchmaking(self.player_2)

        reconnected_party = join_matchmaking(self.player_2)

        self.assertEqual(reconnected_party.pk, party.pk)
        self.assertEqual(reconnected_party.player_2_id, self.player_2.pk)
        self.assertEqual(reconnected_party.status, PartyStatus.PLAYING)
        self.assertEqual(Party.objects.count(), 1)
        self.assertEqual(GameSession.objects.filter(party=party).count(), 1)

    def test_reconnect_during_rematch_preserves_state(self):
        party = join_matchmaking(self.player_1)
        join_matchmaking(self.player_2)

        session = GameSession.objects.get(party=party)

        GameSession.objects.filter(pk=session.pk).update(
            status=GameSessionStatus.FINISHED,
            result=GameSessionResult.X_WIN,
            winner_slot=session.x_player_slot,
        )

        Party.objects.filter(pk=party.pk).update(
            status=PartyStatus.REMATCH,
            player_1_wants_rematch=True,
            player_2_wants_rematch=False,
        )

        reconnected_party = join_matchmaking(self.player_1)

        self.assertEqual(reconnected_party.pk, party.pk)
        self.assertEqual(reconnected_party.status, PartyStatus.REMATCH)
        self.assertTrue(reconnected_party.player_1_wants_rematch)
        self.assertFalse(reconnected_party.player_2_wants_rematch)
        self.assertEqual(GameSession.objects.filter(party=party).count(), 1)

    def test_closed_party_allows_new_matchmaking(self):
        old_party = join_matchmaking(self.player_1)

        Party.objects.filter(pk=old_party.pk).update(
            status=PartyStatus.CLOSED,
        )

        new_party = join_matchmaking(self.player_1)

        self.assertNotEqual(new_party.pk, old_party.pk)
        self.assertEqual(new_party.status, PartyStatus.WAITING)
        self.assertEqual(Party.objects.count(), 2)


    def test_expired_playing_party_is_closed_before_new_matchmaking(self):

        party = join_matchmaking(self.player_1)
        join_matchmaking(self.player_2)

        expired_at = timezone.now() - timedelta(minutes=2)

        # les deux joueurs ont perdu leur connexion
        Party.objects.filter(pk=party.pk).update(
            player_1_last_seen_at=expired_at,
            player_2_last_seen_at=expired_at,
        )

        new_party = join_matchmaking(self.player_1)

        party.refresh_from_db()
        old_session = GameSession.objects.get(party=party)

        self.assertEqual(party.status, PartyStatus.CLOSED)
        self.assertEqual(old_session.status, GameSessionStatus.FINISHED)
        self.assertEqual(old_session.result, GameSessionResult.FORFEIT)
        self.assertIsNone(old_session.winner_slot)

        self.assertNotEqual(new_party.pk, party.pk)
        self.assertEqual(new_party.status, PartyStatus.WAITING)