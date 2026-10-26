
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