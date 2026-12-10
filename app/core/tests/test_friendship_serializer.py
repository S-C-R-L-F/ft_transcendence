from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

from django.test import TestCase, override_settings
from django.utils import timezone

from core.models.user import User
from core.models.friendship import Friendship, FriendshipStatus
from core.serializers.friendship import FriendshipRequestSerializer, FriendshipListSerializer, FriendshipFriendsSerializer


class FriendshipRequestSerializerTests(TestCase):

    def setUp(self):
        self.karadoc = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )

        self.perceval = User.objects.create_user(
            username="Perceval",
            email="perceval@example.com",
            password="TestPassword123!",
        )

    def get_serializer(self, requester, addressee):
        return FriendshipRequestSerializer(
            data={"addressee": addressee.id},
            context={
                "request": SimpleNamespace(user=requester)
            },
        )


#drf request :
# request.data, request.user, request.method, request.headers, request.COOKIES
    def get_serializer_with_data(self, requester, data):
        return FriendshipRequestSerializer(
            data=data,
            context={ #request object normally provided by DRF
                #here it is provided manually to set request.user on the serializer
                "request": SimpleNamespace(user=requester)
            }
        )


    def test_create_friendship_request(self):
        serializer = self.get_serializer(
            self.karadoc,
            self.perceval,
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
        friendship = serializer.save()

        self.assertEqual(friendship.requester, self.karadoc)
        self.assertEqual(friendship.addressee, self.perceval)
        self.assertEqual(friendship.status, FriendshipStatus.PENDING)

    def test_cannot_add_yourself(self):
        serializer = self.get_serializer(
            self.karadoc,
            self.karadoc,
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("addressee", serializer.errors)

    def test_cannot_send_duplicate_request(self):
        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
        )

        serializer = self.get_serializer(
            self.karadoc,
            self.perceval,
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("addressee", serializer.errors)

    def test_cannot_send_reverse_request(self):
        Friendship.objects.create(
            requester=self.perceval,
            addressee=self.karadoc,
        )

        serializer = self.get_serializer(
            self.karadoc,
            self.perceval,
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("addressee", serializer.errors)

    def test_unknown_addressee(self):
        serializer = FriendshipRequestSerializer(
            data={"addressee": 999999},
            context={
                "request": SimpleNamespace(user=self.karadoc) #simulate a request object
            },
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("addressee", serializer.errors)

    def test_status_cannot_be_chosen(self):
        serializer = FriendshipRequestSerializer(
            data={
                "addressee": self.perceval.id,
                "status": FriendshipStatus.ACCEPTED,
            },
            context={
                "request": SimpleNamespace(user=self.karadoc)
            },
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
        friendship = serializer.save()

        self.assertEqual(friendship.status, FriendshipStatus.PENDING)


    def test_create_friendship_request_by_username(self):
        serializer = self.get_serializer_with_data(
            self.karadoc,
            {"addressee_username": self.perceval.username},
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)

        self.assertEqual(
            serializer.validated_data["addressee"],
            self.perceval,
        )
        self.assertNotIn(
            "addressee_username",
            serializer.validated_data,
        )

        friendship = serializer.save()

        self.assertEqual(friendship.requester, self.karadoc)
        self.assertEqual(friendship.addressee, self.perceval)
        self.assertEqual(friendship.status, FriendshipStatus.PENDING)

    def test_username_is_case_insensitive(self):
        serializer = self.get_serializer_with_data(
            self.karadoc,
            {"addressee_username": "pErCeVaL"},
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        friendship = serializer.save()
        self.assertEqual(friendship.addressee, self.perceval)

    def test_username_with_spaces(self):
        serializer = self.get_serializer_with_data(
            self.karadoc,
            {"addressee_username": "  Perceval  "},
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        friendship = serializer.save()
        self.assertEqual(friendship.addressee, self.perceval)

    def test_unknown_addressee_username(self):
        serializer = self.get_serializer_with_data(
            self.karadoc,
            {"addressee_username": "UnknownUser"},
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("addressee_username", serializer.errors)
        self.assertFalse(Friendship.objects.exists())

    def test_invalid_addressee_username(self):
        #test for an empty string, whitespace string, and explicit null
        for username in ("", "   ", None):
            with self.subTest(username=username):
                serializer = self.get_serializer_with_data(
                    self.karadoc,
                    {"addressee_username": username},
                )

                self.assertFalse(serializer.is_valid())
                self.assertIn(
                    "addressee_username",
                    serializer.errors,
                )
                self.assertFalse(Friendship.objects.exists())

    def test_missing_addressee(self):
        serializer = self.get_serializer_with_data(
            self.karadoc,
            {},
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("non_field_errors", serializer.errors)
        self.assertFalse(Friendship.objects.exists())

    def test_cannot_provide_both_addressee_and_username(self):
        serializer = self.get_serializer_with_data(
            self.karadoc,
            {
                "addressee": self.perceval.id,
                "addressee_username": self.perceval.username,
            },
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("non_field_errors", serializer.errors)
        self.assertFalse(Friendship.objects.exists())


    def test_cannot_add_yourself_by_username(self):
        serializer = self.get_serializer_with_data(
            self.karadoc,
            {"addressee_username": self.karadoc.username},
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("addressee", serializer.errors)
        self.assertFalse(Friendship.objects.exists())

    def test_cannot_send_duplicate_request_by_username(self):
        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
        )

        serializer = self.get_serializer_with_data(
            self.karadoc,
            {"addressee_username": self.perceval.username},
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("addressee", serializer.errors)
        self.assertEqual(Friendship.objects.count(), 1)

    def test_cannot_send_reverse_request_by_username(self):
        Friendship.objects.create(
            requester=self.perceval,
            addressee=self.karadoc,
        )

        serializer = self.get_serializer_with_data(
            self.karadoc,
            {"addressee_username": self.perceval.username},
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("addressee", serializer.errors)
        self.assertEqual(Friendship.objects.count(), 1)

    def test_cannot_send_request_with_existing_relationship(self):
        friendship = Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
        )

        for relationship_status in (
            FriendshipStatus.ACCEPTED,
            FriendshipStatus.REJECTED,
            FriendshipStatus.BLOCKED,
        ):
            with self.subTest(status=relationship_status):
                friendship.status = relationship_status
                friendship.save(update_fields=["status"])

                serializer = self.get_serializer_with_data(
                    self.karadoc,
                    {"addressee_username": self.perceval.username},
                )

                self.assertFalse(serializer.is_valid())
                self.assertIn("addressee", serializer.errors)
                self.assertEqual(Friendship.objects.count(), 1)

    def test_username_request_preserves_response_format(self):
        serializer = self.get_serializer_with_data(
            self.karadoc,
            {"addressee_username": self.perceval.username},
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
        friendship = serializer.save()

        self.assertEqual(
            set(serializer.data.keys()),
            {"id", "addressee", "status", "created_at"},
        )

        self.assertEqual(serializer.data["id"], friendship.id)
        self.assertEqual(serializer.data["addressee"], self.perceval.id)
        self.assertEqual(
            serializer.data["status"],
            FriendshipStatus.PENDING,
        )

@override_settings(USER_STATUS_TIMEOUT=30)
class FriendshipFriendsSerializerTests(TestCase):

    def setUp(self):
        self.now = timezone.now()

        self.karadoc = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )

        self.perceval = User.objects.create_user(
            username="Perceval",
            email="perceval@example.com",
            password="TestPassword123!",
        )

        self.arthur = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        patcher = patch(
            "core.models.user.timezone.now",
            return_value=self.now,
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def get_serializer(self, friendship, user):
        return FriendshipFriendsSerializer(
            instance=friendship,
            context={
                "request": SimpleNamespace(user=user),
            },
        )

    def test_returns_addressee_online_status(self):
        self.karadoc.last_seen = None
        self.perceval.last_seen = self.now

        friendship = Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        serializer = self.get_serializer(
            friendship,
            self.karadoc,
        )

        self.assertIs(serializer.data["is_online"], True)

    def test_returns_requester_online_status(self):
        self.karadoc.last_seen = self.now
        self.perceval.last_seen = None

        friendship = Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        serializer = self.get_serializer(
            friendship,
            self.perceval,
        )

        self.assertIs(serializer.data["is_online"], True)

    def test_friend_with_expired_last_seen_is_offline(self):
        self.karadoc.last_seen = self.now
        self.perceval.last_seen = self.now - timedelta(seconds=60)

        friendship = Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        serializer = self.get_serializer(
            friendship,
            self.karadoc,
        )

        self.assertIs(serializer.data["is_online"], False)

    def test_friend_without_last_seen_is_offline(self):
        self.karadoc.last_seen = self.now
        self.perceval.last_seen = None

        friendship = Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        serializer = self.get_serializer(
            friendship,
            self.karadoc,
        )

        self.assertIs(serializer.data["is_online"], False)

    def test_friendship_list_serializer_does_not_expose_online_status(self):
        friendship = Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.PENDING,
        )

        serializer = FriendshipListSerializer(
            instance=friendship,
            context={
                "request": SimpleNamespace(user=self.karadoc),
            },
        )

        self.assertNotIn("is_online", serializer.data)

    def test_friends_serializer_preserves_response_format(self):
        friendship = Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        serializer = self.get_serializer(
            friendship,
            self.karadoc,
        )

        self.assertEqual(
            set(serializer.data.keys()),
            {
                "id",
                "requester",
                "requester_username",
                "addressee",
                "addressee_username",
                "status",
                "created_at",
                "is_online",
            },
        )

    def test_serialization_does_not_generate_additional_queries(self):
        User.objects.filter(pk=self.perceval.pk).update(
            last_seen=self.now,
        )

        User.objects.filter(pk=self.arthur.pk).update(
            last_seen=self.now - timedelta(seconds=60),
        )

        friendship_1 = Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        friendship_2 = Friendship.objects.create(
            requester=self.arthur,
            addressee=self.karadoc,
            status=FriendshipStatus.ACCEPTED,
        )

        friendships = list(
            Friendship.objects.filter(
                pk__in=[friendship_1.pk, friendship_2.pk],
            ).select_related("requester", "addressee")
        )

        with self.assertNumQueries(0):
            serializer = FriendshipFriendsSerializer(
                instance=friendships,
                many=True,
                context={
                    "request": SimpleNamespace(user=self.karadoc),
                },
            )

            data = serializer.data

        statuses = {
            item["id"]: item["is_online"]
            for item in data
        }

        self.assertEqual(
            statuses,
            {
                friendship_1.pk: True,
                friendship_2.pk: False,
            },
        )