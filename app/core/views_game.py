# IsAuthenticated pour garantir que 
# seuls les users connectés peuvent accéder aux endpoints
# réutilisation du auth jwt en cookie 

from django.core.exceptions import (
    ValidationError as DjangoValidationError,
    PermissionDenied as DjangoPermissionDenied
)
from django.db.models import Q

from rest_framework import status
from rest_framework.exceptions import (
    ValidationError,
    NotFound,
)
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView


from core.models import (
    Party,
    GameSession,
)
from core.serializers.party import PartySerializer
from core.services.party import (
    join_matchmaking,
    cancel_matchmaking,
    leave_party,
    update_player_presence,
    request_rematch,
)
from core.serializers.game_session import GameMoveSerializer
from core.services.game_session import play_move
from core.services.tic_tac_toe import InvalidGameMove

class MatchmakingJoinView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            party = join_matchmaking(request.user)#aucun user donné depuis le frontend, on récupère le user django authentifié
        except DjangoValidationError as exc:
            #raise ValidationError(exc.messages) # conversion en ValidationError DRF, django sait transformer ses propres exceptions en responses http400
            return Response(
                {
                    "success": False,
                    "detail": exc.messages[0],
                },
                status=status.HTTP_202_ACCEPTED,
            )
        except TimeoutError:
            return Response(
                {"detail": "Matchmaking occupé. Réessayez."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        serializer = PartySerializer(party)

        #200 si OK pour matchmaking
        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


class PartyDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        # on empêche un user extérieur de consulter le lobby d'autres joueurs
        party = get_object_or_404(
            Party.objects.select_related(
                "player_1",
                "player_2",
            ).filter(
                Q(player_1=request.user)
                | Q(player_2=request.user)
            ),
            pk=pk,
        )

        serializer = PartySerializer(party)

        return Response(serializer.data)


class GameMoveView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        # validation du JSON envoyé par le frontend
        serializer = GameMoveSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "detail": "La position envoyée est invalide.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_202_ACCEPTED,
            )

        # seuls les participants peuvent accéder à cette manche
        session = get_object_or_404(
            GameSession.objects.filter(
                Q(party__player_1=request.user)
                | Q(party__player_2=request.user)
            ),
            pk=pk,
        )

        try:
            # vérification du tour et enregistrer le coup
            session = play_move(
                session.pk,
                request.user,
                serializer.validated_data["position"],
            )
        except InvalidGameMove as exc:
            return Response(
                {
                    "success": False,
                    "detail": str(exc),
                },
                status=status.HTTP_202_ACCEPTED,
            )

        # return le lobby avec son état de jeu actualisé
        return Response(
            PartySerializer(session.party).data,
            status=status.HTTP_200_OK,
        )


class MatchmakingCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        try:
            cancel_matchmaking(request.user, pk)

        except Party.DoesNotExist:
            raise NotFound("Lobby introuvable.")

        except DjangoPermissionDenied as exc:
            # raise ValidationError(exc.messages)
            return Response(
                {
                    "detail": str(exc),
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        except DjangoValidationError as exc:
            return Response(
                {
                    "success": False,
                    "detail": exc.messages[0],
                },
                status=status.HTTP_202_ACCEPTED,
            )
        except TimeoutError:
            return Response(
                {"detail": "Matchmaking occupé. Réessayez."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            status=status.HTTP_204_NO_CONTENT,
        )

class PartyLeaveView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            party = leave_party(request.user, pk)

        except Party.DoesNotExist:
            raise NotFound("Lobby introuvable.")
        except DjangoPermissionDenied as exc:
            return Response(
                {
                    "detail": str(exc),
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        except DjangoValidationError as exc:
            return Response(
                {
                    "success":False,
                    "detail": exc.messages[0],
                },
                status=status.HTTP_202_ACCEPTED,
            )
        serializer = PartySerializer(party)
        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

class PartyHeartbeatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            update_player_presence(request.user, pk)

        except Party.DoesNotExist:
            raise NotFound("Lobby introuvable.")
        except DjangoPermissionDenied as exc:
            return Response(
                {
                    "detail": str(exc),                    
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        except DjangoValidationError as exc:
            return Response(
                {
                    "success": False,
                    "detail":exc.messages[0],
                },
                status=status.HTTP_202_ACCEPTED,
            )

        return Response(
            status=status.HTTP_204_NO_CONTENT,
        )

class PartyRematchView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            party = request_rematch(request.user, pk)

        except Party.DoesNotExist:
            raise NotFound("Lobby introuvable.")
        except DjangoPermissionDenied as exc:
            return Response(
                {
                    "detail":str(exc)
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        except DjangoValidationError as exc:
            return Response(
                {
                    "success":False,
                    "detail":exc.messages[0],
                },
                status=status.HTTP_202_ACCEPTED,
            )
        return Response(
            PartySerializer(party).data,
            status=status.HTTP_200_OK,
        )