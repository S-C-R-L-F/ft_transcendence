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



    # fonction qui ne fait rien, nécessaire pour csrfcheck qui attend une fonction qui doit servir de réponse à produire en cas de reject csrf
    def csrf_failure(self, request, reason=""):
        return None
    
    def enforce_csrf(self, request):
        # on reprend la vérification CSRF de Django via DRF
        check = CSRFCheck(self.csrf_failure)
        check.process_request(request._request)

        # process_view(request, callback, callback args, callback "kwargs")
        reason = check.process_view(request._request, self.csrf_failure, (), {})


        #si csrf valid, process view return none (== null), si échec return une string (reason) 
        if reason:
            raise PermissionDenied(f"CSRF Failed: {reason}") # raise == throw exception, f-string == concat