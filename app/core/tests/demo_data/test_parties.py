from datetime import timedelta
from random import Random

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
from core.services.demo_data.constants import (
    DEMO_HISTORY_DAYS,
    DEMO_PARTY_COUNT,
    DEMO_RANDOM_SEED,
)
from core.services.demo_data.users import create_demo_users
from core.services.demo_data.parties import create_demo_parties


class DemoPartyTests(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.now = timezone.now()
        cls.rng = Random(DEMO_RANDOM_SEED)
        cls.users = create_demo_users(cls.now)

        cls.other_user = User.objects.create_user(
            username="OtherUser",
            email="other@example.com",
            password="OtherPassword123!",
        )

        cls.session_count = create_demo_parties(
            cls.users,
            cls.now,
            cls.rng,
        )

    def test_party_and_session_counts(self):
        self.assertEqual(
            Party.objects.count(),
            DEMO_PARTY_COUNT,
        )

        self.assertEqual(
            GameSession.objects.count(),
            self.session_count,
        )

        for party in Party.objects.prefetch_related("sessions"):
            self.assertGreater(
                party.sessions.count(),
                0,
            )

    def test_parties_only_involve_distinct_demo_users(self):
        user_ids = {user.pk for user in self.users}

        for party in Party.objects.all():
            self.assertIn(party.player_1_id, user_ids)
            self.assertIn(party.player_2_id, user_ids)

            self.assertNotEqual(
                party.player_1_id,
                party.player_2_id,
            )

    def test_parties_and_sessions_are_closed(self):
        self.assertFalse(
            Party.objects.exclude(
                status=PartyStatus.CLOSED,
            ).exists()
        )

        self.assertFalse(
            GameSession.objects.exclude(
                status=GameSessionStatus.FINISHED,
            ).exists()
        )

    def test_party_dates_are_valid(self):
        oldest_date = self.now - timedelta(
            days=DEMO_HISTORY_DAYS,
        )

        parties = Party.objects.select_related(
            "player_1",
            "player_2",
        )

        for party in parties:
            self.assertGreaterEqual(
                party.created_at,
                oldest_date,
            )

            self.assertGreaterEqual(
                party.created_at,
                party.player_1.created_at,
            )

            self.assertGreaterEqual(
                party.created_at,
                party.player_2.created_at,
            )

            self.assertGreaterEqual(
                party.updated_at,
                party.created_at,
            )

            self.assertLessEqual(
                party.updated_at,
                self.now,
            )

    def test_session_dates_are_valid(self):
        parties = Party.objects.prefetch_related("sessions")

        for party in parties:
            sessions = sorted(
                party.sessions.all(),
                key=lambda session: session.started_at,
            )

            previous_end = party.created_at

            for session in sessions:
                self.assertIsNotNone(session.ended_at)

                self.assertGreaterEqual(
                    session.started_at,
                    previous_end,
                )

                self.assertGreater(
                    session.ended_at,
                    session.started_at,
                )

                self.assertLessEqual(
                    session.ended_at,
                    party.updated_at,
                )

                previous_end = session.ended_at

            self.assertEqual(
                party.updated_at,
                previous_end,
            )

    def test_x_player_slot_alternates_on_rematch(self):
        parties = Party.objects.prefetch_related("sessions")
        rematch_count = 0

        for party in parties:
            sessions = sorted(
                party.sessions.all(),
                key=lambda session: session.started_at,
            )

            previous_slot = None

            for session in sessions:
                self.assertIn(
                    session.x_player_slot,
                    (1, 2),
                )

                if previous_slot is not None:
                    self.assertNotEqual(
                        session.x_player_slot,
                        previous_slot,
                    )

                    rematch_count += 1

                previous_slot = session.x_player_slot

        self.assertGreater(rematch_count, 0)

    def test_no_rematch_after_forfeit(self):
        parties = Party.objects.prefetch_related("sessions")
        forfeit_count = 0

        for party in parties:
            sessions = sorted(
                party.sessions.all(),
                key=lambda session: session.started_at,
            )

            for index, session in enumerate(sessions):
                if session.result == GameSessionResult.FORFEIT:
                    self.assertEqual(
                        index,
                        len(sessions) - 1,
                    )

                    forfeit_count += 1

        self.assertGreater(forfeit_count, 0)