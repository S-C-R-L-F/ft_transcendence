from rest_framework import serializers
from core.utils.avatar import get_avatar_url

from core.models.user import User
from core.serializers.fields import username_field


# Serializer pour le profil public d'un utilisateur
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
        return get_avatar_url(obj)

# Serializer pour le profil de l'utilisateur courant, incluant l'email
class CurrentUserSerializer(UserProfileSerializer):
    class Meta(UserProfileSerializer.Meta):
        fields = UserProfileSerializer.Meta.fields + [
            "email", #comme ça on évite de dupliquer les fiels et on facilite la gestion des informations
        ]

#  Serializer pour la mise à jour du profil de l'utilisateur courant
class UserProfileUpdateSerializer(serializers.ModelSerializer):
    username = username_field()
    current_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )
    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "current_password",
        ]
        extra_kwargs = {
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
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exclude(
            pk=self.instance.pk
        ).exists():
            raise serializers.ValidationError(
                "Cette adresse email est déjà utilisée."
            )

        return value


    
    def validate_current_password(self, value):
        user = self.instance
        if not user.check_password(value):
            raise serializers.ValidationError(
                "Le mot de passe actuel est incorrect."
            )
        return value


    def validate(self, attrs):
        if "username" in attrs or "email" in attrs:
            if "current_password" not in attrs:
                raise serializers.ValidationError({"current_password":"Le mot de passe actuel est obligatoire."})
        return attrs

    def update(self, instance, validated_data):
        validated_data.pop("current_password", None)
        return super().update(instance, validated_data)