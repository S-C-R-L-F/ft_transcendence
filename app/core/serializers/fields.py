from rest_framework import serializers


def username_field():
    return serializers.RegexField(
        regex=r"^[a-zA-Z0-9]+\Z",
        min_length=6,
        max_length=15,
        error_messages={
            "invalid": "Le pseudo doit contenir uniquement des lettres et des chiffres.",
            "min_length": "Le pseudo doit contenir au moins 6 caractères.",
            "max_length": "Le pseudo ne doit pas dépasser 15 caractères.",
        },
    )