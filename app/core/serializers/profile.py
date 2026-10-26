
from django.conf import settings
from rest_framework import serializers

from core.models.user import User


class UserProfileSerializer(serializers.ModelSerializer):
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "avatar",
            "date_joined",
        ]
        read_only_fields = fields

    def get_avatar(self, obj):
        if obj.avatar:
            return obj.avatar

        # return f"{settings.STATIC_URL}images/default-avatar.png"
        return None # voir par la suite gestion images, containre à part, stockage en dur, etc etc pareil pour upload, protection check img etc
        #mais pour l'instant pas d'avatar, on return null

class CurrentUserSerializer(UserProfileSerializer):
    class Meta(UserProfileSerializer.Meta):
        fields = UserProfileSerializer.Meta.fields + [
            "email", #comme ça on évite de dupliquer les fiels et on facilite la gestion des informations
        ]


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "username",
            "email",
        ]
        extra_kwargs = {
            "username": {"validators": []},
            "email": {"validators": []},
        }

    def validate_username(self, value):
        # exclut le user actuel de la recherche des doublons
        if User.objects.filter(username__iexact=value).exclude(
            pk=self.instance.pk
        ).exists():
            raise serializers.ValidationError(
                "Ce nom d'utilisateur est déjà utilisé."
            )

        return value

    def validate_email(self, value):
        # même logique pour l'adresse email
        if User.objects.filter(email__iexact=value).exclude(
            pk=self.instance.pk
        ).exists():
            raise serializers.ValidationError(
                "Cette adresse email est déjà utilisée."
            )

        return value
