
from rest_framework import serializers


class GameMoveSerializer(serializers.Serializer):
    position = serializers.IntegerField(
        min_value=0,
        max_value=8,
    )

    def validate_position(self, value):
        if type(self.initial_data.get("position")) is not int:
            raise serializers.ValidationError(
                "La position doit être un entier."
            )

        return value
