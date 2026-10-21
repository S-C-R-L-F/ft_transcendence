from django.conf import settings

from rest_framework.authentication import CSRFCheck
from rest_framework.exceptions import PermissionDenied
from rest_framework_simplejwt.authentication import JWTAuthentication


class CookieJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        # access token récupéré dans le cookie
        raw_token = request.COOKIES.get(settings.JWT_ACCESS_COOKIE) #request.COOKIES contient les cookies de la requête
        # cookies["access_token"]
        # cookies["refresh_token"]
        #cookies.get("access_token")
        #KeyError (exception) si la clé n'existe pas

        # si aucun cookie : user non authentifié
        if raw_token is None:
            return None
        
        validated_token = self.get_validated_token(raw_token) #method de jwtauthentication
        #valide le jwt (signature, expiration, type de token)
        user = self.get_user(validated_token)
        # identifie le user django associé au jwt
        
        self.enforce_csrf(request)

        return user, validated_token #drf attend un return (user, auth) pour une auth réussie

    def enforce_csrf(self, request):

        #on déclare une fonction factice attendue par csrf :
        # https://github.com/encode/django-rest-framework/blob/main/rest_framework/authentication.py
        # dummy_get_response remplace csrf_failure (nom pas approprié)
        
        def dummy_get_response(request):
            return None

        # on reprend la vérification CSRF de Django via DRF
        check = CSRFCheck(dummy_get_response)

        #là on prépare les données csrf à patir de la requête django
        check.process_request(request._request)

        # process_view(request, callback, callback args, callback "kwargs")
        reason = check.process_view(request._request, None, (), {})


        #si csrf valid, process view return none (== null), si échec return une string (reason) 
        if reason:
            raise PermissionDenied(f"CSRF Failed: {reason}") # raise == throw exception, f-string == concat