from django.conf import settings
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect

from rest_framework import status
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.views import TokenObtainPairView

from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET


@require_GET
@ensure_csrf_cookie
def csrf_cookie(request):
    return JsonResponse({"detail": "CSRF cookie initialisé."})


# documentation : https://django-rest-framework-simplejwt.readthedocs.io/en/stable/settings.html
@method_decorator(csrf_protect, name="dispatch") #protection csrf explicite à la connexion 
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