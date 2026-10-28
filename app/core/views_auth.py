# bonne pratique : regrouper imports en 3 catégories : std, django, lib externes
from functools import wraps

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET
from django.views.decorators.csrf import csrf_protect
from core.serializers.token import CustomTokenObtainPairSerializer

from rest_framework import status
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken

from core.serializers.login import EmailTokenObtainPairSerializer

@require_GET
@ensure_csrf_cookie
def csrf_cookie(request):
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

    serializer_class = CustomTokenObtainPairSerializer


    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        #super.post appelle la methode post de la class parent, qui effectue la connexion et return les jwt
        if response.status_code == status.HTTP_200_OK:
            access = response.data["access"]
            refresh = response.data["refresh"]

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

            response.data = {"detail": "Connexion réussie."}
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
