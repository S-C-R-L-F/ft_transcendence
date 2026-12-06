from datetime import timedelta
from random import Random

from django.test import TestCase
from django.utils import timezone


from core.services.demo_data.constants import (
    DEMO_HISTORY_DAYS,
    DEMO_RANDOM_SEED,
)
from core.models import LoginActivity, User
from core.services.demo_data.users import create_demo_users
from core.services.demo_data.login_activities import (
    create_demo_login_activities,
)

#vérifier compteur retourné par le generateur
# vérifier qu'on a des stats pour chaque user
# make seed-demo ne doit générer les activités que pour comptes de demo
# vérifier dates valides pour analytics (pas dans le futur)
# 30 jours histo
class DemoLoginActivityTests(TestCase):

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

        cls.activity_count = create_demo_login_activities(
            cls.users,
            cls.now,
            cls.rng,
        )

    def test_login_activity_count(self):
        self.assertGreater(self.activity_count, 0)
        self.assertEqual(
            LoginActivity.objects.count(),
            self.activity_count,
        )

    def test_each_user_has_login_activities(self):
        for user in self.users:
            with self.subTest(user=user.username):
                self.assertTrue(
                    LoginActivity.objects.filter(user=user).exists()
                )

    def test_login_activities_belong_to_demo_users(self):
        self.assertFalse(
            LoginActivity.objects.exclude(
                user__in=self.users,
            ).exists()
        )


    def test_login_activities_are_within_history_period(self):
        oldest_date = (
            self.now - timedelta(days=DEMO_HISTORY_DAYS)
        ).date()

        latest_date = (
            self.now - timedelta(days=1)
        ).date()

        for activity in LoginActivity.objects.all():
            activity_date = activity.created_at.date()

            self.assertGreaterEqual(
                activity_date,
                oldest_date,
            )
            self.assertLessEqual(
                activity_date,
                latest_date,
            )


    def test_login_activities_occur_after_account_creation(self):
        activities = LoginActivity.objects.select_related("user")

        for activity in activities:
            self.assertGreaterEqual(
                activity.created_at,
                activity.user.created_at,
            )
