from datetime import timedelta
from random import Random

from django.test import TestCase
from django.utils import timezone
from django.db.models import F

from core.models import (
    User,
    Friendship,
    FriendshipStatus,
)
from core.services.demo_data.constants import (
    DEMO_HISTORY_DAYS,
    DEMO_RANDOM_SEED,
    DEMO_ACCEPTED_FRIENDSHIPS,
    DEMO_PENDING_FRIENDSHIPS,
)
from core.services.demo_data.users import create_demo_users
from core.services.demo_data.friendships import (
    create_demo_friendships,
)


class DemoFriendshipTests(TestCase):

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

        cls.friendship_count = create_demo_friendships(
            cls.users,
            cls.now,
            cls.rng,
        )

    #nombre valide de relations et status
    def test_friendship_count_and_statuses(self):
        expected_count = (
            DEMO_ACCEPTED_FRIENDSHIPS
            + DEMO_PENDING_FRIENDSHIPS
        )

        self.assertEqual(self.friendship_count, expected_count)
        self.assertEqual(Friendship.objects.count(), expected_count)

        self.assertEqual(
            Friendship.objects.filter(
                status=FriendshipStatus.ACCEPTED,
            ).count(),
            DEMO_ACCEPTED_FRIENDSHIPS,
        )

        self.assertEqual(
            Friendship.objects.filter(
                status=FriendshipStatus.PENDING,
            ).count(),
            DEMO_PENDING_FRIENDSHIPS,
        )

    #aucun user ami avec lui meme
    def test_no_self_friendships(self):
        self.assertFalse(
            Friendship.objects.filter(
                requester=F("addressee"),
            ).exists()
        )

    # relations uniques
    def test_no_duplicate_friendships(self):
        pairs = set()

        for friendship in Friendship.objects.all():
            pair = tuple(sorted([
                friendship.requester_id,
                friendship.addressee_id,
            ]))

            self.assertNotIn(pair, pairs)
            pairs.add(pair)
    # relations générées par seed-demo sur demo user uniquement
    def test_friendships_only_involve_demo_users(self):
        self.assertFalse(
            Friendship.objects.exclude(
                requester__in=self.users,
                addressee__in=self.users,
            ).exists()
        )

    #chronologie des relations logique
    def test_friendship_dates_are_valid(self):
        oldest_date = self.now - timedelta(
            days=DEMO_HISTORY_DAYS,
        )

        friendships = Friendship.objects.select_related(
            "requester",
            "addressee",
        )

        for friendship in friendships:
            self.assertGreaterEqual(
                friendship.created_at,
                oldest_date,
            )

            self.assertGreaterEqual(
                friendship.created_at,
                friendship.requester.created_at,
            )

            self.assertGreaterEqual(
                friendship.created_at,
                friendship.addressee.created_at,
            )

            self.assertGreaterEqual(
                friendship.updated_at,
                friendship.created_at,
            )

            self.assertLessEqual(
                friendship.updated_at,
                self.now,
            )

