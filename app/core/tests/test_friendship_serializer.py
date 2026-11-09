
from types import SimpleNamespace

from django.test import TestCase

from core.models.user import User
from core.models.friendship import Friendship, FriendshipStatus
from core.serializers.friendship import FriendshipRequestSerializer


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
                "request": SimpleNamespace(user=self.karadoc) #simule un objet request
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
