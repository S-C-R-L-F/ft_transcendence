
from rest_framework import serializers

from core.models import Party
from django.urls import reverse

from core.utils.avatar import get_avatar_url


class PartySerializer(serializers.ModelSerializer):
    player_1 = serializers.SerializerMethodField() # SerializerMethodField -> field computed by a serializer method without adding a SQL column
    player_2 = serializers.SerializerMethodField()
    session = serializers.SerializerMethodField()

    class Meta:
        model = Party
        fields = [
            "id",
            "player_1",
            "player_2",
            "status",
            "session",
            "player_1_wants_rematch",
            "player_2_wants_rematch",
            "created_at",
        ]

    def get_player_1(self, obj):
        return {
            "id": obj.player_1_id,
            "username": obj.player_1.username,
            "avatar": get_avatar_url(obj.player_1)
        }

    def get_player_2(self, obj):
        if obj.player_2_id is None:
            return None
        return {
            "id": obj.player_2_id,
            "username": obj.player_2.username,
            "avatar": get_avatar_url(obj.player_2),
        }

    # Retrieve the lobby's latest round without exposing previous rounds
    def get_session(self, obj):
        session = obj.sessions.order_by("-id").first()

        if session is None:
            return None

        return {
            "id": session.id,
            "status": session.status,
            "board": session.board,
            "current_turn": session.current_turn,
            "x_player_slot": session.x_player_slot,
            "winner_slot": session.winner_slot,
            "result": session.result,
        }
