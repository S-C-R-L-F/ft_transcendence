from django.conf import settings
from django.db import models


class ConversationType(models.TextChoices):
    GENERAL = "GENERAL", "GENERAL"
    # PARTY = "PARTY", "Party"
    # PRIVATE = "PRIVATE", "Private"

class ChatConversation(models.Model):
    type = models.CharField(
        max_length=20,
        choices=ConversationType.choices,
        unique=True,
    )

    name = models.CharField(
        max_length=100,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def __str__(self):
        return self.name or f"Conversation #{self.pk}"


class ChatConversationMember(models.Model):
    conversation = models.ForeignKey(
        ChatConversation,
        on_delete=models.CASCADE,
        related_name="members",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversation_memberships",
    )

    joined_at = models.DateTimeField(
        auto_now_add=True,
    )

    last_read_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["conversation", "user"],
                name="unique_conversation_member",
            ),
        ]

    def __str__(self):
        return f"{self.user} - Conversation #{self.conversation_id}"


class ChatMessage(models.Model):
    conversation = models.ForeignKey(
        ChatConversation,
        on_delete=models.CASCADE,
        related_name="messages",
    )

    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="sent_messages",
    )

    content = models.TextField()

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def __str__(self):
        return f"Message #{self.pk}"