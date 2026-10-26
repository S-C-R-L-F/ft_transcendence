
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from core.models.user import User
from core.serializers.profile import (
    UserProfileSerializer,
    CurrentUserSerializer,
)

# permet d erépondre automatiquement à une requete GET en chechant un user par son id
class UserProfileView(generics.RetrieveAPIView):
    queryset = User.objects.all()
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"


# return 200 si ok, 404 si not found, et 401 unauthorized ou 403 forbidden selon DRF

class CurrentProfileView(generics.RetrieveAPIView):
    queryset = User.objects.all()
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"

class CurrentUserView(generics.RetrieveAPIView):
    serializer_class = CurrentUserSerializer
    permission_classes = [IsAuthenticated]
    def get_object(self):
        return self.request.user
