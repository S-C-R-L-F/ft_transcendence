from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from core.models.user import User


class UserRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True, #write only ne renvoie jamais 	ce champ dans une réposne sérialisée (on passera par le manager de django)
        validators=[validate_password],
    )

    password_confirm = serializers.CharField(
        write_only=True,
    )

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "password",
            "password_confirm",
        ]

#DRF appelle validate() après vérificaion individuelle des champs.
    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({
                "password_confirm": "Les mots de passe doivent e^tre identiques."
            })

        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")


	#on passe par une méthode de AbstractUser
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
        )

        return user