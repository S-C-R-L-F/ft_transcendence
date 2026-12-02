from datetime import timedelta, time, datetime

from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.models import LoginActivity
from core.serializers.analytics import LoginActivityQuerySerializer


class LoginActivityView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        params = {}

        if "from" in request.query_params:
            params["from_date"] = request.query_params["from"]

        if "to" in request.query_params:
            params["to_date"] = request.query_params["to"]

        serializer = LoginActivityQuerySerializer(data=params)

        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "errors": serializer.errors,
                    "detail": "La période sélectionnée est invalide.",
                },
                status=status.HTTP_202_ACCEPTED,
            )
        today = timezone.localdate()
        account_created_at = timezone.localdate(request.user.created_at)

        from_date = serializer.validated_data.get(
            "from_date",
            account_created_at,
        )
        to_date = serializer.validated_data.get(
            "to_date",
            today,
        )

        # vérification de la période après application des valeurs par défaut
        if (
            from_date > to_date
            or from_date < account_created_at
            or to_date > today
        ):
            return Response(
                {
                    "success": False,
                    "detail": "La période sélectionnée est invalide.",
                },
                status=status.HTTP_202_ACCEPTED,
            )

        # conversion des dates en timestamps pour exploiter l'index
        start = timezone.make_aware(
            datetime.combine(from_date, time.min)
        )

        end = timezone.make_aware(
            datetime.combine(to_date + timedelta(days=1), time.min)
        )

        # récupération du nombre de connexions par jour
        activity = (
            LoginActivity.objects.filter(
                user=request.user,
                created_at__gte=start,
                created_at__lt=end,
            )
            .annotate(date=TruncDate("created_at"))
            .values("date")
            .annotate(logins=Count("id"))
            .order_by("date")
        )

        logins_by_date = {
            entry["date"]: entry["logins"]
            for entry in activity
        }

        # ajout des journées sans connexion
        activity_over_time = []
        current_date = from_date

        while current_date <= to_date:
            activity_over_time.append(
                {
                    "date": current_date.isoformat(),
                    "logins": logins_by_date.get(current_date, 0),
                }
            )
            current_date += timedelta(days=1)

        return Response(
            {
                "success": True,
                "summary": {
                    "total_logins": sum(logins_by_date.values()),
                    "active_days": len(logins_by_date),
                },
                "activity_over_time": activity_over_time,
            },
            status=status.HTTP_200_OK,
        )