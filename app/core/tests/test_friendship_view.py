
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


#TODO test spécifique avec apiclient et csrf enforced