from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        email = attrs.get("email")

        if isinstance(email, str):
            attrs["email"] = email.strip().lower()

        return super().validate(attrs)