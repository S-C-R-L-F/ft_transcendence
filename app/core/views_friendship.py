
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from core.models.friendship import Friendship, FriendshipStatus
from core.serializers.friendship import FriendshipRequestSerializer, FriendshipListSerializer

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
