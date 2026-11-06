
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from core.models.friendship import Friendship
from core.serializers.friendship import FriendshipRequestSerializer

# createAPIView fait le café tout seul :
# serialize
# execute serializer.is_valid et raise exception
# - appelle save()
# 201 si réussi, 400 si erreur de validation
class FriendshipRequestView(generics.CreateAPIView):
    queryset = Friendship.objects.all()
    serializer_class = FriendshipRequestSerializer
    permission_classes = [IsAuthenticated]
