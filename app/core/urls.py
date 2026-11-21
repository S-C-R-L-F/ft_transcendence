from django.urls import path

#utilise l'auth django pour vérifier les identifiants, puis génère 2 tokens : access token et refresh token
# access token : permet de s'authentifier auprès des endpoints protégés
# refresh token : demande un nouvel access token sans redemander le password

from core.views import (
    UserRegisterView,
    ChatConversationListView,
    ChatMessageDetailView,
    ChatMessageListView,
)

from core.views_auth import (
    CookieTokenObtainPairView,
    CookieTokenRefreshView,
    CookieLogoutView,
    csrf_cookie,
    csrf_protected_view,
    AuthSessionView,
    PasswordChangeView,
)
from core.views_profile import (
    UserProfileView,
    CurrentUserView,
    UserAvatarView,
    CurrentUserAvatarView,
)

from core.views_friendship import (
    FriendshipRequestView,
    FriendshipReceivedView,
    FriendshipSentView,
    FriendshipDecisionView,
    FriendshipDeleteView,
    FriendshipFriendsView,
)

from core.views_game import (
    MatchmakingJoinView,
    PartyDetailView,
    GameMoveView,
    MatchmakingCancelView,
    PartyLeaveView,
    PartyHeartbeatView,
    PartyRematchView,
)
from core.views_statistics import (
    UserStatisticsView,
    UserMatchHistoryView,
    LeaderboardView,
)
from core.views_heartbeat import (
    GeneralHeartbeatView,
)
from core.views_analytics import LoginActivityView

# toutes les routes qui commencent par api/ seront traitées par ici
urlpatterns = [
	# routes pour l'authentification et la gestion des tokens JWT
    path("register/", UserRegisterView.as_view(), name="register"),
    path("csrf/", csrf_cookie, name="csrf"),
    path(
        "login/",
        csrf_protected_view(CookieTokenObtainPairView.as_view()),
        name="login",
    ),
    # route pour rafraîchir le token d'accès en utilisant le refresh token stocké dans les cookies
    path(
        "token/refresh/",
        csrf_protected_view(CookieTokenRefreshView.as_view()),
        name="token_refresh",
    ),
    # route pour se déconnecter, supprimant les cookies de tokens
    path(
		"logout/",
        csrf_protected_view(CookieLogoutView.as_view()),
		name="logout",
	),
	# route pour obtenir le profil d'un utilisateur spécifique par son ID
    path(
        "profile/<int:id>/",
        UserProfileView.as_view(),
        name="user-profile"
    ),
    # route pour obtenir les informations du profil de l'utilisateur actuellement connecté
    path(
        "me/",
        CurrentUserView.as_view(),
        name="current-user",
    ),
    # route pour obtenir l'avatar d'un utilisateur spécifique par son ID
    path(
        "profile/<int:id>/avatar/",      # GET
        UserAvatarView.as_view(),
        name="user-avatar",
    ),
    # route pour mettre à jour ou supprimer l'avatar de l'utilisateur actuellement connecté
    path(
        "me/avatar/",#DRF associe automatiquement PUT et DELETE aux bonnes fonctions de la class CurrentUserAvatarView
        CurrentUserAvatarView.as_view(),
        name="current-user-avatar",
    ),
    # routes pour gérer les demandes d'amitié
    path(
        "friendships/",
        FriendshipRequestView.as_view(),
        name="friendship-request"
    ),
    # route pour obtenir la liste des demandes d'amitié reçues par l'utilisateur actuellement connecté
    path(
        "friendships/received/",
        FriendshipReceivedView.as_view(),
        name="friendship-received",
    ),
    # route pour obtenir la liste des demandes d'amitié envoyées par l'utilisateur actuellement connecté
    path(
        "friendships/sent/",
        FriendshipSentView.as_view(),
        name="friendship-sent",
    ),
    # routes pour accepter ou rejeter une demande d'amitié spécifique par son ID
    path(
        "friendships/<int:id>/accept/",
        FriendshipDecisionView.as_view(),
        {"decision": "accept"},
        name="friendship-accept",
    ),
    # route pour rejeter une demande d'amitié spécifique par son ID
    path(
        "friendships/<int:id>/reject/",
        FriendshipDecisionView.as_view(),
        {"decision": "reject"},
        name="friendship-reject",
    ),
    # route pour supprimer une amitié spécifique par son ID
    path(
        "friendships/<int:id>/",
        FriendshipDeleteView.as_view(),
        name="friendship-delete",
    ),
    # route pour obtenir la liste des amis de l'utilisateur actuellement connecté
    path(
        "friendships/friends/",
        FriendshipFriendsView.as_view(),
        name="friendship-friends",
    ),
    # routes pour gérer le matchmaking et les parties de jeu
    path(
        "matchmaking/join/",
        MatchmakingJoinView.as_view(),
        name="matchmaking-join",
    ),
    # route pour obtenir les détails d'une partie spécifique par son ID
        path(
        "parties/<int:pk>/",
        PartyDetailView.as_view(),
        name="party-detail",
    ),
    # route pour effectuer un mouvement dans une partie spécifique par son ID
    path(
        "sessions/<int:pk>/move/",
        GameMoveView.as_view(),
        name="game-move",
    ),
    # route pour annuler le matchmaking pour une partie spécifique par son ID
    path(
        "matchmaking/<int:pk>/cancel/",
        MatchmakingCancelView.as_view(),
        name="matchmaking-cancel",
    ),
    path(
        "parties/<int:pk>/leave/",
        PartyLeaveView.as_view(),
        name="party-leave",
    ),
    # route pour envoyer un signal de vie (heartbeat) pour une partie spécifique par son ID
    path(
        "parties/<int:pk>/heartbeat/",
        PartyHeartbeatView.as_view(),
        name="party-heartbeat",
    ),
    #POST /api/hearbeat/ heartbeat global témoin de la présence du user sur le site
    path(
        "heartbeat/",
        GeneralHeartbeatView.as_view(),
        name="general-heartbeat",
    ),
    path(
        "auth/session/",
        AuthSessionView.as_view(),
        name="auth-session",
    ),
    path(
        "parties/<int:pk>/rematch/",
        PartyRematchView.as_view(),
        name="party-rematch",
    ),
    path(
        "me/password/",
        PasswordChangeView.as_view(),
        name="password-change",
    ),
    #stats individuelles
    path(
        "users/<int:id>/stats/",
        UserStatisticsView.as_view(),
        name="user-statistics",
    ),
    path(
        "users/<int:id>/matches/",
        UserMatchHistoryView.as_view(),
        name="user-match-history",
    ),
    #stats générales
    path(
        "stats/leaderboard/",
        LeaderboardView.as_view(),
        name="leaderboard",
    ),
    path(
        "chat/conversations/<int:conversation_id>/messages/",
        ChatMessageListView.as_view(),
        name="chat-message-list", # => sans name on peut pas utiliser reverse, notamment pour les tests
    ),
    path(
        "chat/messages/<int:message_id>/",
        ChatMessageDetailView.as_view(),
        name="chat-message-detail",
    ),
    path(
        "chat/conversations/",
        ChatConversationListView.as_view(),
        name="chat-conversation-list",
    ),
    path(
        "analytics/activity/",
        LoginActivityView.as_view(),
        name="analytics-activity",
    ),
]