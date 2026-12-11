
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
from django.db import transaction

from django.db.models import Q
from django.utils import timezone

# CreateAPIView handles most of the work automatically:
# serialize
# execute serializer.is_valid et raise exception
# - calls save()
# 201 on success, 400 on validation error
class FriendshipRequestView(generics.CreateAPIView):
    queryset = Friendship.objects.all()
    serializer_class = FriendshipRequestSerializer
    permission_classes = [IsAuthenticated]

    # Override create to return 202 on error or 201 on success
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

    def get_queryset(self): # Filter to the user's own requests
        return Friendship.objects.filter(
            addressee=self.request.user, # Incoming requests
            status=FriendshipStatus.PENDING,
        ).select_related("requester", "addressee")
     # select_related is a built-in Django optimization that avoids extra SQL queries
     # When the serializer reads usernames, retrieve the related users directly

class FriendshipSentView(generics.ListAPIView):
    serializer_class = FriendshipListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Friendship.objects.filter(
            requester=self.request.user, # Outgoing requests
            status=FriendshipStatus.PENDING,
        ).select_related("requester", "addressee")


class FriendshipDecisionView(APIView):
    permission_classes = [IsAuthenticated]
    # The decision parameter depends on the selected path (an extra option passed to view functions)
    def post(self, request, id, decision):
        # Only the recipient can act on a pending request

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
            updated_at=timezone.now(), # Required because this does not go through save()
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


# Delete endpoint used both to cancel a request and remove a friendship
class FriendshipDeleteView(generics.DestroyAPIView):
    permission_classes = [IsAuthenticated]
    lookup_url_kwarg = "id"

    def get_queryset(self): # Deletion depends on the user's role
        user = self.request.user
        return Friendship.objects.filter(
            Q(requester=user) | Q(addressee=user)
        ).select_for_update()

    
    # pending = only the requester is allowed
    # accepted = both users are allowed
    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        friendship = self.get_queryset().filter(
            id=kwargs[self.lookup_url_kwarg]
        ).first()

        if friendship is not None:
            self.check_object_permissions(request, friendship)
            is_requester = friendship.requester_id == request.user.id

            if (
                friendship.status == FriendshipStatus.REJECTED
                and is_requester
            ):
                return Response(
                    {
                        "success": False,
                        "detail": "Cette demande a déjà été refusée.",
                    },
                    status=status.HTTP_202_ACCEPTED,
                )

            if (
                friendship.status == FriendshipStatus.ACCEPTED
                or (
                    friendship.status == FriendshipStatus.PENDING
                    and is_requester
                )
            ):
                self.perform_destroy(friendship)
                return Response(status=status.HTTP_204_NO_CONTENT)

        return Response(
            {
                "success": False,
                "detail": "Cette demande d'amitié n'est plus disponible.",
            },
            status=status.HTTP_202_ACCEPTED,
        )


class FriendshipFriendsView(generics.ListAPIView):
    serializer_class = FriendshipFriendsSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        return Friendship.objects.filter(
            Q(requester=user) | Q(addressee=user),
            status=FriendshipStatus.ACCEPTED,
        ).select_related("requester", "addressee")
