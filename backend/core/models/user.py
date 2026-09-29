from django.contrib.auth.models import AbstractUser
from django.db import models

#django possède déjà un user donc on implémente son interface
class User(AbstractUser):
    username = models.CharField(
        max_length=30,
        unique=True,
    )

    email = models.EmailField(
        unique=True,
    )

    avatar = models.URLField(
        blank=True,
    )

    is_guest = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def __str__(self):
        return self.username