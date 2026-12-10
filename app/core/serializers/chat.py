from rest_framework import serializers

from core.models.chat import (
    ChatConversation,
    ChatConversationMember,
    ChatMessage,
)

from core.serializers.user import UserSerializer

class ChatConversationMemberSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = ChatConversationMember
        fields = ("user", "joined_at", "last_read_at")


class ChatConversationSerializer(serializers.ModelSerializer):
    members = ChatConversationMemberSerializer(many=True, read_only=True)

    class Meta:
        model = ChatConversation
        fields = ("id", "type", "name", "created_at", "updated_at", "members")


class ChatMessageSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)

    content = serializers.CharField(max_length=499)

    class Meta:
        model = ChatMessage
        fields = ("id", "conversation", "sender", "content", "created_at", "updated_at")
        read_only_fields = ("id", "conversation", "sender", "created_at", "updated_at")

    def validate_content(self, value):
        # Can empty messages be sent, or only messages containing whitespace, etc.?
        if not value.strip():
            raise serializers.ValidationError("Message content cannot be empty.")
        return value
