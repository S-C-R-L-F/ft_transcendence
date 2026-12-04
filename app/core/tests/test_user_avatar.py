
from tempfile import TemporaryDirectory

from django.conf import settings
from django.core.files.base import ContentFile
from django.test import override_settings
from django.urls import reverse

from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from core.models.user import User


class UserAvatarTests(APITestCase):

    def setUp(self):
        self.media_dir = TemporaryDirectory()
        self.addCleanup(self.media_dir.cleanup)

        media_settings = override_settings(
            MEDIA_ROOT=self.media_dir.name
        )
        media_settings.enable()
        self.addCleanup(media_settings.disable)

        self.user = User.objects.create_user(
            username="Toto",
            email="toto@example.com",
            password="Password123!",
        )

        self.other_user = User.objects.create_user(
            username="AutreUser",
            email="autre@example.com",
            password="Password123!",
        )

        self.url = reverse(
            "user-avatar",
            kwargs={"id": self.user.id},
        )

    def authenticate(self):
        token = RefreshToken.for_user(self.other_user)
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(
            token.access_token
        )

    def create_avatar(self):
        self.user.avatar.save(
            "test.png",
            ContentFile(b"test image"),
            save=True,
        )

    def test_avatar_requires_authentication(self):
        self.create_avatar()

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 401)

    def test_avatar_without_file_returns_202(self):
        self.authenticate()

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])
        self.assertIn("detail", response.data)
        self.assertNotIn("X-Accel-Redirect", response.headers)

    def test_unknown_user_returns_202(self):
        self.authenticate()

        response = self.client.get(
            reverse("user-avatar", kwargs={"id": 999999})
        )

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])
        self.assertIn("detail", response.data)
        self.assertNotIn("X-Accel-Redirect", response.headers)

    def test_avatar_returns_internal_redirect(self):
        self.create_avatar()
        self.authenticate()

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response["X-Accel-Redirect"],
            "/_protected_media/" + self.user.avatar.name,
        )
        self.assertEqual(
            response["Cache-Control"],
            "private, no-store",
        )

    def test_missing_physical_file_returns_202(self):
        self.create_avatar()
        self.authenticate()

        self.user.avatar.storage.delete(self.user.avatar.name)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])
        self.assertIn("detail", response.data)
        self.assertNotIn("X-Accel-Redirect", response.headers)

    def test_invalid_avatar_path_returns_202(self):
        self.authenticate()

        self.user.avatar = "documents/private.png"
        self.user.save(update_fields=["avatar"])

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["success"])
        self.assertIn("detail", response.data)
        self.assertNotIn("X-Accel-Redirect", response.headers)


    def test_profile_returns_private_avatar_url(self):
        self.create_avatar()
        self.authenticate()

        response = self.client.get(
            reverse("user-profile", kwargs={"id": self.user.id})
        )
        expected_url = f"{self.url}?v=test.png"
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["avatar"], expected_url)

    def test_profile_without_avatar_returns_null(self):
        self.authenticate()

        response = self.client.get(
            reverse("user-profile", kwargs={"id": self.user.id})
        )

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.data["avatar"])

    def test_avatar_content_type(self):
        self.authenticate()

        content_types = {
            "test.png": "image/png",
            "test.jpg": "image/jpeg",
            "test.jpeg": "image/jpeg",
            "test.webp": "image/webp",
        }
        for filename, expected_content_type in content_types.items():
            with self.subTest(filename=filename):
                self.user.avatar.save(filename, ContentFile(b"test-avatar"), save=True)
                response = self.client.get(self.url)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response["Content-Type"], expected_content_type)