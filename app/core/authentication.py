from django.conf import settings

from rest_framework.authentication import CSRFCheck
from rest_framework.exceptions import PermissionDenied
from rest_framework_simplejwt.authentication import JWTAuthentication


class CookieJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        # Retrieve the access token from the cookie
        raw_token = request.COOKIES.get(settings.JWT_ACCESS_COOKIE) # request.COOKIES contains the request's cookies
        # cookies["access_token"]
        # cookies["refresh_token"]
        #cookies.get("access_token")
        # KeyError (exception) if the key does not exist

        # No cookie: user is unauthenticated
        if raw_token is None:
            return None
        
        validated_token = self.get_validated_token(raw_token) #method de jwtauthentication
        # Validate the JWT (signature, expiration, token type)
        user = self.get_user(validated_token)
        # Identify the Django user associated with the JWT
        
        self.enforce_csrf(request)

        return user, validated_token # DRF expects (user, auth) to be returned on successful authentication

    def enforce_csrf(self, request):

        # Declare a dummy function required by CSRF:
        # https://github.com/encode/django-rest-framework/blob/main/rest_framework/authentication.py
        # dummy_get_response replaces csrf_failure (not an appropriate name)
        
        def dummy_get_response(request):
            return None

        # Reuse Django's CSRF validation through DRF
        check = CSRFCheck(dummy_get_response)

        # Prepare the CSRF data from the Django request
        check.process_request(request._request)

        # process_view(request, callback, callback args, callback "kwargs")
        reason = check.process_view(request._request, None, (), {})


        # If CSRF is valid, process_view returns None (== null); on failure, it returns a string (reason)
        if reason:
            raise PermissionDenied(f"CSRF Failed: {reason}") # raise == throw exception, f-string == concat