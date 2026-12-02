from rest_framework import serializers


class LoginActivityQuerySerializer(serializers.Serializer):
    from_date = serializers.DateField(
        required=False,
        input_formats=["%Y-%m-%d"],
    )
    to_date = serializers.DateField(
        required=False,
        input_formats=["%Y-%m-%d"],
    )

    def validate(self, attrs):
        from_date = attrs.get("from_date")
        to_date = attrs.get("to_date")

        if from_date and to_date and from_date > to_date:
            raise serializers.ValidationError(
                "La date de début ne peut pas être postérieure à la date de fin."
            )

        return attrs