from random import Random

from django.db import transaction
from django.utils import timezone

from .constants import (
    DEMO_RANDOM_SEED,
    DEMO_PARTY_COUNT,
)

from .users import create_demo_users
from .login_activities import create_demo_login_activities
from .friendships import create_demo_friendships
from .parties import create_demo_parties
from .chat import create_demo_chat


@transaction.atomic
def generate_demo_data(seed=DEMO_RANDOM_SEED):
    now = timezone.now()
    rng = Random(seed)

    users = create_demo_users(now)

    login_count = create_demo_login_activities(
        users,
        now,
        rng,
    )

    friendship_count = create_demo_friendships(
        users,
        now,
        rng,
    )

    session_count = create_demo_parties(
        users,
        now,
        rng,
    )

    message_count = create_demo_chat(
        users,
        now,
        rng,
    )

    return {
        "users": len(users),
        "login_activities": login_count,
        "friendships": friendship_count,
        "parties": DEMO_PARTY_COUNT,
        "game_sessions": session_count,
        "chat_messages": message_count,
    }