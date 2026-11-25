
from django.core.exceptions import PermissionDenied, ValidationError
from django.test import TestCase

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
)
from core.services.party import request_rematch


class PartyRematchServiceTest(TestCase):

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
            status=PartyStatus.REMATCH,
        )

        self.previous_session = GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
            status=GameSessionStatus.FINISHED,
        )

    def test_first_player_requests_rematch(self):
        party = request_rematch(
            self.player_1,
            self.party.pk,
        )

        self.assertEqual(party.status, PartyStatus.REMATCH)
        self.assertTrue(party.player_1_wants_rematch)
        self.assertFalse(party.player_2_wants_rematch)

        self.assertEqual(
            GameSession.objects.filter(party=self.party).count(),
            1,
        )

    def test_both_players_accept_rematch(self):
        request_rematch(self.player_1, self.party.pk)
        party = request_rematch(self.player_2, self.party.pk)

        self.assertEqual(party.status, PartyStatus.PLAYING)
        self.assertFalse(party.player_1_wants_rematch)
        self.assertFalse(party.player_2_wants_rematch)

        sessions = GameSession.objects.filter(
            party=self.party
        ).order_by("id")

        self.assertEqual(sessions.count(), 2)

        new_session = sessions.last()
        self.assertEqual(new_session.status, GameSessionStatus.RUNNING)
        self.assertEqual(new_session.board, ".........")
        self.assertEqual(new_session.x_player_slot, 2)

    def test_same_player_requests_twice(self):
        request_rematch(self.player_1, self.party.pk)
        party = request_rematch(self.player_1, self.party.pk)

        self.assertEqual(party.status, PartyStatus.REMATCH)
        self.assertTrue(party.player_1_wants_rematch)

        self.assertEqual(
            GameSession.objects.filter(party=self.party).count(),
            1,
        )

    def test_outsider_cannot_request_rematch(self):
        with self.assertRaises(PermissionDenied):
            request_rematch(self.outsider, self.party.pk)

    def test_cannot_rematch_when_not_in_rematch_status(self):
        for party_status in (
            PartyStatus.WAITING,
            PartyStatus.PLAYING,
            PartyStatus.CLOSED,
        ):
            with self.subTest(status=party_status):
                self.party.status = party_status
                self.party.save(update_fields=["status"])

                with self.assertRaises(ValidationError):
                    request_rematch(self.player_1, self.party.pk)
