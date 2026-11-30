import logging

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from rest_framework.parsers import MultiPartParser
from core.models.user import User
from core.serializers.profile import (
    UserProfileSerializer,
    CurrentUserSerializer,
    UserProfileUpdateSerializer,
)
from core.serializers.avatar import AvatarUploadSerializer
from core.utils.avatar import get_avatar_url

from pathlib import PurePosixPath
from urllib.parse import quote
from uuid import uuid4
from PIL import Image

from django.http import (
    HttpResponse,
    Http404,
)
from django.shortcuts import get_object_or_404
from django.urls import reverse

import logging

# permet de répondre automatiquement à une requete GET en chechant un user par son id
# consultation du profil public d'un user
class UserProfileView(generics.RetrieveAPIView):
    queryset = User.objects.all()
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"
    def retrieve(self, request, *args, **kwargs):
        try:
            user = self.get_object()
        except Http404:
            return Response (
                {
                    "success": False,
                    "detail": "Utilisateur introuvable.",
                },
                status=status.HTTP_202_ACCEPTED,
            )
        serializer = self.get_serializer(user)
        return Response (
            serializer.data,
            status=status.HTTP_200_OK,
        )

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

    def retrieve(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = self.get_serializer(user)
        return Response(
            {
                "success": True,
                "user": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    def partial_update(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = UserProfileUpdateSerializer(
            user,
            data=request.data,
            partial=True,
        )
        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "detail": "Les données du profil sont invalides.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_202_ACCEPTED,
            )

        serializer.save()
        response_serializer = CurrentUserSerializer(
            user,
            context=self.get_serializer_context(),
        )
        return Response(
            {
                "success": True,
                "detail": "Profil mis à jour.",
                "user": response_serializer.data,
            },
            status=status.HTTP_200_OK,
        )


class UserAvatarView(APIView):
    permission_classes = [IsAuthenticated]

    def avatar_not_found(seld):
        return Response(
            {
                "success": False,
                "detail": "Avatar introuvable.",
            },
            status=status.HTTP_202_ACCEPTED,
        )

    def get(self, request, id):
        # print("[DEBUG AVATAR 01] UserAvatarView.get()", flush=True)
        # print(f"[DEBUG AVATAR 02] ID : {id}", flush=True)

        try:
            # récupère le joueur dont on souhaite consulter l'avatar
            user = get_object_or_404(User, pk=id)
        except Http404:
            return Response(
                {
                    "success": False,
                    "detail": "Utilisateur introuvable",
                },
                status=status.HTTP_202_ACCEPTED,
            )
        # print("[DEBUG AVATAR 03] user trouvé", flush=True)

        if not user.avatar:
            # print("[DEBUG AVATAR] Aucun avatar enregistré", flush=True)
            # return HttpResponse(status=404)
            return self.avatar_not_found()

        # print(f"[DEBUG AVATAR 04] Avatar : {user.avatar.name}", flush=True)
        # on autorise uniquement les fichiers du dossier avatars/
        avatar_path = PurePosixPath(user.avatar.name)
        # print(f"[DEBUG AVATAR 05] Path : {avatar_path}", flush=True)

        content_types = {
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".webp": "image/webp",
        }

        extension = avatar_path.suffix.lower()
        # print(f"[DEBUG AVATAR 06] Extension : {extension}", flush=True)

        if (
            avatar_path.is_absolute()
            or ".." in avatar_path.parts
            or not user.avatar.name.startswith("avatars/")
            or extension not in content_types
        ):
            # print("[DEBUG AVATAR] chemin OU extension invalide", flush=True)
            # return HttpResponse(status=404)
            return self.avatar_not_found()
        # print("[DEBUG AVATAR 07] chemin et extension VALIDES", flush=True)

        # vérifie que le fichier existe réellement dans le volume
        if not user.avatar.storage.exists(user.avatar.name):
            # return HttpResponse(status=404)
            return self.avatar_not_found()

        # django autorise l'accès, nginx transmettra le fichier
        response = HttpResponse(
            status=200,
            content_type=content_types[extension],
            )

        response["X-Accel-Redirect"] = (
            "/_protected_media/" + quote(user.avatar.name, safe="/")
        )
        response["Cache-Control"] = "private, no-store"
        return response


logger = logging.getLogger(__name__)
# permet de conserver trace de l'erreur dans les logs server

class CurrentUserAvatarView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser] # lit les fichiers envoyés en multipart/form-data

    def put(self, request):
        serializer = AvatarUploadSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "detail": "Le fichier avatar est invalide.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_202_ACCEPTED,
            )
        user = request.user
        image = serializer.validated_data["avatar"]

        # if user.avatar:
        #     return Response(
        #         {"detail": "Un avatar existe déjà."},
        #         status=status.HTTP_409_CONFLICT,
        #     )

        #vérification de l'extension du fichier
        image.seek(0)
        with Image.open(image) as img:
            extension = {
                "PNG": ".png",
                "JPEG": ".jpg",
                "WEBP": ".webp",
            }[img.format]

            # logger.debug(
            #     "Avatar : format = %s, width=%s, height=%s, size=%s bytes",
            #     img.format,
            #     img.width,
            #     img.height,
            #     img.size,
            # )
        image.seek(0)

        filename = f"{uuid4().hex}{extension}" #génère un nom unique

        # conserver l'ancien avant modification, enregistrer nouveau si pas d'erreur puis delete ancien
        old_avatar = user.avatar.name if user.avatar else None
        storage = user.avatar.storage

        user.avatar.save(filename, image, save=False) # save = false : on prend la main pour save en bdd manuellement
        new_avatar = user.avatar.name

        # try catch sur màj avatar
        try:
            user.save(update_fields=["avatar"]) # quand màj partielle, utiliser update_fields
        except Exception:
            # echec bdd, clean du nouveau fichier
            user.avatar.name = old_avatar or ""
            try:
                storage.delete(new_avatar)
            except Exception:
                logger.exception(
                    "catch : erreur sur le cleanup de l'avatar %s",
                    new_avatar,
                )
            raise

        # suppression ancien fichier
        if old_avatar and old_avatar != new_avatar:
            path = PurePosixPath(old_avatar)

            #delete dans /avatars uniquement, vérification du path
            if (
                not path.is_absolute()
                and ".." not in path.parts
                and old_avatar.startswith("avatars/")
            ):
                try:
                    storage.delete(old_avatar)
                except Exception:
                    logger.exception(
                        "impossible de supprimer l'ancien avatar %s",
                        old_avatar,
                    )

        return Response(
            {
                "success": True,
                "detail": "Avatar mis à jour.",
                "avatar": get_avatar_url(user),
                # "avatar-url": user.avatar.url,
            },
            status=status.HTTP_200_OK,
        )
    
    def delete(self, request):
        user = request.user

        if not user.avatar:
            return Response(
                {
                    "success": True,
                    "detail": "Avatar supprimé."
                },
                status=status.HTTP_200_OK,
            )

        old_avatar = user.avatar.name
        storage = user.avatar.storage

        user.avatar = ""

        try:
            user.save(update_fields=["avatar"])
        except Exception:
            user.avatar = old_avatar
            raise

        path = PurePosixPath(old_avatar)

        if (
            not path.is_absolute()
            and ".." not in path.parts
            and old_avatar.startswith("avatars/")
        ):
            try:
                storage.delete(old_avatar)
            except Exception:
                logger.exception(
                    "Impossible de supprimer l'avatar %s",
                    old_avatar,
                )

        return Response(
            {
                "success": True,
                "detail": "Avatar supprimé.",
            },
            status=status.HTTP_200_OK,
        )

# ajout d'un username name check pour retourner le username et l'id necessaire pour ajouter un nom d'utilisateur en ami
# GET /api/users/lookup/?username=alex
# class UserLookupView(APIView):
#     permission_classes = [IsAuthenticated]

#     def get(self, request):
#         username = request.query_params.get("username", "").strip()
#         if not username:
#             return Response(
#                 {"detail": "Username is required."},
#                 status=status.HTTP_202_ACCEPTED,
#             )

#         user = User.objects.filter(username=username).first()
#         if user is None:
#             return Response(
#                 { "success": false,
#                     "detail": "User not found."},
#                 status=status.HTTP_202_ACCEPTED,
#                 # CODE d'erreur mais remplacé en 202
#             )

#         return Response(
#             {"id": user.id, "username": user.username},
#             status=status.HTTP_200_OK,
#         )
    