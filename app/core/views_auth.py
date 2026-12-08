# bonne pratique : regrouper imports en 3 catégories : std, django, lib externes
import time
from functools import wraps

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET
from django.views.decorators.csrf import csrf_protect
from django.utils.decorators import method_decorator
from django.urls import reverse

from rest_framework import status

from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.authentication import JWTAuthentication

from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
)
from rest_framework.exceptions import (
    AuthenticationFailed,
    ValidationError as DRFValidationError,
)
from core.serializers.login import EmailTokenObtainPairSerializer
from core.serializers.profile import CurrentUserSerializer
from core.serializers.password import PasswordChangeSerializer
from core.models import LoginActivity

@require_GET
@ensure_csrf_cookie
def csrf_cookie(request):
    # print("csrf_cookie appelée")
    return JsonResponse({"detail": "CSRF cookie initialisé."})


def set_jwt_cookie(response, name, token, lifetime):
    response.set_cookie(
        key = name,
        value=token,
        max_age=int(lifetime.total_seconds()),
        secure=settings.JWT_COOKIE_SECURE,
        httponly=settings.JWT_COOKIE_HTTPONLY,
        samesite= settings.JWT_COOKIE_SAMESITE,
        path=settings.JWT_COOKIE_PATH,
    )

# documentation : https://django-rest-framework-simplejwt.readthedocs.io/en/stable/settings.html
class CookieTokenObtainPairView(TokenObtainPairView):#hérite de nativ view simplejwt
    serializer_class = EmailTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        try:
            serializer.is_valid(raise_exception=True)
            # response = super().post(request, *args, **kwargs)
        except AuthenticationFailed:
            # identifiants incorrects, ou compte non autorisé, même message
            return Response(
                {
                    "success": False,
                    "detail": "Email ou mot de passe incorrect.",
                },
                status=status.HTTP_202_ACCEPTED,
            )
        except DRFValidationError as exc:
            # form non valide
            return Response(
                {
                    "success": False,
                    "detail": "Les données de connexion sont invalides.",
                    "errors": exc.detail,
                },
                status=status.HTTP_202_ACCEPTED,
            )
        except TokenError as exc:
            raise InvalidToken(exc.args[0]) from exc

        #sinon auth réussie : 200 OK
        access = serializer.validated_data["access"]
        refresh = serializer.validated_data["refresh"]
        response = Response(
            {
                "success": True,
                "detail": "Connexion réussie.",
            },
        )

        #django va placer les tokens dans les header set-cookie de la response http
        set_jwt_cookie(
            response,
            settings.JWT_ACCESS_COOKIE,
            access,
            api_settings.ACCESS_TOKEN_LIFETIME,
            )
        set_jwt_cookie(
            response,
            settings.JWT_REFRESH_COOKIE,
            refresh,
            api_settings.REFRESH_TOKEN_LIFETIME,
        )
        # ajout de l'enregistrement de la connexion réussie pour les analytics
        LoginActivity.objects.create(user=serializer.user)

        # on remplace les données renvoyées par simplejwt pour ne pas exposer les tokens dans le json
        return response


class CookieTokenRefreshView(TokenRefreshView):
    def post(self, request, *args, **kwargs):
        refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE)

        if not refresh:
            return Response(
                {"detail": "Refresh token manquant."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = self.get_serializer(data={"refresh": refresh})

        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as exc:
            raise InvalidToken(exc.args[0]) from exc

        access = serializer.validated_data["access"]
        # prévoir rotation token : simple peut générer nouveau refresh token, probablement bloc à prévoir ici

        response = Response(
            {"detail": "Token renouvelé."},
            status=status.HTTP_200_OK,
        )

        set_jwt_cookie(
            response,
            settings.JWT_ACCESS_COOKIE,
            access,
            api_settings.ACCESS_TOKEN_LIFETIME,
        )

        return response


    
def csrf_protected_view(view):
    @csrf_protect
    @wraps(view, updated=()) #permet à csrf de vérifier la reqûete avant d'appeler la vue drf
    def wrapper(request, *args, **kwargs):
        return view(request, *args, **kwargs)

    return wrapper

def delete_jwt_cookie(response, name):
    response.delete_cookie(
        name,
        path=settings.JWT_COOKIE_PATH,
        samesite=settings.JWT_COOKIE_SAMESITE,
    )

class CookieLogoutView(APIView):
    #auth non obliatoire :
    # le logout doit pouvoir fonctionner même avec un access token expiré
    authentication_classes = [] # donc on retire la restriction d'authentification juste sur le logout
    # TODO => explicitement appliquer contrôle csrf dans urls.py
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        # récupérer le refresh token dpuis les cookies
        refresh_cookie = request.COOKIES.get(settings.JWT_REFRESH_COOKIE)

        #révoquer refresh token si valide
        if refresh_cookie:
            try:
                refresh_token = RefreshToken(refresh_cookie)
                refresh_token.blacklist()
            except TokenError:
                # refresh invalide, expiré ou déjà blacklisté
                # on indique explicitement qu'on continue poue supprimer les cookies
                pass

        # response http
        response = Response(
            #
            {
                "detail": "Déconnexion réussie"
            },
            status=status.HTTP_200_OK,
        )

        for cookie_name in (
            settings.JWT_ACCESS_COOKIE,
            settings.JWT_REFRESH_COOKIE,
        ):
            delete_jwt_cookie(response, cookie_name)

        return response

ACCESS_RENEW_MARGIN_SECONDS = 30

@method_decorator(csrf_protect, name="dispatch") #protection csrf explicite
class AuthSessionView(APIView):
    authentication_classes = [] #auth DRF auto désactivée sur cette vue
    permission_classes = [AllowAny] #autorise user non connectés sur cet endpoint

    def post(self, request):
        jwt_auth = JWTAuthentication()

        #d'abord vérifier si l'access token est encore valide
        access_cookie = request.COOKIES.get("access_token")

        if access_cookie:
            try:
                #méthodes de validation simpleJWT
                token = jwt_auth.get_validated_token(access_cookie) # token valide ?
                user = jwt_auth.get_user(token) # user associé si authentifiable
#ADD FROM SEB
                remaining = token["exp"] - time.time()
                if remaining > ACCESS_RENEW_MARGIN_SECONDS:
                    
#END ADD FROM SEB
#INDENT ADD BY SEB
                    return Response({
                        "authenticated": True,
                        "user": CurrentUserSerializer(user).data,
                    })
                #Session close to expired, renew refresh 
                # Without refresh token valid, session is done (response "non auth")
                # Front redirect to /login without sending 401 console error
#END INDENT ADD BY SEB
            except (InvalidToken, AuthenticationFailed, TokenError):
                # cas access token expiré ou invalide
                # on va taper sur le refresh token
                pass

        # ensuite essayer de restaurer la session avec le refresh token
        refresh_cookie = request.COOKIES.get("refresh_token")

        if refresh_cookie:
            try:
                refresh = RefreshToken(refresh_cookie) #vérif si valide et si non blacklisé
                user = jwt_auth.get_user(refresh)

            except (InvalidToken, AuthenticationFailed, TokenError):
                # cas où refresh expiré, invalide, blacklisté
                # ou cas où utilisateur non autorisé
                pass

            else:
                # refresh valide : généreration d'un nouvel access token
                new_access = refresh.access_token

                #contrat disponible ici
                response = Response({
                    "authenticated": True,
                    "user": CurrentUserSerializer(user).data,
                })

                # update configuration existante
                set_jwt_cookie(
                    response,
                    "access_token",
                    str(new_access),
                    api_settings.ACCESS_TOKEN_LIFETIME,
                )

                return response

        # cas où aucun token ne peut restaurer la session
        return Response({
            "authenticated": False,
            "user": None,
        })



class PasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PasswordChangeSerializer(
            data=request.data,
            context={"request": request},
        )

        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "detail": "Les données du formulaire sont invalides.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_202_ACCEPTED,
            )

        user = request.user
        user.set_password(
            serializer.validated_data["new_password"]
        )
        user.save(update_fields=["password"])

        return Response(
            {
                "success": True,
                "detail": "Mot de passe modifié avec succès.",
            },
            status=status.HTTP_200_OK,
        )
