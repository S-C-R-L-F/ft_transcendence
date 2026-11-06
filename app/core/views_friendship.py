
from rest_framework import (
    generics,
    status,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.models.friendship import Friendship, FriendshipStatus
from core.serializers.friendship import FriendshipRequestSerializer, FriendshipListSerializer

from django.shortcuts import get_object_or_404


# createAPIView fait le café tout seul :
# serialize
# execute serializer.is_valid et raise exception
# - appelle save()
# 201 si réussi, 400 si erreur de validation
class FriendshipRequestView(generics.CreateAPIView):
    queryset = Friendship.objects.all()
    serializer_class = FriendshipRequestSerializer
    permission_classes = [IsAuthenticated]

class FriendshipReceivedView(generics.ListAPIView):
    serializer_class = FriendshipListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):#filtre sur ses propres invitations
        return Friendship.objects.filter(
            addressee=self.request.user,#demandes reçues
            status=FriendshipStatus.PENDING,
        ).select_related("requester", "addressee")
     # select related = optimisation native de django, évite requetes sql supplémentaires
     # ici pour quand le serializer lit les username, on récupère directement les utilisateurs associés avec la relation

class FriendshipSentView(generics.ListAPIView):
    serializer_class = FriendshipListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Friendship.objects.filter(
            requester=self.request.user,#demandes envoyées
            status=FriendshipStatus.PENDING,
        ).select_related("requester", "addressee")


class FriendshipDecisionView(APIView):
    permission_classes = [IsAuthenticated]
    #parameter decision en fonction du path choisi (passing extra option to view functions)
    def post(self, request, id, decision):
        # le destinataire uniquement peut traiter une demande en attente
        friendship = get_object_or_404(
            Friendship,
            id=id,
            addressee=request.user,
            status=FriendshipStatus.PENDING,
        )

        if decision == "accept":
            friendship.status = FriendshipStatus.ACCEPTED
            message = "Demande d'amitié acceptée."
        else:
            friendship.status = FriendshipStatus.REJECTED
            message = "Demande d'amitié refusée."

        friendship.save(update_fields=["status", "updated_at"])

        return Response(
            {"detail": message},
            status=status.HTTP_200_OK,
        )
