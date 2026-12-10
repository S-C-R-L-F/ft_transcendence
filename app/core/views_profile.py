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

# Automatically handles a GET request by looking up a user by ID
# View a user's public profile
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

# Return 200 on success, 404 if not found, and 401 unauthorized or 403 forbidden, depending on DRF

class CurrentProfileView(generics.RetrieveAPIView):
    queryset = User.objects.all()
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"

# View and update your own account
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
            # Retrieve the player whose avatar is being requested
            user = get_object_or_404(User, pk=id)
        except Http404:
            return Response(
                {
                    "success": False,
                    "detail": "Utilisateur introuvable",
                },
                status=status.HTTP_202_ACCEPTED,
            )
        # print("[DEBUG AVATAR 03] user found", flush=True)

        if not user.avatar:
            # print("[DEBUG AVATAR] No avatar saved", flush=True)
            # return HttpResponse(status=404)
            return self.avatar_not_found()

        # print(f"[DEBUG AVATAR 04] Avatar : {user.avatar.name}", flush=True)
        # Allow files from the avatars/ directory only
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
            # print("[DEBUG AVATAR] invalid path OR extension", flush=True)
            # return HttpResponse(status=404)
            return self.avatar_not_found()
        # print("[DEBUG AVATAR 07] path and extension are VALID", flush=True)

        # Check that the file actually exists in the volume
        if not user.avatar.storage.exists(user.avatar.name):
            # return HttpResponse(status=404)
            return self.avatar_not_found()

        # Django authorizes access; Nginx will serve the file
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
# Keep a record of the error in the server logs

class CurrentUserAvatarView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser] # Reads files sent as multipart/form-data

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
        #         {"detail": "An avatar already exists."},
        #         status=status.HTTP_409_CONFLICT,
        #     )

        # Check the file extension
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

        filename = f"{uuid4().hex}{extension}" # Generate a unique name

        # Keep the old file until the new one is saved successfully, then delete the old file
        old_avatar = user.avatar.name if user.avatar else None
        storage = user.avatar.storage

        user.avatar.save(filename, image, save=False) # save=False: save to the database manually
        new_avatar = user.avatar.name

        # Try/catch around the avatar update
        try:
            user.save(update_fields=["avatar"]) # Use update_fields for a partial update
        except Exception:
            # Database failure: clean up the new file
            user.avatar.name = old_avatar or ""
            try:
                storage.delete(new_avatar)
            except Exception:
                logger.exception(
                    "catch : erreur sur le cleanup de l'avatar %s",
                    new_avatar,
                )
            raise

        # Delete the old file
        if old_avatar and old_avatar != new_avatar:
            path = PurePosixPath(old_avatar)

            # Delete only within /avatars, after verifying the path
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
    