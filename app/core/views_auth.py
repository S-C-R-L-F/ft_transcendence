# Best practice: group imports into three categories: standard library, Django, and external libraries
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
    # print("csrf_cookie called")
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
class CookieTokenObtainPairView(TokenObtainPairView): # Inherits from SimpleJWT's native view
    serializer_class = EmailTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        try:
            serializer.is_valid(raise_exception=True)
            # response = super().post(request, *args, **kwargs)
        except AuthenticationFailed:
            # Invalid credentials or unauthorized account: use the same message
            return Response(
                {
                    "success": False,
                    "detail": "Email ou mot de passe incorrect.",
                },
                status=status.HTTP_202_ACCEPTED,
            )
        except DRFValidationError as exc:
            # Invalid form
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

        # Otherwise, authentication succeeded: 200 OK
        access = serializer.validated_data["access"]
        refresh = serializer.validated_data["refresh"]
        response = Response(
            {
                "success": True,
                "detail": "Connexion réussie.",
            },
        )

        # Django will place the tokens in the Set-Cookie headers of the HTTP response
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
        # Add a record of the successful login for analytics
        LoginActivity.objects.create(user=serializer.user)

        # Replace the data returned by SimpleJWT to avoid exposing tokens in the JSON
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
        # TODO: plan token rotation; SimpleJWT can generate a new refresh token, so this may need a block here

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
    @wraps(view, updated=()) # Allows CSRF to validate the request before calling the DRF view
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
    # Authentication is not required:
    # Logout must work even when the access token has expired
    authentication_classes = [] # Remove the authentication requirement for logout only
    # TODO => explicitly apply CSRF validation in urls.py
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        # Retrieve the refresh token from the cookies
        refresh_cookie = request.COOKIES.get(settings.JWT_REFRESH_COOKIE)

        # Revoke the refresh token if it is valid
        if refresh_cookie:
            try:
                refresh_token = RefreshToken(refresh_cookie)
                refresh_token.blacklist()
            except TokenError:
                # Refresh token is invalid, expired, or already blacklisted
                # Explicitly continue so the cookies can still be deleted
                pass

        # HTTP response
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

@method_decorator(csrf_protect, name="dispatch") # Explicit CSRF protection
class AuthSessionView(APIView):
    authentication_classes = [] # Disable automatic DRF authentication for this view
    permission_classes = [AllowAny] # Allow unauthenticated users to access this endpoint

    def post(self, request):
        jwt_auth = JWTAuthentication()

        # First, check whether the access token is still valid
        access_cookie = request.COOKIES.get("access_token")

        if access_cookie:
            try:
                # SimpleJWT validation methods
                token = jwt_auth.get_validated_token(access_cookie) # Is the token valid?
                user = jwt_auth.get_user(token) # Get the associated user if they can be authenticated
#ADD FROM SEB
                remaining = token["exp"] - time.time()
                if remaining > ACCESS_RENEW_MARGIN_SECONDS:
                    
#END ADD FROM SEB
#INDENT ADD BY SEB
                    return Response({
                        "authenticated": True,
                        "user": CurrentUserSerializer(user).data,
                    })
                # Session close to expiration; renew the refresh token
                # Without refresh token valid, session is done (response "non auth")
                # Front redirect to /login without sending 401 console error
#END INDENT ADD BY SEB
            except (InvalidToken, AuthenticationFailed, TokenError):
                # Access token is expired or invalid
                # Try the refresh token
                pass

        # Then try to restore the session using the refresh token
        refresh_cookie = request.COOKIES.get("refresh_token")

        if refresh_cookie:
            try:
                refresh = RefreshToken(refresh_cookie) # Check that it is valid and not blacklisted
                user = jwt_auth.get_user(refresh)

            except (InvalidToken, AuthenticationFailed, TokenError):
                # Refresh token is expired, invalid, or blacklisted,
                # or the user is unauthorized
                pass

            else:
                # Refresh token is valid: generate a new access token
                new_access = refresh.access_token

                # Contract available here
                response = Response({
                    "authenticated": True,
                    "user": CurrentUserSerializer(user).data,
                })

                # Update the existing configuration
                set_jwt_cookie(
                    response,
                    "access_token",
                    str(new_access),
                    api_settings.ACCESS_TOKEN_LIFETIME,
                )

                return response

        # No token can restore the session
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
