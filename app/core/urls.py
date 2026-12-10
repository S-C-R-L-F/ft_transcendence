from django.urls import path

# Uses Django authentication to verify credentials, then generates two tokens: an access token and a refresh token
# access token: used to authenticate with protected endpoints
# refresh token: requests a new access token without asking for the password again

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

# All routes starting with api/ are handled here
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
        "me/avatar/", # DRF automatically maps PUT and DELETE to the corresponding CurrentUserAvatarView methods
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
    # POST /api/heartbeat/ global heartbeat indicating the user's presence on the site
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
    # Individual stats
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
    # General stats
    path(
        "stats/leaderboard/",
        LeaderboardView.as_view(),
        name="leaderboard",
    ),
    path(
        "chat/conversations/<int:conversation_id>/messages/",
        ChatMessageListView.as_view(),
        name="chat-message-list", # => without a name, reverse cannot be used, especially in tests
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