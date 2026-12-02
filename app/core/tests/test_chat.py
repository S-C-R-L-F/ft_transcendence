from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import (
    close_old_connections,
    IntegrityError,
)
from django.test import SimpleTestCase, TestCase, TransactionTestCase
from core.serializers.chat import ChatMessageSerializer
from rest_framework.test import APIClient

from core.models.chat import (
    ChatConversation,
    ChatConversationMember,
    ChatMessage,
    ConversationType,
)

User = get_user_model()

class ChatMessageSerializerTest(SimpleTestCase):
    def test_message(self):
        serializer = ChatMessageSerializer(data={
            "content":"Hello everyone"
        })

        self.assertTrue(serializer.is_valid())
        self.assertEqual(serializer.validated_data["content"], "Hello everyone")

    def test_empty_message_is_invalid(self):
        serializer = ChatMessageSerializer(data={"content": " "})
        self.assertFalse(serializer.is_valid())
        self.assertIn("content", serializer.errors)

    def test_message_with_500_characters_is_invalid(self):
        serializer = ChatMessageSerializer(data={"content": "a" * 500})
        self.assertFalse(serializer.is_valid())
        self.assertIn("content", serializer.errors)

    def test_message_with_499_characters_is_valid(self):
        serializer = ChatMessageSerializer(
            data={"content": "a" * 499}
        )

        self.assertTrue(serializer.is_valid())
        self.assertEqual(
            len(serializer.validated_data["content"]),
            499,
        )

class ChatMessageApiTest(TestCase):
    def setUp(self):
        self.client = APIClient()

        self.users = [
            User.objects.create_user(
                username=f"chatuser{index}",
                email=f"chatuser{index}@example.com",
                password="TestPassword123!",
            )
            for index in range(1, 6)
        ]
        self.user = self.users[0]

        #get or create retourne un tuple (object, created), donc on stock le bool dans "_", convention pythond e nommer une var "_" pour stocker uen valeur dont on a pas beseoin
        self.conversation, _ = ChatConversation.objects.get_or_create(
            type=ConversationType.GENERAL,
            name="General Chat",
        )

        ChatConversationMember.objects.bulk_create(
            ChatConversationMember(
                conversation=self.conversation,
                user=user,
            )
            for user in self.users
        )

        self.client.force_authenticate(user=self.user)

    def test_list_messages(self):
        response = self.client.get(
            f"/api/chat/conversations/{self.conversation.id}/messages/"
        )

        self.assertEqual(response.status_code, 200)

    def test_list_conversations_does_not_create_conversation_or_membership(self):
        Conversation = ChatConversation
        Member = ChatConversationMember
        ChatConversation.objects.all().delete()

        response = self.client.get("/api/chat/conversations/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])
        self.assertFalse(Conversation.objects.exists())
        self.assertFalse(Member.objects.exists())

    def test_create_message(self):
        response = self.client.post(
            f"/api/chat/conversations/{self.conversation.id}/messages/",
            {"content": "Hello"},
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["content"], "Hello")

    def test_sender_can_delete_message(self):
        message = ChatMessage.objects.create(
            conversation=self.conversation,
            sender=self.user,
            content="Message to delete",
        )

        response = self.client.delete(f"/api/chat/messages/{message.id}/")

        self.assertEqual(response.status_code, 204)
        self.assertFalse(ChatMessage.objects.filter(id=message.id).exists())

    def test_user_cannot_delete_another_users_message(self):
        message = ChatMessage.objects.create(
            conversation=self.conversation,
            sender=self.users[1],
            content="Do not delete",
        )

        response = self.client.delete(f"/api/chat/messages/{message.id}/")

        self.assertEqual(response.status_code, 403)
        self.assertTrue(ChatMessage.objects.filter(id=message.id).exists())

    def test_five_members_can_send_and_read_three_messages(self):
        contents = ["First message", "Second message", "Third message"]

        for user, content in zip(self.users[:3], contents):
            self.client.force_authenticate(user=user)
            response = self.client.post(
                f"/api/chat/conversations/{self.conversation.id}/messages/",
                {"content": content},
                format="json",
            )
            self.assertEqual(response.status_code, 201)

        self.client.force_authenticate(user=self.users[4])
        response = self.client.get(
            f"/api/chat/conversations/{self.conversation.id}/messages/"
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 3)
        self.assertEqual(
            [message["content"] for message in response.data],
            contents,
        )
        self.assertEqual(
            [message["sender"]["username"] for message in response.data],
            [user.username for user in self.users[:3]],
        )

    def test_non_member_cannot_read_or_send_messages(self):
        outsider = User.objects.create_user(
            username="outsider",
            email="outsider@example.com",
            password="TestPassword123!",
        )
        self.client.force_authenticate(user=outsider)

        url = f"/api/chat/conversations/{self.conversation.id}/messages/"

        self.assertEqual(self.client.get(url).status_code, 403)
        self.assertEqual(
            self.client.post(
                url,
                {"content": "Not allowed"},
                format="json",
            ).status_code,
            403,
        )
    
    def test_ten_account_hundred_messages(self):
        extra_users = [
            User.objects.create_user(
                username=f"extrauser{index}",
                email=f"extrauser{index}@example.com",
                password="TestPassword123!",
            )
            for index in range(1, 6)
        ]
        ChatConversationMember.objects.bulk_create(
            ChatConversationMember(
                conversation=self.conversation,
                user=user,
            )
            for user in extra_users
        )
        users = self.users + extra_users
        url = f"/api/chat/conversations/{self.conversation.id}/messages/"

        for index in range(100):
            self.client.force_authenticate(user=users[index % len(users)])
            response = self.client.post(
                url,
                {"content": f"Message {index}"},
                format="json",
            )
            self.assertEqual(response.status_code, 201)

        self.client.force_authenticate(user=self.users[0])
        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 100)
        self.assertEqual(response.data[0]["content"], "Message 0")
        self.assertEqual(response.data[-1]["content"], "Message 99")

    def test_only_the_last_100_messages_are_kept(self):
        url = f"/api/chat/conversations/{self.conversation.id}/messages/"

        for index in range(110):
            response = self.client.post(
                url,
                {"content": f"Message {index}"},
                format="json",
            )
            self.assertEqual(response.status_code, 201)

        self.client.force_authenticate(user=self.users[1])
        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 100)
        self.assertEqual(response.data[0]["content"], "Message 10")
        self.assertEqual(response.data[-1]["content"], "Message 109")
        self.assertEqual(ChatMessage.objects.filter(
            conversation=self.conversation,
        ).count(), 100)

    def test_account_send_messages_alone(self):
        url = f"/api/chat/conversations/{self.conversation.id}/messages/"

        response = self.client.post(
            url,
            {"content": "Only my message"},
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(ChatMessage.objects.filter(
            conversation=self.conversation,
        ).count(), 1)

    def test_disconnected_account_cannot_send_msg(self):
        self.client.force_authenticate(user=None)
        response = self.client.post(
            f"/api/chat/conversations/{self.conversation.id}/messages/",
            {"content": "Should not be sent"},
            format="json",
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(ChatMessage.objects.count(), 0)

    def test_account_reconnecting_still_see_old_msg(self):
        url = f"/api/chat/conversations/{self.conversation.id}/messages/"

        self.client.post(
            url,
            {"content": "Message before reconnect"},
            format="json",
        )
        self.client.force_authenticate(user=None)
        self.client.force_authenticate(user=self.user)

        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["content"],
            "Message before reconnect",
        )

    def test_empty_message_returns_202(self):
        response = self.client.post(
            f"/api/chat/conversations/{self.conversation.id}/messages/",
            {"content": " "},
            format="json",
        )

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])
        self.assertIn("errors", response.data)
        self.assertIn("content", response.data["errors"])
        self.assertEqual(ChatMessage.objects.count(), 0)

    def test_message_with_500_characters_returns_202(self):
        response = self.client.post(
            f"/api/chat/conversations/{self.conversation.id}/messages/",
            {"content": "a" * 500},
            format="json",
        )

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])
        self.assertIn("errors", response.data)
        self.assertIn("content", response.data["errors"])
        self.assertEqual(ChatMessage.objects.count(), 0)

    def test_unauthenticated_user_cannot_list_conversations(self):
        self.client.force_authenticate(user=None)

        response = self.client.get("/api/chat/conversations/")

        self.assertEqual(response.status_code, 401)

    def test_unauthenticated_user_cannot_read_messages(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(
            f"/api/chat/conversations/{self.conversation.id}/messages/"
        )

        self.assertEqual(response.status_code, 401)

    def test_unauthenticated_user_cannot_delete_message(self):
        message = ChatMessage.objects.create(
            conversation=self.conversation,
            sender=self.user,
            content="Protected message",
        )

        self.client.force_authenticate(user=None)

        response = self.client.delete(
            f"/api/chat/messages/{message.id}/"
        )

        self.assertEqual(response.status_code, 401)
        self.assertTrue(
            ChatMessage.objects.filter(pk=message.pk).exists()
        )


class ChatMessageSimultaneousTest(TransactionTestCase):
    def setUp(self):
        self.users = [
            User.objects.create_user(
                username=f"concurrentuser{index}",
                email=f"concurrentuser{index}@example.com",
                password="TestPassword123!",
            )
            for index in range(1, 3)
        ]
        self.conversation, _ = ChatConversation.objects.get_or_create(
            type=ConversationType.GENERAL,
            defaults= {"name":"General Chat"},
        )
        ChatConversationMember.objects.bulk_create(
            ChatConversationMember(
                conversation=self.conversation,
                user=user,
            )
            for user in self.users
        )

    def test_two_users_can_send_messages_at_the_same_time(self):
        url = f"/api/chat/conversations/{self.conversation.id}/messages/"
        for index in range(99):
            ChatMessage.objects.create(
                conversation=self.conversation,
                sender=self.users[0],
                content=f"Existing message {index}",
            )

        barrier = Barrier(2)
        contents = ["Concurrent message 1", "Concurrent message 2"]

        def send_message(user_id, content):
            close_old_connections()
            try:
                user = User.objects.get(pk=user_id)
                client = APIClient()
                client.force_authenticate(user=user)
                barrier.wait(timeout=10)
                response = client.post(
                    url,
                    {"content": content},
                    format="json",
                )
                return response.status_code
            finally:
                close_old_connections()

        with ThreadPoolExecutor(max_workers=2) as executor:
            statuses = list(executor.map(
                send_message,
                [user.pk for user in self.users],
                contents,
            ))

        self.assertEqual(statuses, [201, 201])

        messages = ChatMessage.objects.filter(conversation=self.conversation)
        self.assertEqual(messages.count(), 100)
        self.assertCountEqual(
            messages.filter(content__in=contents).values_list("content", flat=True),
            contents,
        )

class ChatRegistrationTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = "/api/register/"
        self.payload = {
            "username": "newchatuser",
            "email": "newchatuser@example.com",
            "password": "TestPassword123!",
            "password_confirm": "TestPassword123!",
        }

    def test_registration_adds_user_to_general_chat(self):
        response = self.client.post(
            self.url,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        user = User.objects.get(email=self.payload["email"])

        self.assertTrue(
            ChatConversationMember.objects.filter(
                conversation__type=ConversationType.GENERAL,
                user=user,
            ).exists()
        )

    def test_registration_rollback_if_membership_fails(self):
        with patch(
            "core.views.ChatConversationMember.objects.get_or_create",
            side_effect=IntegrityError("Simulated membership failure"),
        ):
            response = self.client.post(
                self.url,
                self.payload,
                format="json",
            )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.data["success"])

        self.assertFalse(
            User.objects.filter(
                email=self.payload["email"],
            ).exists()
        )



class ChatCookieAuthTest(TestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)

        self.user = User.objects.create_user(
            username="cookiechatuser",
            email="cookiechat@example.com",
            password="TestPassword123!",
        )

        self.general, _ = ChatConversation.objects.get_or_create(
            type=ConversationType.GENERAL,
            defaults={"name": "General Chat"},
        )

        ChatConversationMember.objects.get_or_create(
            conversation=self.general,
            user=self.user,
        )

        self.url = (
            f"/api/chat/conversations/{self.general.id}/messages/"
        )

    def login(self):
        # Initialise le cookie CSRF
        response = self.client.get("/api/csrf/")
        self.assertEqual(response.status_code, 200)

        csrf_token = self.client.cookies["csrftoken"].value

        # Connexion avec email/password, sans force_authenticate
        response = self.client.post(
            "/api/login/",
            {
                "email": self.user.email,
                "password": "TestPassword123!",
            },
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(response.status_code, 200)
        return csrf_token

    def test_authenticated_user_can_send_with_csrf(self):
        csrf_token = self.login()

        response = self.client.post(
            self.url,
            {"content": "JWT and CSRF test"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(ChatMessage.objects.count(), 1)

    def test_authenticated_user_cannot_send_without_csrf(self):
        self.login()

        response = self.client.post(
            self.url,
            {"content": "Missing CSRF"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(ChatMessage.objects.count(), 0)

    def test_authenticated_user_cannot_delete_without_csrf(self):
        self.login()

        message = ChatMessage.objects.create(
            conversation=self.general,
            sender=self.user,
            content="Protected message",
        )

        response = self.client.delete(
            f"/api/chat/messages/{message.id}/"
        )

        self.assertEqual(response.status_code, 403)
        self.assertTrue(
            ChatMessage.objects.filter(pk=message.pk).exists()
        )

    def test_authenticated_user_can_delete_with_csrf(self):
        csrf_token = self.login()

        message = ChatMessage.objects.create(
            conversation=self.general,
            sender=self.user,
            content="Message to delete",
        )

        response = self.client.delete(
            f"/api/chat/messages/{message.id}/",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(
            ChatMessage.objects.filter(pk=message.pk).exists()
        )