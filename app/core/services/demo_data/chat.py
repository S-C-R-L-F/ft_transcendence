from datetime import timedelta

from django.db import transaction

from core.models import (
    ChatConversation,
    ChatConversationMember,
    ChatMessage,
)

from core.models.chat import ConversationType
from core.services.chat import CHAT_MESSAGE_LIMIT

from .constants import (
    DEMO_CHAT_MESSAGE_COUNT,
    DEMO_CHAT_MESSAGES,
)


def get_demo_chat_conversation():
    conversation, _ = ChatConversation.objects.get_or_create(
        type=ConversationType.GENERAL,
        defaults={"name": "General Chat"},
    )

    return conversation

def create_demo_chat_members(conversation, users):
    for user in users:
        member, created = ChatConversationMember.objects.get_or_create(
            conversation=conversation,
            user=user,
        )

        if created:
            ChatConversationMember.objects.filter(
                pk=member.pk,
            ).update(
                joined_at=user.created_at,
            )

def get_demo_chat_message_count(conversation):
    existing_count = ChatMessage.objects.filter(
        conversation=conversation,
    ).count()

    available_count = CHAT_MESSAGE_LIMIT - existing_count

    if available_count <= 0:
        return 0

    return min(DEMO_CHAT_MESSAGE_COUNT, available_count)


def create_demo_chat_message(conversation, users, created_at, rng):
    sender = rng.choice(users)
    content = rng.choice(DEMO_CHAT_MESSAGES[sender.username])

    message = ChatMessage.objects.create(
        conversation=conversation,
        sender=sender,
        content=content,
    )

    ChatMessage.objects.filter(pk=message.pk).update(
        created_at=created_at,
        updated_at=created_at,
    )

@transaction.atomic
def create_demo_chat(users, now, rng):
    conversation = get_demo_chat_conversation()

    # même stratégie de verrouillage que le service chat
    conversation = ChatConversation.objects.select_for_update().get(
        pk=conversation.pk,
    )

    create_demo_chat_members(conversation, users)

    message_count = get_demo_chat_message_count(conversation)

    for index in range(message_count):
        created_at = now - timedelta(
            minutes=message_count - index,
        )

        create_demo_chat_message(
            conversation,
            users,
            created_at,
            rng,
        )

    return message_count
