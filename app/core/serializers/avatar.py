
from rest_framework import serializers
from PIL import Image


class AvatarUploadSerializer(serializers.Serializer):
    avatar = serializers.ImageField()

    def validate_avatar(self, value):
        # Maximum size: 2 MB
        if value.size > 2 * 1024 * 1024:
            raise serializers.ValidationError(
                "L'image ne doit pas dépasser 2 Mo."
            )

        # Check the format and dimensions
        value.seek(0) # Reset the read cursor to the beginning of the file

        with Image.open(value) as image:
            if image.format not in ("PNG", "JPEG", "WEBP"):
                raise serializers.ValidationError(
                    "Formats autorisés : PNG, JPEG et WebP."
                )

            if image.width > 2048 or image.height > 2048:
                raise serializers.ValidationError(
                    "Dimensions maximales : 2048 x 2048 pixels."
                )

        value.seek(0)
        return value
