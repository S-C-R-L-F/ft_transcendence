import re
import string

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from core.models.user import User

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "avatar")

class UserRegisterSerializer(serializers.ModelSerializer):

    username = serializers.RegexField(
        regex=r"^[a-zA-Z0-9]+\Z",
        min_length=6,
        max_length=15,
        error_messages={
            "invalid": "Le pseudo doit contenir uniquement des lettres et des chiffres.",
            "min_length": "Le pseudo doit contenir au moins 6 caractères.",
            "max_length": "Le pseudo ne doit pas dépasser 15 caractères.",
        },
    )

    password = serializers.CharField(
        write_only=True, #write only ne renvoie jamais 	ce champ dans une réposne sérialisée (on passera par le manager de django)
        # validators=[validate_password],
        max_length=40,
        error_messages={
            "max_length": "Le mot de passe ne doit pas dépasser 40 caractères.",
        },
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
        password = attrs["password"]

        if password != attrs["password_confirm"]:
            raise serializers.ValidationError({
                "password_confirm": "Les mots de passe doivent être identiques."
            })

        errors = []

        if not any(char in string.punctuation for char in password):
            errors.append(
                "Le mot de passe doit contenir au moins un caractère spécial."
            )

        user = User(
            username=attrs["username"],
            email=attrs["email"],
        )

        try:
            validate_password(password, user=user)
        except DjangoValidationError as exc:
            errors.extend(exc.messages)

        if errors:
            raise serializers.ValidationError({
                "password": errors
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