from pathlib import PurePosixPath
from django.urls import reverse


def get_avatar_url(user):
    if not user.avatar:
        return None

    avatar_url = reverse("user-avatar", kwargs={"id": user.id})
    avatar_path = user.avatar.name
    avatar_filename = PurePosixPath(avatar_path).name

    avatar_url = f"{avatar_url}?v={avatar_filename}"

    return avatar_url