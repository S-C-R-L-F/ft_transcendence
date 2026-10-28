
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.models.user import User
from core.serializers.profile import (
    UserProfileSerializer,
    CurrentUserSerializer,
    UserProfileUpdateSerializer,
)

from pathlib import PurePosixPath
from urllib.parse import quote

from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView

# permet d erépondre automatiquement à une requete GET en chechant un user par son id
# consultation du profil public d'un user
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

#consultation et update de son propre compte
class CurrentUserView(generics.RetrieveUpdateAPIView):
    serializer_class = CurrentUserSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        user = self.request.user
        self.check_object_permissions(self.request, user)
        return user

    def partial_update(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = UserProfileUpdateSerializer(
            user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        response_serializer = CurrentUserSerializer(
            user,
            context=self.get_serializer_context(),
        )
        return Response(response_serializer.data)


class UserAvatarView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        # récupère le joueur dont on souhaite consulter l'avatar
        user = get_object_or_404(User, pk=id)

        if not user.avatar:
            return HttpResponse(status=404)

        # on autorise uniquement les fichiers du dossier avatars/
        avatar_path = PurePosixPath(user.avatar.name)

        if (
            avatar_path.is_absolute()
            or ".." in avatar_path.parts
            or not user.avatar.name.startswith("avatars/")
            or avatar_path.suffix.lower()
            not in {".png", ".jpg", ".jpeg", ".webp"}
        ):
            return HttpResponse(status=404)

        # vérifie que le fichier existe réellement dans le volume
        if not user.avatar.storage.exists(user.avatar.name):
            return HttpResponse(status=404)

        # django autorise l'accès, nginx transmettra le fichier
        response = HttpResponse(status=200)
        response["X-Accel-Redirect"] = (
            "/_protected_media/"
            + quote(user.avatar.name, safe="/")
        )
        response["X-Content-Type-Options"] = "nosniff"
        response["Cache-Control"] = "private, no-store"

        return response
