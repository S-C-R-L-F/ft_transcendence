from django.shortcuts import render

# Create your views here.

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView #django fournit cette class pour construire des endpoints api
# la class permet de transofrmer une requete django classique en objet drf "Request" (qui permet de return "Response")
# elle distribue automatiquement les requetes http vers les méthodes get(), post(), etc ...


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
            user = serializer.save() # alors on appelle le create qu'on a créé dans le serializer
#on return la response http django , on lui passe les données python
            return Response(
                {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                },
                status=status.HTTP_201_CREATED,
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )

