# POST /api/friendships/
# Content-Type: application/json


from django.db.models import Q
from rest_framework import serializers

from core.models.friendship import Friendship, FriendshipStatus

# valider et créer une invitation
class FriendshipRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = Friendship
        fields = ["id", "addressee", "status", "created_at"]
        read_only_fields = ["id", "status", "created_at"]

    def validate_addressee(self, value):
        requester = self.context["request"].user

        # demande à soi-même rejetée
        if requester == value:
            raise serializers.ValidationError(
                "Vous ne pouvez pas vous ajouter vous-même."
            )

        # relation existe déjà dans un sens ou dans l'autre ?
        if Friendship.objects.filter(
            Q(requester=requester, addressee=value)
            | Q(requester=value, addressee=requester)
            # Q recherche une relation, on doit chercher toto-tata et tata-toto qui sont considérées comme 2 liaisons distinctes par django.
        ).exists():
            raise serializers.ValidationError(
                "Demande d'ajout déjà faite."
            )

        return value

    def create(self, validated_data):
        return Friendship.objects.create(
            requester=self.context["request"].user,
            addressee=validated_data["addressee"],
            status=FriendshipStatus.PENDING,
        )


# fournit les informations pour afficher les invitations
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
