from random import Random

from django.test import TestCase
from django.utils import timezone

from core.models import (
    User,
    ChatConversation,
    ChatConversationMember,
    ChatMessage,
)
from core.models.chat import ConversationType
from core.services.chat import CHAT_MESSAGE_LIMIT
from core.services.demo_data.constants import (
    DEMO_RANDOM_SEED,
    DEMO_CHAT_MESSAGE_COUNT,
)
from core.services.demo_data.users import create_demo_users
from core.services.demo_data.chat import create_demo_chat


class DemoChatTests(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.now = timezone.now()
        cls.users = create_demo_users(cls.now)

        cls.conversation, _ = ChatConversation.objects.get_or_create(
            type=ConversationType.GENERAL,
            defaults={"name": "General Chat"},
        )

        cls.other_user = User.objects.create_user(
            username="OtherUser",
            email="other@example.com",
            password="OtherPassword123!",
        )

        ChatConversationMember.objects.get_or_create(
            conversation=cls.conversation,
            user=cls.other_user,
        )

    def setUp(self):
        self.rng = Random(DEMO_RANDOM_SEED)

    def test_existing_general_conversation_is_reused(self):
        create_demo_chat(self.users, self.now, self.rng)

        self.assertEqual(
            ChatConversation.objects.count(),
            1,
        )

        conversation = ChatConversation.objects.get(
            type=ConversationType.GENERAL,
        )

        self.assertEqual(
            conversation.pk,
            self.conversation.pk,
        )

    def test_demo_users_are_added_without_duplicate_members(self):
        existing_member = ChatConversationMember.objects.create(
            conversation=self.conversation,
            user=self.users[0],
        )

        create_demo_chat(self.users, self.now, self.rng)

        members = ChatConversationMember.objects.filter(
            conversation=self.conversation,
        )

        self.assertEqual(
            members.count(),
            len(self.users) + 1,
        )

        for user in self.users:
            self.assertEqual(
                members.filter(user=user).count(),
                1,
            )

        self.assertTrue(
            members.filter(user=self.other_user).exists()
        )

        self.assertTrue(
            members.filter(pk=existing_member.pk).exists()
        )

    def test_generated_messages_are_valid(self):
        message_count = create_demo_chat(
            self.users,
            self.now,
            self.rng,
        )

        self.assertEqual(
            message_count,
            DEMO_CHAT_MESSAGE_COUNT,
        )

        self.assertEqual(
            ChatMessage.objects.count(),
            message_count,
        )

        user_ids = {user.pk for user in self.users}

        for message in ChatMessage.objects.all():
            self.assertEqual(
                message.conversation_id,
                self.conversation.pk,
            )

            self.assertIn(message.sender_id, user_ids)
            self.assertTrue(message.content.strip())

    def test_message_dates_are_valid(self):
        create_demo_chat(self.users, self.now, self.rng)

        messages = ChatMessage.objects.select_related("sender")

        for message in messages:
            self.assertGreaterEqual(
                message.created_at,
                message.sender.created_at,
            )

            self.assertGreaterEqual(
                message.updated_at,
                message.created_at,
            )

            self.assertLessEqual(
                message.updated_at,
                self.now,
            )

    def test_generation_respects_remaining_chat_capacity(self):
        existing_count = CHAT_MESSAGE_LIMIT - 5

        for _ in range(existing_count):
            ChatMessage.objects.create(
                conversation=self.conversation,
                sender=self.other_user,
                content="Existing message",
            )

        existing_ids = set(
            ChatMessage.objects.values_list("pk", flat=True)
        )

        message_count = create_demo_chat(
            self.users,
            self.now,
            self.rng,
        )

        self.assertEqual(message_count, 5)

        self.assertEqual(
            ChatMessage.objects.count(),
            CHAT_MESSAGE_LIMIT,
        )

        self.assertEqual(
            ChatMessage.objects.filter(
                pk__in=existing_ids,
            ).count(),
            existing_count,
        )

    def test_no_messages_generated_when_chat_is_full(self):
        for _ in range(CHAT_MESSAGE_LIMIT):
            ChatMessage.objects.create(
                conversation=self.conversation,
                sender=self.other_user,
                content="Existing message",
            )

        existing_ids = set(
            ChatMessage.objects.values_list("pk", flat=True)
        )

        message_count = create_demo_chat(
            self.users,
            self.now,
            self.rng,
        )

        self.assertEqual(message_count, 0)

        self.assertEqual(
            set(ChatMessage.objects.values_list("pk", flat=True)),
            existing_ids,
        )

