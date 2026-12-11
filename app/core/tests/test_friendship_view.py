from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase, override_settings
from django.urls import reverse
from django.conf import settings
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken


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

    
    # a POST or DELETE request with a valid JWT but without CSRF must be refused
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


    def assert_validation_failure(self, response, field):
        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertIs(response.data["success"], False)
        self.assertIn("detail", response.data)
        self.assertIn("errors", response.data)
        self.assertIn(field, response.data["errors"])

    def test_send_friendship_request_by_username(self):
        response = self.client.post(
            self.url,
            {"addressee_username": self.perceval.username},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        friendship = Friendship.objects.get(
            requester=self.karadoc,
            addressee=self.perceval,
        )
        self.assertEqual(friendship.status, FriendshipStatus.PENDING)
        self.assertEqual(response.data["id"], friendship.id)
        self.assertEqual(response.data["addressee"], self.perceval.id)

        self.assertEqual(
            set(response.data.keys()),
            {"id", "addressee", "status", "created_at"},
        )

    def test_send_request_to_unknown_username(self):
        response = self.client.post(
            self.url,
            {"addressee_username": "UnknownUser"},
            format="json",
        )
        self.assert_validation_failure(response, "addressee_username")
        self.assertFalse(Friendship.objects.exists())

    def test_send_request_to_unknown_id(self):
        response = self.client.post(
            self.url,
            {"addressee": 999999},
            format="json",
        )
        self.assert_validation_failure(response, "addressee")
        self.assertFalse(Friendship.objects.exists())

    def test_send_request_to_yourself(self):
        for data in (
            {"addressee": self.karadoc.id},
            {"addressee_username": self.karadoc.username},
        ):
            with self.subTest(data=data):
                response = self.client.post(
                    self.url,
                    data,
                    format="json",
                )

                self.assert_validation_failure(
                    response,
                    "addressee",
                )
                self.assertFalse(Friendship.objects.exists())

    def test_send_duplicate_request(self):
        self.create_friendship()

        for data in (
            {"addressee": self.perceval.id},
            {"addressee_username": self.perceval.username},
        ):
            with self.subTest(data=data):
                response = self.client.post(
                    self.url,
                    data,
                    format="json",
                )

                self.assert_validation_failure(
                    response,
                    "addressee",
                )
                self.assertEqual(Friendship.objects.count(), 1)

    def test_send_reverse_request(self):
        self.create_friendship(
            requester=self.perceval,
            addressee=self.karadoc,
        )

        response = self.client.post(
            self.url,
            {"addressee_username": self.perceval.username},
            format="json",
        )

        self.assert_validation_failure(response, "addressee")
        self.assertEqual(Friendship.objects.count(), 1)

    def test_send_request_without_addressee(self):
        response = self.client.post(
            self.url,
            {},
            format="json",
        )

        self.assert_validation_failure(
            response,
            "non_field_errors",
        )
        self.assertFalse(Friendship.objects.exists())

    def test_send_request_with_both_identifiers(self):
        response = self.client.post(
            self.url,
            {
                "addressee": self.perceval.id,
                "addressee_username": self.perceval.username,
            },
            format="json",
        )

        self.assert_validation_failure(
            response,
            "non_field_errors",
        )
        self.assertFalse(Friendship.objects.exists())

    def test_send_request_with_invalid_username(self):
        for username in ("", "   ", None):
            with self.subTest(username=username):
                response = self.client.post(
                    self.url,
                    {"addressee_username": username},
                    format="json",
                )

                self.assert_validation_failure(
                    response,
                    "addressee_username",
                )
                self.assertFalse(Friendship.objects.exists())

    def test_send_username_request_without_authentication(self):
        self.client.cookies.pop(settings.JWT_ACCESS_COOKIE, None)

        response = self.client.post(
            self.url,
            {"addressee_username": self.perceval.username},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertFalse(Friendship.objects.exists())

    def test_send_username_request_without_csrf(self):
        client = APIClient(enforce_csrf_checks=True)

        token = AccessToken.for_user(self.karadoc)
        client.cookies[settings.JWT_ACCESS_COOKIE] = str(token)

        response = client.post(
            self.url,
            {"addressee_username": self.perceval.username},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertFalse(Friendship.objects.exists())

    def test_send_username_request_with_valid_csrf(self):
        client = APIClient(enforce_csrf_checks=True)

        token = AccessToken.for_user(self.karadoc)
        client.cookies[settings.JWT_ACCESS_COOKIE] = str(token)

        csrf_response = client.get(reverse("csrf"))

        self.assertEqual(
            csrf_response.status_code,
            status.HTTP_200_OK,
        )

        csrf_token = client.cookies[
            settings.CSRF_COOKIE_NAME
        ].value

        response = client.post(
            self.url,
            {"addressee_username": self.perceval.username},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertTrue(
            Friendship.objects.filter(
                requester=self.karadoc,
                addressee=self.perceval,
                status=FriendshipStatus.PENDING,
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

    def assert_decision_failure(self, response):
        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertEqual(
            response.data,
            {
                "success": False,
                "detail": "Cette invitation n'est plus disponible.",
            },
        )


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

        self.assert_decision_failure(response)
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

        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        response = self.client.post(url)
        self.assert_decision_failure(response)
        self.friendship.refresh_from_db()
        self.assertEqual(self.friendship.status, FriendshipStatus.ACCEPTED)


    def test_cannot_accept_rejected_request(self):
        self.friendship.status = FriendshipStatus.REJECTED
        self.friendship.save()

        url = reverse(
            "friendship-accept",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)
        self.assert_decision_failure(response)
        self.friendship.refresh_from_db()
        self.assertEqual(self.friendship.status, FriendshipStatus.REJECTED)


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


    # a user cannot accept or refuse an invitation intended for someone else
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

        self.assert_decision_failure(response)
        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.PENDING,
        )

    def test_cannot_accept_unknown_request(self):
        url = reverse(
            "friendship-accept",
            kwargs={"id": 424242},
        )

        response = self.client.post(url)

        self.assert_decision_failure(response)
        self.assertEqual(Friendship.objects.count(), 1)


    def test_cannot_accept_cancelled_request(self):
        friendship_id = self.friendship.id
        self.client.force_authenticate(user=self.karadoc)

        delete_url = reverse("friendship-delete", kwargs={"id": friendship_id})

        response = self.client.delete(delete_url)
        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.client.force_authenticate(user=self.perceval)
        url = reverse("friendship-accept", kwargs={"id": friendship_id})

        response = self.client.post(url)
        self.assert_decision_failure(response)
        self.assertFalse(Friendship.objects.filter(id=friendship_id).exists())

    def test_requester_cannot_reject(self):
        self.client.force_authenticate(user=self.karadoc)

        url = reverse(
            "friendship-reject",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assert_decision_failure(response)

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.PENDING,
        )


    def test_cannot_reject_twice(self):
        url = reverse(
            "friendship-reject",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        response = self.client.post(url)
        self.assert_decision_failure(response)

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.REJECTED,
        )

    def test_cannot_reject_accepted_request(self):
        self.friendship.status = FriendshipStatus.ACCEPTED
        self.friendship.save()

        url = reverse(
            "friendship-reject",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assert_decision_failure(response)

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.ACCEPTED,
        )

    def test_cannot_reject_unknown_request(self):
        url = reverse(
            "friendship-reject",
            kwargs={"id": 424242},
        )

        response = self.client.post(url)

        self.assert_decision_failure(response)
        self.assertEqual(Friendship.objects.count(), 1)


    def test_successful_decision_updates_timestamp(self):
        old_timestamp = timezone.now() - timedelta(days=1)

        Friendship.objects.filter(
            id=self.friendship.id,
        ).update(updated_at=old_timestamp)

        url = reverse(
            "friendship-accept",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.friendship.refresh_from_db()

        self.assertGreater(
            self.friendship.updated_at,
            old_timestamp,
        )

    def test_failed_decision_preserves_timestamp(self):
        self.friendship.status = FriendshipStatus.ACCEPTED
        self.friendship.save()
        self.friendship.refresh_from_db()

        old_timestamp = self.friendship.updated_at

        url = reverse(
            "friendship-accept",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assert_decision_failure(response)

        self.friendship.refresh_from_db()

        self.assertEqual(
            self.friendship.updated_at,
            old_timestamp,
        )


    def test_other_user_cannot_reject(self):
        other = User.objects.create_user(
            username="OtherUser",
            email="other@example.com",
            password="TestPassword123!",
        )

        self.client.force_authenticate(user=other)

        url = reverse(
            "friendship-reject",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assert_decision_failure(response)

        self.friendship.refresh_from_db()
        self.assertEqual(self.friendship.status, FriendshipStatus.PENDING)

    def test_cannot_reject_cancelled_request(self):
        friendship_id = self.friendship.id

        self.client.force_authenticate(user=self.karadoc)

        delete_url = reverse(
            "friendship-delete",
            kwargs={"id": friendship_id},
        )

        response = self.client.delete(delete_url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        self.client.force_authenticate(user=self.perceval)
        url = reverse(
            "friendship-reject",
            kwargs={"id": friendship_id},
        )

        response = self.client.post(url)
        self.assert_decision_failure(response)
        self.assertFalse(Friendship.objects.filter(id=friendship_id).exists())

    def test_reject_requires_authentication(self):
        self.client.force_authenticate(user=None)

        url = reverse(
            "friendship-reject",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.PENDING,
        )


    def test_decision_requires_csrf(self):
        client = APIClient(enforce_csrf_checks=True)

        token = AccessToken.for_user(self.perceval)
        client.cookies[settings.JWT_ACCESS_COOKIE] = str(token)

        for decision in ("accept", "reject"):
            with self.subTest(decision=decision):
                url = reverse(
                    f"friendship-{decision}",
                    kwargs={"id": self.friendship.id},
                )

                response = client.post(url)

                self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

                self.friendship.refresh_from_db()
                self.assertEqual(self.friendship.status, FriendshipStatus.PENDING)


@override_settings(USER_STATUS_TIMEOUT=30)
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

    def test_friends_list_returns_online_friend(self):
        now = timezone.now()

        self.perceval.last_seen = now
        self.perceval.save(update_fields=["last_seen"])

        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        with patch(
            "core.models.user.timezone.now",
            return_value=now,
        ):
            response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertIs(response.data[0]["is_online"], True)

    def test_friends_list_returns_offline_friend(self):
        now = timezone.now()

        self.perceval.last_seen = now - timedelta(seconds=60)
        self.perceval.save(update_fields=["last_seen"])

        Friendship.objects.create(
            requester=self.perceval,
            addressee=self.karadoc,
            status=FriendshipStatus.ACCEPTED,
        )

        with patch(
            "core.models.user.timezone.now",
            return_value=now,
        ):
            response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertIs(response.data[0]["is_online"], False)

    def test_friend_without_last_seen_is_offline(self):
        self.assertIsNone(self.perceval.last_seen)

        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertIs(response.data[0]["is_online"], False)

    def test_pending_invitations_do_not_expose_online_status(self):
        self.perceval.last_seen = timezone.now()
        self.perceval.save(update_fields=["last_seen"])

        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.PENDING,
        )

        Friendship.objects.create(
            requester=self.other,
            addressee=self.karadoc,
            status=FriendshipStatus.PENDING,
        )

        for route in ("friendship-sent", "friendship-received"):
            with self.subTest(route=route):
                response = self.client.get(reverse(route))

                self.assertEqual(
                    response.status_code,
                    status.HTTP_200_OK,
                )
                self.assertEqual(len(response.data), 1)
                self.assertNotIn("is_online", response.data[0])
                self.assertNotIn("last_seen", response.data[0])

    def test_friends_list_does_not_generate_n_plus_one_queries(self):
        Friendship.objects.create(
            requester=self.karadoc,
            addressee=self.perceval,
            status=FriendshipStatus.ACCEPTED,
        )

        with self.assertNumQueries(1):
            response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

        # add a second friend
        Friendship.objects.create(
            requester=self.other,
            addressee=self.karadoc,
            status=FriendshipStatus.ACCEPTED,
        )

        with self.assertNumQueries(1): #count the number of SQL queries
            response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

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

    def assert_delete_failure(
        self,
        response,
        detail="Cette demande d'amitié n'est plus disponible.",
    ):
        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertEqual(
            response.data,
            {
                "success": False,
                "detail": detail,
            },
        )


    def test_requester_can_cancel_pending_request(self):
        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            Friendship.objects.filter(id=self.friendship.id).exists()
        )

    def test_addressee_cannot_cancel_pending_request(self):
        self.client.force_authenticate(user=self.perceval)

        response = self.client.delete(self.url)
        self.assert_delete_failure(response)
        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.PENDING,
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

        self.assert_delete_failure(
            response,
            detail="Cette demande a déjà été refusée.",
        )

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.REJECTED,
        )

    def test_delete_requires_authentication(self):
        self.client.force_authenticate(user=None)

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

# TODO:
# a user cannot accept or refuse an invitation intended for someone else
# a BLOCKED relationship cannot be removed through the friendship endpoint (consider BLOCKED)
# a POST or DELETE request with a valid JWT but without CSRF must be refused
# an existing request cannot be recreated in the reverse direction


    # a BLOCKED relationship cannot be removed through the friendship endpoint (consider BLOCKED)
    def test_cannot_delete_blocked_friendship(self):
        self.friendship.status = FriendshipStatus.BLOCKED
        self.friendship.save()

        response = self.client.delete(self.url)

        self.assert_delete_failure(response)

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.BLOCKED,
        )


    def test_cannot_cancel_request_after_rejection(self):
        self.client.force_authenticate(user=self.perceval)

        reject_url = reverse(
            "friendship-reject",
            kwargs={"id": self.friendship.id},
        )

        response = self.client.post(reject_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.client.force_authenticate(user=self.karadoc)

        response = self.client.delete(self.url)

        self.assert_delete_failure(
            response,
            detail="Cette demande a déjà été refusée.",
        )

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.REJECTED,
        )

    def test_addressee_cannot_delete_rejected_request(self):
        self.friendship.status = FriendshipStatus.REJECTED
        self.friendship.save()

        self.client.force_authenticate(user=self.perceval)

        response = self.client.delete(self.url)

        self.assert_delete_failure(response)

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.REJECTED,
        )

    def test_other_user_cannot_delete_friendship(self):
        other = User.objects.create_user(
            username="OtherUser",
            email="other@example.com",
            password="TestPassword123!",
        )

        self.client.force_authenticate(user=other)

        for friendship_status in (
            FriendshipStatus.PENDING,
            FriendshipStatus.ACCEPTED,
            FriendshipStatus.REJECTED,
            FriendshipStatus.BLOCKED,
        ):
            with self.subTest(friendship_status=friendship_status):
                self.friendship.status = friendship_status
                self.friendship.save(update_fields=["status"])

                response = self.client.delete(self.url)

                self.assert_delete_failure(response)

                self.friendship.refresh_from_db()
                self.assertEqual(
                    self.friendship.status,
                    friendship_status,
                )

    def test_cannot_delete_unknown_friendship(self):
        url = reverse(
            "friendship-delete",
            kwargs={"id": 424242},
        )

        response = self.client.delete(url)

        self.assert_delete_failure(response)
        self.assertEqual(Friendship.objects.count(), 1)

    def test_cannot_delete_friendship_twice(self):
        response = self.client.delete(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        response = self.client.delete(self.url)

        self.assert_delete_failure(response)

        self.assertFalse(
            Friendship.objects.filter(
                id=self.friendship.id,
            ).exists()
        )
        
    def test_delete_requires_csrf(self):
        client = APIClient(enforce_csrf_checks=True)

        token = AccessToken.for_user(self.karadoc)
        client.cookies[settings.JWT_ACCESS_COOKIE] = str(token)

        response = client.delete(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.friendship.refresh_from_db()
        self.assertEqual(
            self.friendship.status,
            FriendshipStatus.PENDING,
        )

