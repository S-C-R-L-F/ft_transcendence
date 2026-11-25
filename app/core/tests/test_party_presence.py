
from datetime import timedelta

from django.core.exceptions import ValidationError, PermissionDenied
from django.test import TestCase
from django.utils import timezone

from core.models import User, Party, PartyStatus
from core.services.party import update_player_presence


class PartyPresenceServiceTest(TestCase):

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

        self.old_time = timezone.now() - timedelta(minutes=2)

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
            status=PartyStatus.PLAYING,
            player_1_last_seen_at=self.old_time,
            player_2_last_seen_at=self.old_time,
        )

    def test_player_1_updates_presence(self):
        update_player_presence(self.player_1, self.party.pk)

        self.party.refresh_from_db()

        self.assertGreater(
            self.party.player_1_last_seen_at,
            self.old_time,
        )
        self.assertEqual(
            self.party.player_2_last_seen_at,
            self.old_time,
        )

    def test_player_2_updates_presence(self):
        update_player_presence(self.player_2, self.party.pk)

        self.party.refresh_from_db()

        self.assertGreater(
            self.party.player_2_last_seen_at,
            self.old_time,
        )
        self.assertEqual(
            self.party.player_1_last_seen_at,
            self.old_time,
        )

    def test_outsider_cannot_update_presence(self):
        with self.assertRaisesMessage(PermissionDenied, "Vous n'êtes pas dans ce lobby."):
            update_player_presence(self.outsider, self.party.pk)

        self.party.refresh_from_db()

        self.assertEqual(
            self.party.player_1_last_seen_at,
            self.old_time,
        )
        self.assertEqual(
            self.party.player_2_last_seen_at,
            self.old_time,
        )

    def test_cannot_update_closed_party(self):
        self.party.status = PartyStatus.CLOSED
        self.party.save(update_fields=["status"])

        with self.assertRaises(ValidationError):
            update_player_presence(
                self.player_1,
                self.party.pk,
            )

    def test_waiting_player_can_update_presence(self):
        self.party.status = PartyStatus.WAITING
        self.party.player_2 = None
        self.party.save(
            update_fields=["status", "player_2"]
        )

        update_player_presence(self.player_1, self.party.pk)

        self.party.refresh_from_db()

        self.assertGreater(
            self.party.player_1_last_seen_at,
            self.old_time,
        )
        self.assertEqual(
            self.party.status,
            PartyStatus.WAITING,
        )
