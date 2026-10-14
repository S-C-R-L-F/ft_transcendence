from django.conf import settings
# from django.utils.decorators import method_decorator
# from django.views.decorators.csrf import csrf_protect

from rest_framework import status
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.views import TokenObtainPairView

from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET

from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError

from functools import wraps
from django.views.decorators.csrf import csrf_protect

@require_GET
@ensure_csrf_cookie
def csrf_cookie(request):
    return JsonResponse({"detail": "CSRF cookie initialisé."})


# documentation : https://django-rest-framework-simplejwt.readthedocs.io/en/stable/settings.html
# @method_decorator(csrf_protect, name="dispatch") #protection csrf explicite à la connexion 
class CookieTokenObtainPairView(TokenObtainPairView):#hérite de nativ view simplejwt
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        #super.post appelle la methode post de la class parent, qui effectue la connexion et return les jwt
        if response.status_code == status.HTTP_200_OK:
            access = response.data["access"]
            refresh = response.data["refresh"]

            #django va placer les tokens dans les header set-cookie de la response http
            response.set_cookie(
                key=settings.JWT_ACCESS_COOKIE,
                value=access,
                max_age=int(api_settings.ACCESS_TOKEN_LIFETIME.total_seconds()),#récupération de la durée définie par simplejwt mais on peut déclarer arbitrairement une durée
                secure=settings.JWT_COOKIE_SECURE,
                httponly=settings.JWT_COOKIE_HTTPONLY,
                samesite=settings.JWT_COOKIE_SAMESITE,
                path=settings.JWT_COOKIE_PATH,
            )

            response.set_cookie(
                key=settings.JWT_REFRESH_COOKIE,
                value=refresh,
                max_age=int(api_settings.REFRESH_TOKEN_LIFETIME.total_seconds()),
                secure=settings.JWT_COOKIE_SECURE,
                httponly=settings.JWT_COOKIE_HTTPONLY,
                samesite=settings.JWT_COOKIE_SAMESITE,
                path=settings.JWT_COOKIE_PATH,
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


        response = Response(
            {"detail": "Token renouvelé."},
            status=status.HTTP_200_OK,
        )

        response.set_cookie(
            key=settings.JWT_ACCESS_COOKIE,
            value=access,
            max_age=int(api_settings.ACCESS_TOKEN_LIFETIME.total_seconds()),
            secure=settings.JWT_COOKIE_SECURE,
            httponly=settings.JWT_COOKIE_HTTPONLY,
            samesite=settings.JWT_COOKIE_SAMESITE,
            path=settings.JWT_COOKIE_PATH,
        )

        return response


    
def csrf_protected_view(view):
    @csrf_protect
    @wraps(view, updated=())
    def wrapper(request, *args, **kwargs):
        return view(request, *args, **kwargs)

    return wrapper
