from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone
from datetime import timedelta
from core.models.user_manager import UserManager
from django.conf import settings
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
    last_seen = models.DateTimeField(
        null = True,
        blank = True,
    )

    @property
    def is_online(self):
        if self.last_seen is None:
            return False
        
        timeout = timezone.now() - timedelta(seconds= settings.USER_STATUS_TIMEOUT)
        is_online = self.last_seen > timeout
        return is_online

    USERNAME_FIELD = "email" #on doit remplacer explicitement l'instruction principale pour auth avec email
    REQUIRED_FIELDS = ["username"] #principalement pour la cmd createsuperuser


    objects = UserManager() #on remplace le manager hérité par un manager custom avec email

    def __str__(self):
        return self.username