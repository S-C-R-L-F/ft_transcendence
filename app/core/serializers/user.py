import re
import string

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from core.models.user import User
from core.serializers.fields import username_field

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "avatar")

class UserRegisterSerializer(serializers.ModelSerializer):

    username = username_field()

    password = serializers.CharField(
        write_only=True, # write_only never includes this field in a serialized response (we use Django's manager instead)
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
        # The username and email fields are declared unique=True in the model.
        # DRF automatically assigns a uniqueness validator.
        # validators=[] disables these validators for the fields specified in this serializer.
        # Without removing database constraints or other format validations
        # => Forces the custom methods to handle validation instead
        extra_kwargs = {
            "email": {"validators": []},
        }

    def validate_username(self, value):
        # Check whether the username already exists, regardless of case
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                "Ce nom d'utilisateur est déjà utilisé."
            )

        return value

    def validate_email(self, value):
        # Check whether the email already exists, regardless of case
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "Cette adresse email est déjà utilisée."
            )

        return value

    # DRF calls validate() after validating each individual field.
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


	# Use a method from AbstractUser
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
        )

        return user