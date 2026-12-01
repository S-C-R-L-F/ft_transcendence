from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from django.utils import timezone

from core.models import User

class GeneralHeartbeatView(APIView):
    permission_classes=[IsAuthenticated]
    
    def post(self, request):
        User.objects.filter(pk=request.user.pk).update(
            last_seen = timezone.now()
        )    
        return Response(
            status=status.HTTP_204_NO_CONTENT
        )

    