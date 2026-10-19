# tests de base :

# - déconnexion valide : serveur renvoie une 200
# - cookies supprimés : set-cookie expire les cookies au bon path
# - blacklisted token
# - refresh impossible après logout : réinjecter un ancien refresh token pour produire un 401


# csrf absent, invalide etc
# refresh expiré
# déconnexions multiples , répétées qu'est-ce qui se passe ?
# access token expiré

from django.conf import settings
from django.contrib.auth import get_user_model

from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
from rest_framework_simplejwt.tokens import RefreshToken

#JTI : JWT ID : id unique pour retrouver token dans base de données

class LogoutTests(APITestCase):
	def setUp(self):
		# TODO init pour tests