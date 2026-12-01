from django.shortcuts import get_object_or_404

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.models import User
from core.services.statistics import (
    get_user_statistics,
    get_user_match_history,
    get_leaderboard,
)


class UserStatisticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        user = User.objects.filter(pk=id).first()

        if user is None:
            return Response(
                {
                    "success": False,
                    "detail": "Utilisateur introuvable.",
                },
                status=status.HTTP_202_ACCEPTED,
            )

        return Response(
            get_user_statistics(user),
            status=status.HTTP_200_OK,
        )

class UserMatchHistoryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        user = User.objects.filter(pk=id).first()

        if user is None:
            return Response(
                {
                    "success": False,
                    "detail": "Utilisateur introuvable.",
                },
                status=status.HTTP_202_ACCEPTED,
            )

        return Response(
            get_user_match_history(user),
            status=status.HTTP_200_OK,
        )

class LeaderboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            get_leaderboard(),
            status=status.HTTP_200_OK,
        )