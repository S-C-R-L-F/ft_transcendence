from unittest.mock import patch

from django.core.exceptions import ValidationError
from django.test import TestCase

from core.models import (
    User,
    LoginActivity,
    Friendship,
    Party,
    GameSession,
    ChatConversationMember,
    ChatMessage,
)

from core.services.demo_data import generate_demo_data
from core.services.demo_data.constants import (
    DEMO_USER_COUNT,
    DEMO_PARTY_COUNT,
)


class DemoGeneratorTests(TestCase):

    def test_complete_demo_data_generation(self):
        result = generate_demo_data()

        self.assertEqual(result["users"], DEMO_USER_COUNT)
        self.assertEqual(result["parties"], DEMO_PARTY_COUNT)

        self.assertEqual(
            result["users"],
            User.objects.count(),
        )

        self.assertEqual(
            result["login_activities"],
            LoginActivity.objects.count(),
        )

        self.assertEqual(
            result["friendships"],
            Friendship.objects.count(),
        )

        self.assertEqual(
            result["parties"],
            Party.objects.count(),
        )

        self.assertEqual(
            result["game_sessions"],
            GameSession.objects.count(),
        )

        self.assertEqual(
            result["chat_messages"],
            ChatMessage.objects.count(),
        )

        self.assertEqual(
            ChatConversationMember.objects.count(),
            DEMO_USER_COUNT,
        )

    def test_second_generation_is_rejected(self):
        first_result = generate_demo_data()

        with self.assertRaises(ValidationError):
            generate_demo_data()

        self.assertEqual(
            User.objects.count(),
            first_result["users"],
        )

        self.assertEqual(
            LoginActivity.objects.count(),
            first_result["login_activities"],
        )

        self.assertEqual(
            Friendship.objects.count(),
            first_result["friendships"],
        )

        self.assertEqual(
            Party.objects.count(),
            first_result["parties"],
        )

        self.assertEqual(
            GameSession.objects.count(),
            first_result["game_sessions"],
        )

        self.assertEqual(
            ChatMessage.objects.count(),
            first_result["chat_messages"],
        )

    def test_generation_is_atomic(self):
        with patch(
            "core.services.demo_data.generator.create_demo_chat",
            side_effect=ValidationError("Simulated generation failure."),
        ):
            with self.assertRaises(ValidationError):
                generate_demo_data()

        self.assertFalse(User.objects.exists())
        self.assertFalse(LoginActivity.objects.exists())
        self.assertFalse(Friendship.objects.exists())
        self.assertFalse(Party.objects.exists())
        self.assertFalse(GameSession.objects.exists())
        self.assertFalse(ChatConversationMember.objects.exists())
        self.assertFalse(ChatMessage.objects.exists())
