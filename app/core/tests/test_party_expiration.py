
from datetime import timedelta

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
from core.services.party import expire_inactive_party


class PartyExpirationServiceTest(TestCase):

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

        # heure de référence commune à tous les tests
        self.now = timezone.now()
        self.old_time = self.now - timedelta(seconds=90)
        self.recent_time = self.now - timedelta(seconds=10)

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
            status=PartyStatus.PLAYING,
            player_1_last_seen_at=self.recent_time,
            player_2_last_seen_at=self.recent_time,
        )

        self.session = GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
        )

    def test_active_party_does_not_expire(self):
        result = expire_inactive_party(
            self.party.pk,
            now=self.now,
        )

        self.party.refresh_from_db()
        self.session.refresh_from_db()

        self.assertEqual(result, "unchanged")
        self.assertEqual(self.party.status, PartyStatus.PLAYING)
        self.assertEqual(
            self.session.status,
            GameSessionStatus.RUNNING,
        )

    def test_player_1_timeout(self):
        self.party.player_1_last_seen_at = self.old_time
        self.party.save(update_fields=["player_1_last_seen_at"])

        result = expire_inactive_party(
            self.party.pk,
            now=self.now,
        )

        self.party.refresh_from_db()
        self.session.refresh_from_db()

        self.assertEqual(result, "closed")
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

    def test_player_2_timeout(self):
        self.party.player_2_last_seen_at = self.old_time
        self.party.save(update_fields=["player_2_last_seen_at"])

        expire_inactive_party(self.party.pk, now=self.now)

        self.session.refresh_from_db()
        self.assertEqual(self.session.winner_slot, 1)
        self.assertEqual(
            self.session.result,
            GameSessionResult.FORFEIT,
        )

    def test_both_players_timeout(self):
        self.party.player_1_last_seen_at = self.old_time
        self.party.player_2_last_seen_at = self.old_time
        self.party.save(update_fields=[
            "player_1_last_seen_at",
            "player_2_last_seen_at",
        ])

        expire_inactive_party(self.party.pk, now=self.now)

        self.party.refresh_from_db()
        self.session.refresh_from_db()

        self.assertEqual(self.party.status, PartyStatus.CLOSED)
        self.assertEqual(
            self.session.status,
            GameSessionStatus.FINISHED,
        )
        self.assertEqual(self.session.winner_slot, None)
        self.assertEqual(
            self.session.result,
            GameSessionResult.FORFEIT,
        )

    def test_waiting_party_timeout(self):
        # on supprime la fixture de manche et repasse en WAITING
        self.session.delete()
        self.party.player_2 = None
        self.party.status = PartyStatus.WAITING
        self.party.player_1_last_seen_at = self.old_time
        self.party.save(update_fields=[
            "player_2",
            "status",
            "player_1_last_seen_at",
        ])

        result = expire_inactive_party(
            self.party.pk,
            now=self.now,
        )

        self.assertEqual(result, "deleted")
        self.assertFalse(
            Party.objects.filter(pk=self.party.pk).exists()
        )

    def test_rematch_timeout_preserves_result(self):
        self.session.status = GameSessionStatus.FINISHED
        self.session.result = GameSessionResult.X_WIN
        self.session.winner_slot = 1
        self.session.save()

        self.party.status = PartyStatus.REMATCH
        self.party.player_2_last_seen_at = self.old_time
        self.party.save(update_fields=[
            "status",
            "player_2_last_seen_at",
        ])

        result = expire_inactive_party(
            self.party.pk,
            now=self.now,
        )

        self.party.refresh_from_db()
        self.session.refresh_from_db()

        self.assertEqual(result, "closed")
        self.assertEqual(self.party.status, PartyStatus.CLOSED)
        self.assertEqual(
            self.session.result,
            GameSessionResult.X_WIN,
        )
        self.assertEqual(self.session.winner_slot, 1)

    def test_closed_party_is_ignored(self):
        self.party.status = PartyStatus.CLOSED
        self.party.save(update_fields=["status"])

        result = expire_inactive_party(
            self.party.pk,
            now=self.now,
        )

        self.assertEqual(result, "unchanged")
