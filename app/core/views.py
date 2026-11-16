from django.shortcuts import render
from django.shortcuts import get_object_or_404

# Create your views here.

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView #django fournit cette class pour construire des endpoints api
# la class permet de transofrmer une requete django classique en objet drf "Request" (qui permet de return "Response")
# elle distribue automatiquement les requetes http vers les méthodes get(), post(), etc ...
from core.models.chat import (
    ChatConversation,
    ChatConversationMember,
    ChatMessage,
)
from core.serializers.chat import (
    ChatConversationSerializer,
    ChatMessageSerializer,
    )
from core.serializers.user import UserRegisterSerializer
from rest_framework.permissions import AllowAny

class UserRegisterView(APIView):
    authentication_classes = []
    permission_classes = [
        AllowAny
	]
    def post(self, request):
        # one donne le json reçu au serialiser
        serializer = UserRegisterSerializer(data=request.data)

		#si les validations email password etc sont correctes
        if serializer.is_valid():
            user = serializer.save() 
            # ajouts de la cage General dans user pour qu'il join le chat
            general_conversation, _ = ChatConversation.objects.get_or_create(
                type="GENERAL",
                defaults={"name": "General Chat"},
            )
            ChatConversationMember.objects.get_or_create(
                conversation=general_conversation,
                user=user,
)# alors on appelle le create qu'on a créé dans le serializer
#on return la response http django , on lui passe les données python   
            return Response(
                {
                    "success": True,
                    "detail": "Inscription réussie.",
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                },
                status=status.HTTP_201_CREATED,
            )

        return Response(
            {
                "success": False,
                "detail": "Les données d'inscription sont invalides.",
                "errors": serializer.errors,
            },
            status=status.HTTP_202_ACCEPTED,
        )

class ChatMessageListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, conversation_id):
        conversation = get_object_or_404(
            ChatConversation,
            id=conversation_id,
        )
        
        is_member = ChatConversationMember.objects.filter(
            conversation=conversation,
            user=request.user,
        ).exists()

        if not is_member:
            return Response(
                {"detail": "You are not a member of this conversation."},
                status=status.HTTP_403_FORBIDDEN,
            )
        
        messages = conversation.messages.select_related(
            "sender"
        ).order_by("created_at","id")

        serializer = ChatMessageSerializer(
            messages,
            many=True
        )

        return Response(serializer.data)

    def post(self, request, conversation_id):
        conversation = get_object_or_404(
            ChatConversation,
            id=conversation_id,
        )

        is_member = ChatConversationMember.objects.filter(
            conversation=conversation,
            user=request.user,
        ).exists()

        if not is_member:
            return Response(
                {"detail": "You are not a member of this conversation."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ChatMessageSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        message = serializer.save(
            conversation=conversation,
            sender=request.user
        )

        return Response(
            ChatMessageSerializer(message).data,
            status=status.HTTP_201_CREATED,
        )



class ChatConversationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        general_conversation, _ = ChatConversation.objects.get_or_create(
            type="GENERAL",
            defaults={"name": "General Chat"},
        )
        ChatConversationMember.objects.get_or_create(
            conversation=general_conversation,
            user=request.user,
        )

        serializer = ChatConversationSerializer(
            [general_conversation],
            many=True,
        )

        return Response(serializer.data)


class ChatMessageDetailView(APIView):
    permission_classes= [IsAuthenticated]

    def delete(self, request, message_id):
        message = get_object_or_404(
            ChatMessage,
            id=message_id,
        )
        is_member = ChatConversationMember.objects.filter(
            conversation=message.conversation,
            user=request.user,
        ).exists()

        if not is_member:
            return Response(
                {"detail": "You are not a member of this conversation."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if message.sender_id != request.user.id:
            return Response(
                {"detail": "You can only delete your own messages."},
                status=status.HTTP_403_FORBIDDEN,
            )

        message.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT,
        )


