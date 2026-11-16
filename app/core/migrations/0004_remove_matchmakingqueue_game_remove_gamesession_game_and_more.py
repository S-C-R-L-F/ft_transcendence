
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0003_alter_user_managers"),
    ]

    operations = [
        migrations.DeleteModel(
            name="MatchmakingQueue",
        ),
        migrations.DeleteModel(
            name="GameSessionParticipant",
        ),
        migrations.DeleteModel(
            name="PartyMember",
        ),
        migrations.DeleteModel(
            name="GameSession",
        ),
        migrations.DeleteModel(
            name="Party",
        ),
        migrations.DeleteModel(
            name="Game",
        ),
    ]
