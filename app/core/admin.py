from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin #rename de l'alias pour éviter de changer le nom de notre custom class partout

# Register your models here.

from .models import (
    User,
    Friendship,
    Game,
    Party,
    PartyMember,
    MatchmakingQueue,
    GameSession,
    GameSessionParticipant,
    ChatConversation,
    ChatConversationMember,
    ChatMessage,
)


@admin.register(User)
class UserAdmin(DjangoUserAdmin):#DjangoUserAdmin pour avoir le password hash depuis l'interface admin
    list_display = (
        "username",
        "email",
        "is_guest",
        "is_active",
        "created_at",
    )

    search_fields = (
        "username",
        "email",
    )

    list_filter = (
        "is_guest",
        "is_active",
    )
	#fieldsets : useradmin a une organisation des champs pour modifier un user.
    # donc on conserve les champs standards et on ajoute les notres
	# le '+' signifie : config django + config spécifique projet (comme add_fieldsets)
    fieldsets = DjangoUserAdmin.fieldsets + (
        (
            "Informations supplémentaires",
            {
                "fields": (
                    "avatar",
                    "is_guest",
                    "created_at",
                    "updated_at",
                )
            },
        ),
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )

    add_fieldsets = DjangoUserAdmin.add_fieldsets + (
        (
            "Informations supplémentaires",
            {
                "fields": (
                    "email",
                    "avatar",
                    "is_guest",
                )
            },
        ),
    )


@admin.register(Friendship)
class FriendshipAdmin(admin.ModelAdmin):
    list_display = (
        "requester",
        "addressee",
        "status",
        "created_at",
    )
    list_filter = ("status",)
    search_fields = (
        "requester__username",
        "addressee__username",
    )


@admin.register(Game)
class GameAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "slug",
        "is_active",
        "created_at",
    )
    list_filter = ("is_active",)
    search_fields = (
        "name",
        "slug",
    )


@admin.register(Party)
class PartyAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "leader",
        "game",
        "status",
        "created_at",
    )
    list_filter = (
        "status",
        "game",
    )
    search_fields = (
        "leader__username",
    )


@admin.register(PartyMember)
class PartyMemberAdmin(admin.ModelAdmin):
    list_display = (
        "party",
        "user",
        "joined_at",
    )
    search_fields = (
        "user__username",
        "party__id",
    )


@admin.register(MatchmakingQueue)
class MatchmakingQueueAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "game",
        "party",
        "status",
        "joined_at",
    )
    list_filter = (
        "status",
        "game",
    )
    search_fields = (
        "user__username",
    )


@admin.register(GameSession)
class GameSessionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "game",
        "status",
        "created_at",
        "started_at",
        "ended_at",
    )
    list_filter = (
        "status",
        "game",
    )


@admin.register(GameSessionParticipant)
class GameSessionParticipantAdmin(admin.ModelAdmin):
    list_display = (
        "session",
        "user",
        "score",
        "result",
        "joined_at",
    )
    search_fields = (
        "user__username",
    )
    list_filter = (
        "result",
    )


@admin.register(ChatConversation)
class ChatConversationAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "type",
        "name",
        "created_at",
    )
    list_filter = ("type",)
    search_fields = ("name",)


@admin.register(ChatConversationMember)
class ChatConversationMemberAdmin(admin.ModelAdmin):
    list_display = (
        "conversation",
        "user",
        "joined_at",
        "last_read_at",
    )
    search_fields = (
        "user__username",
        "conversation__name",
    )


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "conversation",
        "sender",
        "created_at",
    )
    search_fields = (
        "content",
        "sender__username",
    )
    list_filter = ("created_at",)