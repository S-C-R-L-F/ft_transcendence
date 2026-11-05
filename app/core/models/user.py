from django.contrib.auth.models import AbstractUser
from django.db import models

from core.models.user_manager import UserManager

#django possède déjà un user donc on implémente son interface
class User(AbstractUser):
    username = models.CharField(
        max_length=30,
        unique=True,
    )

    email = models.EmailField(
        unique=True,
    )

    avatar = models.ImageField(
        upload_to="avatars/",
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    USERNAME_FIELD = "email" #on doit remplacer explicitement l'instruction principale pour auth avec email
    REQUIRED_FIELDS = ["username"] #principalement pour la cmd createsuperuser


    objects = UserManager() #on remplace le manager hérité par un manager custom avec email

    def __str__(self):
        return self.username