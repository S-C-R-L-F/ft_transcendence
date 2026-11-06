
from django.test import TestCase
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from django.conf import settings

from core.models.user import User
from core.models.friendship import Friendship, FriendshipStatus


class FriendshipRequestViewTests(TestCase):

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

        self.url = reverse("friendship-request")
        self.client = APIClient()

        token = AccessToken.for_user(self.karadoc)
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(token)

    def test_send_friendship_request(self):
        response = self.client.post(
            self.url,
            {"addressee": self.perceval.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        friendship = Friendship.objects.get(
            requester=self.karadoc,
            addressee=self.perceval,
        )

        self.assertEqual(friendship.status, FriendshipStatus.PENDING)

    def test_send_request_without_authentication(self):
        self.client.cookies.pop(settings.JWT_ACCESS_COOKIE, None)

        response = self.client.post(
            self.url,
            {"addressee": self.perceval.id},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )


class FriendshipListViewTests(TestCase):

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
        self.other = User.objects.create_user(
            username="OtherUser",
            email="other@example.com",
            password="TestPassword123!",
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.karadoc)

    def test_received_requests(self):
        Friendship.objects.create(
            requester=self.perceval,
            addressee=self.karadoc,
        )
        Friendship.objects.create(
            requester=self.other,
            addressee=self.perceval,
        )

        response = self.client.get(reverse("friendship-received"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["requester_username"],
            "Perceval",
        )

    def test_sent_requests(self):
        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
        )

        response = self.client.get(reverse("friendship-sent"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["addressee_username"],
            "Perceval",
        )

    def test_accepted_friendships_are_excluded(self):
        Friendship.objects.create(
            requester=self.perceval,
            addressee=self.karadoc,
            status=FriendshipStatus.ACCEPTED,
        )

        response = self.client.get(reverse("friendship-received"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    def test_lists_require_authentication(self):
        self.client.force_authenticate(user=None)

        for name in ("friendship-received", "friendship-sent"):
            response = self.client.get(reverse(name))
            self.assertEqual(
                response.status_code,
                status.HTTP_401_UNAUTHORIZED,
            )

class FriendshipDecisionViewTests(TestCase):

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

        self.friendship = Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.perceval)

    def test_accept_request(self):
        url = reverse(
            "friendship-accept",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.ACCEPTED,
        )

    def test_reject_request(self):
        url = reverse(
            "friendship-reject",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.REJECTED,
        )

    def test_requester_cannot_accept(self):
        self.client.force_authenticate(user=self.karadoc)

        url = reverse(
            "friendship-accept",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.PENDING,
        )

    def test_cannot_accept_twice(self):
        url = reverse(
            "friendship-accept",
            kwargs={"id": self.friendship.id},
        )

        self.client.post(url)
        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cannot_accept_rejected_request(self):
        self.friendship.status = FriendshipStatus.REJECTED
        self.friendship.save()

        url = reverse(
            "friendship-accept",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_decision_requires_authentication(self):
        self.client.force_authenticate(user=None)

        url = reverse(
            "friendship-accept",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
