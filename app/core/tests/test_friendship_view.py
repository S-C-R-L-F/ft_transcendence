
from django.test import TestCase
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from django.conf import settings

from core.models.user import User
from core.models.friendship import Friendship, FriendshipStatus

class FriendshipTestBase(TestCase):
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

        self.client = APIClient()

    def create_friendship(
        self,
        requester=None,
        addressee=None,
        status=FriendshipStatus.PENDING,
    ):
        return Friendship.objects.create(
            requester=requester or self.karadoc,
            addressee=addressee or self.perceval,
            status=status,
        )

class FriendshipRequestViewTests(FriendshipTestBase):

    def setUp(self):
        super().setUp()

        self.url = reverse("friendship-request")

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

    
    # une requête POST ou DELETE avec un JWT valide, mais sans CSRF, doit être refusée
    def test_send_request_without_csrf(self):
        client = APIClient(enforce_csrf_checks=True)

        token = AccessToken.for_user(self.karadoc)
        client.cookies[settings.JWT_ACCESS_COOKIE] = str(token)

        response = client.post(
            self.url,
            {"addressee": self.perceval.id},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.assertFalse(
            Friendship.objects.filter(
                requester=self.karadoc,
                addressee=self.perceval,
            ).exists()
        )



class FriendshipListViewTests(FriendshipTestBase):

    def setUp(self):
        super().setUp()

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


class FriendshipFriendsViewTests(TestCase):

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
        self.url = reverse("friendship-friends")

    def test_list_accepted_friendships_sent(self):
        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["addressee_username"],
            "Perceval",
        )

    def test_list_accepted_friendships_received(self):
        Friendship.objects.create(
            requester=self.perceval,
            addressee=self.karadoc,
            status=FriendshipStatus.ACCEPTED,
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["requester_username"],
            "Perceval",
        )

    def test_pending_and_other_users_friendships_are_excluded(self):
        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.PENDING,
        )
        Friendship.objects.create(
            requester=self.perceval,
            addressee=self.other,
            status=FriendshipStatus.ACCEPTED,
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    def test_friends_list_requires_authentication(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

class FriendshipDeleteViewTests(TestCase):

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

        self.url = reverse(
            "friendship-delete",
            kwargs={"id": self.friendship.id},
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.karadoc)

    def test_requester_can_cancel_pending_request(self):
        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            Friendship.objects.filter(id=self.friendship.id).exists()
        )

    def test_addressee_cannot_cancel_pending_request(self):
        self.client.force_authenticate(user=self.perceval)

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(
            Friendship.objects.filter(id=self.friendship.id).exists()
        )

    def test_requester_can_delete_accepted_friendship(self):
        self.friendship.status = FriendshipStatus.ACCEPTED
        self.friendship.save()

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            Friendship.objects.filter(id=self.friendship.id).exists()
        )

    def test_addressee_can_delete_accepted_friendship(self):
        self.friendship.status = FriendshipStatus.ACCEPTED
        self.friendship.save()

        self.client.force_authenticate(user=self.perceval)
        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            Friendship.objects.filter(id=self.friendship.id).exists()
        )

    def test_cannot_delete_rejected_request(self):
        self.friendship.status = FriendshipStatus.REJECTED
        self.friendship.save()

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(
            Friendship.objects.filter(id=self.friendship.id).exists()
        )

    def test_delete_requires_authentication(self):
        self.client.force_authenticate(user=None)

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

# TODO:
# un utilisateur ne peut pas accepter ou refuser une invitation destinée à quelqu'un d'autre
# une relation BLOCKED ne peut pas être supprimée via le endpoint d'amitié (à voir pour BLOCKEd)
# une requête POST ou DELETE avec un JWT valide, mais sans CSRF, doit être refusée
# une demande existante ne peut pas être recréée dans le sens inverse

    # un utilisateur ne peut pas accepter ou refuser une invitation destinée à quelqu'un d'autre
    def test_other_user_cannot_accept(self):
        other = User.objects.create_user(
            username="OtherUser",
            email="other@example.com",
            password="TestPassword123!",
        )

        self.client.force_authenticate(user=other)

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

    # une relation BLOCKED ne peut pas être supprimée via le endpoint d'amitié (à voir pour BLOCKEd)
    def test_cannot_delete_blocked_friendship(self):
        self.friendship.status = FriendshipStatus.BLOCKED
        self.friendship.save()

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

        self.assertTrue(
            Friendship.objects.filter(id=self.friendship.id).exists()
        )
