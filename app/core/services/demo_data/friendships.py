from datetime import timedelta
from itertools import combinations

from core.models import (
    Friendship,
    FriendshipStatus,
)

from .constants import (
    DEMO_HISTORY_DAYS,
    DEMO_ACCEPTED_FRIENDSHIPS,
    DEMO_PENDING_FRIENDSHIPS,
)


def get_demo_random_friendship_pairs(users, rng):
    pairs = list(combinations(users, 2))
    rng.shuffle(pairs)
    return pairs

def create_demo_friendship(requester, addressee, status, now, rng):
    # rendre plus varié requster et addressee en alternant statistiquement un coup sur deux
    if rng.choice([True, False]):
        requester, addressee = addressee, requester

    friendship = Friendship.objects.create(
        requester=requester,
        addressee=addressee,
        status=status,
    )

    # génération d'une date parmi les 30 derniers jours
    created_at = now - timedelta(days=rng.randint(1, DEMO_HISTORY_DAYS))

    Friendship.objects.filter(pk=friendship.pk).update(
        created_at=created_at,
        updated_at=created_at,
    )

def create_demo_friendships(users, now, rng):
    pairs = get_demo_random_friendship_pairs(users, rng)

    accepted_pairs = pairs[:DEMO_ACCEPTED_FRIENDSHIPS]

    pending_pairs = pairs[
        DEMO_ACCEPTED_FRIENDSHIPS:
        DEMO_ACCEPTED_FRIENDSHIPS + DEMO_PENDING_FRIENDSHIPS
    ]

    for requester, addressee in accepted_pairs:
        create_demo_friendship(
            requester,
            addressee,
            FriendshipStatus.ACCEPTED,
            now,
            rng,
        )

    for requester, addressee in pending_pairs:
        create_demo_friendship(
            requester,
            addressee,
            FriendshipStatus.PENDING,
            now,
            rng,
        )

    return len(accepted_pairs) + len(pending_pairs)
