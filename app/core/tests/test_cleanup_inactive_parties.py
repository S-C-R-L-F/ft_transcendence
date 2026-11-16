# 4 lobbies
# waiting, playing, waiting, closed


from datetime import timedelta
from io import StringIO

from django.core.management import call_command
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


class CleanupInactivePartiesCommandTest(TestCase):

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

        self.player_3 = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        self.player_4 = User.objects.create_user(
            username="Roi Burgonde",
            email="kouillere@example.com",
            password="TestPassword123!",
        )

        now = timezone.now()
        self.old_time = now - timedelta(seconds=90)
        self.recent_time = now - timedelta(seconds=10)

    def test_cleanup_inactive_parties(self):
        waiting_expired = Party.objects.create(
            player_1=self.player_1,
            status=PartyStatus.WAITING,
            player_1_last_seen_at=self.old_time,
        )

        playing_expired = Party.objects.create(
            player_1=self.player_3,
            player_2=self.player_2,
            status=PartyStatus.PLAYING,
            player_1_last_seen_at=self.old_time,
            player_2_last_seen_at=self.recent_time,
        )

        session = GameSession.objects.create(
            party=playing_expired,
            x_player_slot=1,
        )

        waiting_active = Party.objects.create(
            player_1=self.player_4,
            status=PartyStatus.WAITING,
            player_1_last_seen_at=self.recent_time,
        )

        closed_party = Party.objects.create(
            player_1=self.player_1,
            status=PartyStatus.CLOSED,
        )

        output = StringIO()

        call_command(
            "cleanup_inactive_parties",
            stdout=output,
        )

        # lobby waiting expired doit bien avoir été supprimé
        self.assertFalse(
            Party.objects.filter(
                pk=waiting_expired.pk
            ).exists()
        )

        # check que la partie expirée a bien été fermée
        playing_expired.refresh_from_db()
        session.refresh_from_db()
        self.assertEqual(
            playing_expired.status,
            PartyStatus.CLOSED,
        )
        self.assertEqual(
            session.status,
            GameSessionStatus.FINISHED,
        )
        self.assertEqual(
            session.result,
            GameSessionResult.FORFEIT,
        )
        self.assertEqual(session.winner_slot, 2)

        # lobby encore actif pas supprimé
        waiting_active.refresh_from_db()
        self.assertEqual(
            waiting_active.status,
            PartyStatus.WAITING,
        )

        # pas de changement pour lobby déjà fermé
        closed_party.refresh_from_db()
        self.assertEqual(
            closed_party.status,
            PartyStatus.CLOSED,
        )

        # si tout se passe comme prévu on a 1 cas de chaque, o fait juste la verif textuelle
        self.assertIn("1 supprimé(s)", output.getvalue())
        self.assertIn("1 fermé(s)", output.getvalue())
        self.assertIn("1 inchangé(s)", output.getvalue())
