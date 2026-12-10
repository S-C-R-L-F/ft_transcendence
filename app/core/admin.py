from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin # Rename the alias to avoid changing our custom class name everywhere

# Register your models here.

from .models import (
    User,
    Friendship,
    Party,
    GameSession,
    ChatConversation,
    ChatConversationMember,
    ChatMessage,
)


@admin.register(User)
class UserAdmin(DjangoUserAdmin): # DjangoUserAdmin provides password hashing in the admin interface
    list_display = (
        "username",
        "email",
        "is_active",
        "created_at",
    )

    search_fields = (
        "username",
        "email",
    )

    list_filter = (
        "is_active",
    )
	# fieldsets: UserAdmin organizes the fields used to edit a user.
    # Keep the standard fields and add our own.
	# '+' means: Django config + project-specific config (such as add_fieldsets)
    fieldsets = DjangoUserAdmin.fieldsets + (
        (
            "Informations supplémentaires",
            {
                "fields": (
                    "avatar",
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


@admin.register(Party)
class PartyAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "player_1",
        "player_2",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
    )

    search_fields = (
        "player_1__username",
        "player_2__username",
    )

@admin.register(GameSession)
class GameSessionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "party",
        "status",
        "result",
        "started_at",
    )

    list_filter = (
        "status",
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