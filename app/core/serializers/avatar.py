
from rest_framework import serializers
from PIL import Image

# Serializer pour la gestion de l'upload d'avatar, incluant la validation de la taille, du format et des dimensions de l'image.

class AvatarUploadSerializer(serializers.Serializer):
    avatar = serializers.ImageField()

    def validate_avatar(self, value):
        # taille max : 2 mo
        if value.size > 2 * 1024 * 1024:
            raise serializers.ValidationError(
                "L'image ne doit pas dépasser 2 Mo."
            )

        # check format et les dimensions
        value.seek(0) # replace le curseur de lecture au début du fichier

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
