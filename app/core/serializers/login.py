from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

#  Serializer qui hérite de TokenObtainPairSerializer pour personnaliser le message d'erreur lors de l'obtention des tokens JWT.

class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        email = attrs.get("email")

        if isinstance(email, str):
            attrs["email"] = email.strip().lower()

        return super().validate(attrs)