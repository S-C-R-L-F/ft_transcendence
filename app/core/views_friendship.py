
from rest_framework import (
    generics,
    status,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.models.friendship import Friendship, FriendshipStatus
from core.serializers.friendship import (
    FriendshipRequestSerializer,
    FriendshipListSerializer,
    FriendshipFriendsSerializer,
)

from django.db.models import Q
from django.utils import timezone

# createAPIView fait le café tout seul :
# serialize
# execute serializer.is_valid et raise exception
# - appelle save()
# 201 si réussi, 400 si erreur de validation
class FriendshipRequestView(generics.CreateAPIView):
    queryset = Friendship.objects.all()
    serializer_class = FriendshipRequestSerializer
    permission_classes = [IsAuthenticated]

    #overload de create pour avoir la 202 si erreur, ou 201 si success
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "detail": "La demande d'amitié est invalide.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_202_ACCEPTED,
            )

        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
            headers=headers,
        )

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

        if decision == "accept":
            new_status = FriendshipStatus.ACCEPTED
            message = "Demande d'amitié acceptée."
        else:
            new_status = FriendshipStatus.REJECTED
            message = "Demande d'amitié refusée."

        to_update = Friendship.objects.filter(
            id=id,
            addressee=request.user,
            status=FriendshipStatus.PENDING,
        )

        updated = to_update.update(
            status=new_status,
            updated_at=timezone.now(), #obligé parce que du coup on passe pas par save()
        )
        # friendship.save(update_fields=["status", "updated_at"])

        if updated == 0:
            return Response(
                {
                    "success": False,
                    "detail" : "Cette invitation n'est plus disponible.",
                },
                status=status.HTTP_202_ACCEPTED,
            )

        return Response(
            {"detail": message},
            status=status.HTTP_200_OK,
        )


# endpoint delete pour à la fois cancel une request et supprimer une friendship
class FriendshipDeleteView(generics.DestroyAPIView):
    permission_classes = [IsAuthenticated]
    # queryset = Friendship.objects.all()
    lookup_url_kwarg = "id"

    def get_queryset(self): #la suppression dépend du rôle du user
        user = self.request.user
        # pending = uniquement requester autorisé
        # accepted = les 2 sont autorisés
        pending_sent = Q(
            requester=user,
            status=FriendshipStatus.PENDING,
        )

        accepted = Q(
            status=FriendshipStatus.ACCEPTED,
        ) & (
            Q(requester=user) | Q(addressee=user)
        )

        return Friendship.objects.filter(pending_sent | accepted)

class FriendshipFriendsView(generics.ListAPIView):
    serializer_class = FriendshipFriendsSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        return Friendship.objects.filter(
            Q(requester=user) | Q(addressee=user),
            status=FriendshipStatus.ACCEPTED,
        ).select_related("requester", "addressee")
