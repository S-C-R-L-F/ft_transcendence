from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
# on implémente un eclass qui hérite de TokenObtainPairSerializer
# on va conserver le comportement de simpleJWT concernant la vérification
# des identfiants, règles d'auth, gestion de token et exceptions

# on change juste le texte associé à l'erreur no_active_account
# Serializer qui hérite de TokenObtainPairSerializer pour personnaliser le message d'erreur lors de l'obtention des tokens JWT.
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    default_error_messages = {
        **TokenObtainPairSerializer.default_error_messages,
        "no_active_account": "Identifiant ou mot de passe incorrect.",
    }