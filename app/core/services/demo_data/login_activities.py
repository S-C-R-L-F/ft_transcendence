from datetime import timedelta

from core.models import LoginActivity

from .constants import DEMO_HISTORY_DAYS



def create_demo_login_activities(users, now, rng):
    activity_count = 0

    for user in users:
        for day in range(1, DEMO_HISTORY_DAYS + 1):
            daily_logins = rng.randint(0, 4)

            for _ in range(daily_logins):
                login_date = (now - timedelta(days=day)).replace(
                    hour=rng.randint(8, 23),
                    minute=rng.randint(0, 59),
                    second=rng.randint(0, 59),
                    microsecond=0,
                )

                activity = LoginActivity.objects.create(
                    user=user,
                )

                # update permet de contourner auto_now_add
                LoginActivity.objects.filter(
                    pk=activity.pk,
                ).update(
                    created_at=login_date,
                )

                activity_count += 1

    return activity_count
