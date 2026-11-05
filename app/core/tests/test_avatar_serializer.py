
from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase
from PIL import Image

from core.serializers.avatar import AvatarUploadSerializer


class AvatarUploadSerializerTests(SimpleTestCase):

    def test_valid_png(self):
        buffer = BytesIO()# créer une image en mémoire
        Image.new("RGB", (64, 64)).save(buffer, format="PNG")

        file = SimpleUploadedFile(
            "avatar.png",
            buffer.getvalue(),
            content_type="image/png",
        )

        serializer = AvatarUploadSerializer(data={"avatar": file})

        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_missing_avatar(self):
        serializer = AvatarUploadSerializer(data={})

        self.assertFalse(serializer.is_valid())
        self.assertIn("avatar", serializer.errors)

    def test_invalid_image(self):
        file = SimpleUploadedFile(
            "avatar.png",
            b"ceci n'est pas une image",
            content_type="image/png",
        )

        serializer = AvatarUploadSerializer(data={"avatar": file})

        self.assertFalse(serializer.is_valid())
        self.assertIn("avatar", serializer.errors)
