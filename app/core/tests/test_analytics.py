#cover :
# connexion réussie
# echec et données invalides
# refresh et restauration de session
# auth obligatoire
# isolation des données
# périodes et bornes INCLUSES
# validations des dates
# GET 
from datetime import datetime, time, timedelta

from django.conf import settings
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from rest_framework.test import APIClient

from core.models import User, LoginActivity


class LoginActivityRecordingTest(TestCase):

    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)

        self.user = User.objects.create_user(
            username="analyticsuser",
            email="analytics@example.com",
            password="TestPassword123!",
        )

        self.login_url = reverse("login")

        self.payload = {
            "email": self.user.email,
            "password": "TestPassword123!",
        }

        self.client.get(reverse("csrf"))

    def post_with_csrf(self, url, data=None):
        return self.client.post(
            url,
            data or {},
            format="json",
            HTTP_X_CSRFTOKEN=self.client.cookies["csrftoken"].value,
        )

    def test_successful_login_records_activity(self):
        response = self.post_with_csrf(
            self.login_url,
            self.payload,
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])
        self.assertEqual(LoginActivity.objects.count(), 1)

        activity = LoginActivity.objects.get()

        self.assertEqual(activity.user, self.user)
        self.assertIsNotNone(activity.created_at)

    def test_failed_login_does_not_record_activity(self):
        self.payload["password"] = "WrongPassword!"

        response = self.post_with_csrf(
            self.login_url,
            self.payload,
        )

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])
        self.assertEqual(LoginActivity.objects.count(), 0)

    def test_invalid_login_data_does_not_record_activity(self):
        response = self.post_with_csrf(
            self.login_url,
            {},
        )

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])
        self.assertEqual(LoginActivity.objects.count(), 0)

    def test_multiple_logins_record_multiple_activities(self):
        for _ in range(3):
            response = self.post_with_csrf(
                self.login_url,
                self.payload,
            )
            self.assertEqual(response.status_code, 200)

        self.assertEqual(
            LoginActivity.objects.filter(user=self.user).count(),
            3,
        )

    def test_token_refresh_does_not_record_activity(self):
        self.post_with_csrf(self.login_url, self.payload)

        response = self.post_with_csrf(
            reverse("token_refresh"),
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(LoginActivity.objects.count(), 1)

    def test_session_check_does_not_record_activity(self):
        self.post_with_csrf(self.login_url, self.payload)

        response = self.post_with_csrf(
            reverse("auth-session"),
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["authenticated"])
        self.assertEqual(LoginActivity.objects.count(), 1)

    def test_session_restoration_does_not_record_activity(self):
        self.post_with_csrf(self.login_url, self.payload)

        del self.client.cookies[settings.JWT_ACCESS_COOKIE]

        response = self.post_with_csrf(
            reverse("auth-session"),
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["authenticated"])
        self.assertEqual(LoginActivity.objects.count(), 1)


class LoginActivityApiTest(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.today = timezone.localdate()

        cls.user = User.objects.create_user(
            username="analyticsuser",
            email="analytics@example.com",
            password="TestPassword123!",
        )

        cls.other_user = User.objects.create_user(
            username="otheranalytics",
            email="other@example.com",
            password="TestPassword123!",
        )

        cls.account_date = cls.today - timedelta(days=10)

        User.objects.filter(pk=cls.user.pk).update(
            created_at=timezone.make_aware(
                datetime.combine(cls.account_date, time.min)
            )
        )

        cls.user.refresh_from_db()

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.url = reverse("analytics-activity")

    def create_activity(self, user, date, login_time=time(12)):
        activity = LoginActivity.objects.create(user=user)

        LoginActivity.objects.filter(pk=activity.pk).update(
            created_at=timezone.make_aware(
                datetime.combine(date, login_time)
            )
        )

    def test_unauthenticated_user_cannot_access_analytics(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 401)

    def test_default_period_starts_at_account_creation(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])

        activity = response.data["activity_over_time"]

        self.assertEqual(len(activity), 11)
        self.assertEqual(
            activity[0]["date"],
            self.account_date.isoformat(),
        )
        self.assertEqual(
            activity[-1]["date"],
            self.today.isoformat(),
        )

    def test_user_without_activity(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["summary"],
            {
                "total_logins": 0,
                "active_days": 0,
            },
        )

        for day in response.data["activity_over_time"]:
            self.assertEqual(day["logins"], 0)

    def test_daily_activity_and_summary(self):
        first_day = self.today - timedelta(days=3)
        second_day = self.today - timedelta(days=2)
        third_day = self.today - timedelta(days=1)

        self.create_activity(self.user, first_day)
        self.create_activity(self.user, first_day)
        self.create_activity(self.user, third_day)

        response = self.client.get(
            self.url,
            {
                "from": first_day.isoformat(),
                "to": third_day.isoformat(),
            },
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data["summary"],
            {
                "total_logins": 3,
                "active_days": 2,
            },
        )

        self.assertEqual(
            response.data["activity_over_time"],
            [
                {
                    "date": first_day.isoformat(),
                    "logins": 2,
                },
                {
                    "date": second_day.isoformat(),
                    "logins": 0,
                },
                {
                    "date": third_day.isoformat(),
                    "logins": 1,
                },
            ],
        )

    def test_activity_is_limited_to_current_user(self):
        self.create_activity(self.user, self.today)
        self.create_activity(self.other_user, self.today)
        self.create_activity(self.other_user, self.today)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["summary"]["total_logins"],
            1,
        )

    def test_date_range_boundaries(self):
        from_date = self.today - timedelta(days=4)
        to_date = self.today - timedelta(days=2)

        # avant la période
        self.create_activity(
            self.user,
            from_date - timedelta(days=1),
            time.max,
        )

        # début de la période
        self.create_activity(
            self.user,
            from_date,
            time.min,
        )

        # fin de la période
        self.create_activity(
            self.user,
            to_date,
            time(23, 59, 59),
        )

        # après la période
        self.create_activity(
            self.user,
            to_date + timedelta(days=1),
            time.min,
        )

        response = self.client.get(
            self.url,
            {
                "from": from_date.isoformat(),
                "to": to_date.isoformat(),
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["summary"],
            {
                "total_logins": 2,
                "active_days": 2,
            },
        )
        self.assertEqual(
            len(response.data["activity_over_time"]),
            3,
        )

    def test_single_day_period(self):
        self.create_activity(self.user, self.today)

        response = self.client.get(
            self.url,
            {
                "from": self.today.isoformat(),
                "to": self.today.isoformat(),
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["activity_over_time"],
            [
                {
                    "date": self.today.isoformat(),
                    "logins": 1,
                },
            ],
        )

    def test_from_parameter_only(self):
        from_date = self.today - timedelta(days=2)

        response = self.client.get(
            self.url,
            {"from": from_date.isoformat()},
        )

        self.assertEqual(response.status_code, 200)

        activity = response.data["activity_over_time"]

        self.assertEqual(len(activity), 3)
        self.assertEqual(
            activity[0]["date"],
            from_date.isoformat(),
        )
        self.assertEqual(
            activity[-1]["date"],
            self.today.isoformat(),
        )

    def test_to_parameter_only(self):
        to_date = self.today - timedelta(days=5)

        response = self.client.get(
            self.url,
            {"to": to_date.isoformat()},
        )

        self.assertEqual(response.status_code, 200)

        activity = response.data["activity_over_time"]

        self.assertEqual(len(activity), 6)
        self.assertEqual(
            activity[0]["date"],
            self.account_date.isoformat(),
        )
        self.assertEqual(
            activity[-1]["date"],
            to_date.isoformat(),
        )

    def test_invalid_date_format(self):
        for field in ("from", "to"):
            with self.subTest(field=field):
                response = self.client.get(
                    self.url,
                    {field: "invalid-date"},
                )

                self.assertEqual(response.status_code, 202)
                self.assertFalse(response.data["success"])
                self.assertIn("errors", response.data)

    def test_nonexistent_date(self):
        response = self.client.get(
            self.url,
            {"from": "2026-02-30"},
        )

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])

    def test_reversed_date_range(self):
        response = self.client.get(
            self.url,
            {
                "from": self.today.isoformat(),
                "to": (
                    self.today - timedelta(days=1)
                ).isoformat(),
            },
        )

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])

    def test_future_date_is_invalid(self):
        response = self.client.get(
            self.url,
            {
                "to": (
                    self.today + timedelta(days=1)
                ).isoformat(),
            },
        )

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])

    def test_date_before_account_creation_is_invalid(self):
        response = self.client.get(
            self.url,
            {
                "from": (
                    self.account_date - timedelta(days=1)
                ).isoformat(),
            },
        )

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])

    def test_analytics_request_does_not_create_activity(self):
        self.client.get(self.url)
        self.client.get(self.url)

        self.assertEqual(LoginActivity.objects.count(), 0)