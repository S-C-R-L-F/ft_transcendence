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
    UserLookupView,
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
    path("register/", UserRegisterView.as_view(), name="register"),
    path("csrf/", csrf_cookie, name="csrf"),
    path(
        "login/",
        csrf_protected_view(CookieTokenObtainPairView.as_view()),
        name="login",
    ),
    path(
        "token/refresh/",
        csrf_protected_view(CookieTokenRefreshView.as_view()),
        name="token_refresh",
    ),
    path(
		"logout/",
        csrf_protected_view(CookieLogoutView.as_view()),
		name="logout",
	),
    path(
        "profile/<int:id>/",
        UserProfileView.as_view(),
        name="user-profile"
    ),
    path(
        "me/",
        CurrentUserView.as_view(),
        name="current-user",
    ),
    path(
        "profile/<int:id>/avatar/",
        UserAvatarView.as_view(),
        name="user-avatar",
    ),
    path(
        "me/avatar/",#DRF associe automatiquement PUT et DELETE aux bonnes fonctions de la class CurrentUserAvatarView
        CurrentUserAvatarView.as_view(),
        name="current-user-avatar",
    ),
    path(
        "friendships/",
        FriendshipRequestView.as_view(),
        name="friendship-request"
    ),
    path(
        "friendships/received/",
        FriendshipReceivedView.as_view(),
        name="friendship-received",
    ),
    path(
        "friendships/sent/",
        FriendshipSentView.as_view(),
        name="friendship-sent",
    ),
    path(
        "friendships/<int:id>/accept/",
        FriendshipDecisionView.as_view(),
        {"decision": "accept"},
        name="friendship-accept",
    ),
    path(
        "friendships/<int:id>/reject/",
        FriendshipDecisionView.as_view(),
        {"decision": "reject"},
        name="friendship-reject",
    ),
    path(
        "friendships/<int:id>/",
        FriendshipDeleteView.as_view(),
        name="friendship-delete",
    ),
    path(
        "friendships/friends/",
        FriendshipFriendsView.as_view(),
        name="friendship-friends",
    ),
    path(
        "matchmaking/join/",
        MatchmakingJoinView.as_view(),
        name="matchmaking-join",
    ),
        path(
        "parties/<int:pk>/",
        PartyDetailView.as_view(),
        name="party-detail",
    ),
    path(
        "sessions/<int:pk>/move/",
        GameMoveView.as_view(),
        name="game-move",
    ),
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
<<<<<<< HEAD
    #stats générales
    path(
        "stats/leaderboard/",
        LeaderboardView.as_view(),
        name="leaderboard",
=======
    path(
        "users/lookup/",
        UserLookupView.as_view(),
        name="user-lookup",
>>>>>>> 95e0e41 (path urls)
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