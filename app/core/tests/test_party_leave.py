from django.core.exceptions import ValidationError, PermissionDenied
from django.test import TestCase

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
    GameSessionResult,
)
from core.services.party import (
    leave_party,
)

class LeavePartyServiceTest(TestCase):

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

        self.outsider = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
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
        )

    def test_player_1_forfeit(self):
        leave_party(self.player_1, self.party.pk)

        self.party.refresh_from_db()
        self.session.refresh_from_db()

        self.assertEqual(self.party.status, PartyStatus.CLOSED)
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

    def test_player_2_forfeit(self):
        leave_party(self.player_2, self.party.pk)

        self.session.refresh_from_db()

        self.assertEqual(self.session.winner_slot, 1)
        self.assertEqual(
            self.session.result,
            GameSessionResult.FORFEIT,
        )

    def test_outsider_cannot_leave_party(self):
        with self.assertRaisesMessage(PermissionDenied, "Vous ne participez pas à ce lobby."):
            leave_party(self.outsider, self.party.pk)

        self.party.refresh_from_db()
        self.session.refresh_from_db()

        self.assertEqual(self.party.status, PartyStatus.PLAYING)
        self.assertEqual(
            self.session.status,
            GameSessionStatus.RUNNING,
        )

    def test_leave_during_rematch(self):
        # La manche est déjà terminée.
        self.session.status = GameSessionStatus.FINISHED
        self.session.result = GameSessionResult.X_WIN
        self.session.winner_slot = 1
        self.session.save()

        self.party.status = PartyStatus.REMATCH
        self.party.save(update_fields=["status"])

        leave_party(self.player_2, self.party.pk)

        self.party.refresh_from_db()
        self.session.refresh_from_db()

        self.assertEqual(self.party.status, PartyStatus.CLOSED)

        # Le résultat historique reste inchangé.
        self.assertEqual(
            self.session.result,
            GameSessionResult.X_WIN,
        )
        self.assertEqual(self.session.winner_slot, 1)

    def test_cannot_leave_closed_party(self):
        self.party.status = PartyStatus.CLOSED
        self.party.save(update_fields=["status"])

        with self.assertRaises(ValidationError):
            leave_party(self.player_1, self.party.pk)

        self.session.refresh_from_db()
        self.assertEqual(
            self.session.status,
            GameSessionStatus.RUNNING,
        )

    def test_waiting_party_must_use_cancellation(self):
        self.party.status = PartyStatus.WAITING
        self.party.player_2 = None
        self.party.save(update_fields=["status", "player_2"])

        with self.assertRaises(ValidationError):
            leave_party(self.player_1, self.party.pk)

        self.party.refresh_from_db()
        self.assertEqual(self.party.status, PartyStatus.WAITING)