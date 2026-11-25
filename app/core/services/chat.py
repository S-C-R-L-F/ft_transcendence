from django.db import transaction

from core.models.chat import ChatConversation, ChatMessage


CHAT_MESSAGE_LIMIT = 100


@transaction.atomic
def create_chat_message(conversation, user, content):
    locked_conversation = ChatConversation.objects.select_for_update().get(
        pk=conversation.pk,
    )

    message = ChatMessage.objects.create(
        conversation=locked_conversation,
        sender=user,
        content=content,
    )

    overflow_ids = list(
        ChatMessage.objects.filter(conversation=locked_conversation)
        .order_by("-created_at", "-id")
        .values_list("id", flat=True)[CHAT_MESSAGE_LIMIT:]
    )

    if overflow_ids:
        ChatMessage.objects.filter(
            conversation=locked_conversation,
            id__in=overflow_ids,
        ).delete()

    return message
