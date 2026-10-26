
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
        #les champs username et email sont déclarés unique=true dans le model.
        # DRF associe automatiquement un validateur d'unicité
        # validators:[] désactive ces validateurs pour les champs spécifiés dans ce serializer
        # sans supprimer les contraintes de bdd ni les autres verif de format
        # => force les méthodes custom à prendre le relai
        extra_kwargs = {
            "username": {"validators": []},
            "email": {"validators": []},
        }

    def validate_username(self, value):
        # vérifie si le username existe déjà, indépendamment de la casse
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                "Ce nom d'utilisateur est déjà utilisé."
            )

        return value

    def validate_email(self, value):
        # vérifie si l'email existe déjà, indépendamment de la casse
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "Cette adresse email est déjà utilisée."
            )

        return value

    # DRF appelle validate() après les validations individuelles des champs.
    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({
                "password_confirm": "Les mots de passe doivent être identiques."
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