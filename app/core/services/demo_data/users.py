from datetime import timedelta

from django.db.models import Q
from django.core.exceptions import ValidationError

from core.models import User

from .constants import (
    DEMO_USERNAMES,
    DEMO_EMAIL_DOMAIN,
    DEMO_PASSWORD,
    DEMO_ACCOUNT_AGE,
)


def create_demo_users(now):
    # vérification de l'absence de comptes existants
    for username in DEMO_USERNAMES:
        email = f"{username.lower()}@{DEMO_EMAIL_DOMAIN}"

        if User.objects.filter(
            Q(username__iexact=username)
            | Q(email__iexact=email)
        ).exists():
            raise ValidationError(
                f"Le compte {username} existe déjà."
            )

    users = []
    account_created_at = now - timedelta(days=DEMO_ACCOUNT_AGE)

    for username in DEMO_USERNAMES:
        email = f"{username.lower()}@{DEMO_EMAIL_DOMAIN}"

        user = User.objects.create_user(
            username=username,
            email=email,
            password=DEMO_PASSWORD,
        )

        # update pour contourner auto_now_add
        User.objects.filter(pk=user.pk).update(
            date_joined=account_created_at,
            created_at=account_created_at,
            updated_at=account_created_at,
        )

        user.refresh_from_db()
        users.append(user)

    return users

