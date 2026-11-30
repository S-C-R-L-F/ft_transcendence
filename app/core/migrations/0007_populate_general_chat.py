
from django.conf import settings
from django.db import migrations


def populate_general_chat(apps, schema_editor):
    db_alias = schema_editor.connection.alias

    ChatConversation = apps.get_model("core", "ChatConversation")
    ChatConversationMember = apps.get_model(
        "core", "ChatConversationMember"
    )
    User = apps.get_model(settings.AUTH_USER_MODEL)

    general, _ = ChatConversation.objects.using(db_alias).get_or_create(
        type="GENERAL",
        defaults={"name": "General Chat"},
    )

    user_ids = User.objects.using(db_alias).values_list(
        "pk", flat=True
    ).iterator()

    ChatConversationMember.objects.using(db_alias).bulk_create(
        (
            ChatConversationMember(
                conversation_id=general.pk,
                user_id=user_id,
            )
            for user_id in user_ids
        ),
        ignore_conflicts=True,
        batch_size=500,
    )


class Migration(migrations.Migration):
    dependencies = [
        ("core", "0006_change_chatconversation_type"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.RunPython(
            populate_general_chat,
            migrations.RunPython.noop,
        ),
    ]
