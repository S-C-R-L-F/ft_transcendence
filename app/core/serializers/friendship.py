# POST /api/friendships/
# Content-Type: application/json


from django.db.models import Q
from rest_framework import serializers

from core.models.friendship import Friendship, FriendshipStatus
from core.models.user import User

# Validate and create a friend request
class FriendshipRequestSerializer(serializers.ModelSerializer):
    addressee = serializers.PrimaryKeyRelatedField(
        queryset = User.objects.all(),
        required = False,
    )
    addressee_username = serializers.CharField(
        write_only = True,
        required = False,
    )

    class Meta:
        model = Friendship
        fields = ["id", "addressee", "addressee_username", "status", "created_at"]
        read_only_fields = ["id", "status", "created_at"]

    def validate(self, attrs):
        addressee = attrs.get("addressee")
        username = attrs.get("addressee_username")
        if addressee is not None and username is not None:
            raise serializers.ValidationError("Renseignez soit addressee, soit addressee_username.")
        if addressee is None and username is None:
            raise serializers.ValidationError("Vous devez renseigner un destinataire.")
        if username is not None:
            addressee=User.objects.filter(username__iexact=username).first()
            if addressee is None:
                raise serializers.ValidationError({"addressee_username": "Utilisateur introuvable."})
        requester = self.context["request"].user
        if requester == addressee:
            raise serializers.ValidationError({"addressee":"Vous ne pouvez pas vous ajouter vous-même."})
        if Friendship.objects.filter(
            Q(requester=requester, addressee=addressee) | Q(requester=addressee, addressee=requester)
        ).exists():
            raise serializers.ValidationError({"addressee": "Demande d'ajout déjà faite."})
        attrs["addressee"]= addressee
        attrs.pop("addressee_username", None)
        # print(attrs["addressee"])
        return attrs


    def create(self, validated_data):
        return Friendship.objects.create(
            requester=self.context["request"].user,
            addressee=validated_data["addressee"],
            status=FriendshipStatus.PENDING,
        )


# Provides the information needed to display friend requests
class FriendshipListSerializer(serializers.ModelSerializer):
    requester_username = serializers.CharField(
        source="requester.username",
        read_only=True,
    )
    addressee_username = serializers.CharField(
        source="addressee.username",
        read_only=True,
    )

    class Meta:
        model = Friendship
        fields = [
            "id",
            "requester",
            "requester_username",
            "addressee",
            "addressee_username",
            "status",
            "created_at",
        ]


class FriendshipFriendsSerializer(FriendshipListSerializer):
    is_online = serializers.SerializerMethodField()

    class Meta(FriendshipListSerializer.Meta):
        fields = FriendshipListSerializer.Meta.fields + [
            "is_online",
        ]

    def get_is_online(self, obj):
        user = self.context["request"].user

        if obj.requester_id == user.pk:
            return obj.addressee.is_online
        return obj.requester.is_online