import tempfile

from django.core.files.base import ContentFile
from django.test import (
    TestCase,
    override_settings,
)
from django.urls import reverse

from core.models import User, Party, PartyStatus
from core.serializers.party import PartySerializer


class PartySerializerTest(TestCase):

    def setUp(self):
        self.temp_media = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp_media.cleanup)

        media_override = override_settings(
            MEDIA_ROOT=self.temp_media.name,
        )
        media_override.enable()
        self.addCleanup(media_override.disable)

        self.player_1 = User.objects.create_user(
            username="Karadoc",
            email="karadoc@example.com",
            password="TestPassword123!",
        )
        self.player_2 = User.objects.create_user(
            username="Perceval",
            email="perceval@example.com",
            password="TestPassword123!",
        )

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
            status=PartyStatus.PLAYING,
        )

    def test_players_have_their_own_avatars(self):
        self.player_1.avatar.save(
            "karadoc.png",
            ContentFile(b"avatar-karadoc"),
            save=True,
        )
        self.player_2.avatar.save(
            "perceval.png",
            ContentFile(b"avatar-perceval"),
            save=True,
        )

        data = PartySerializer(self.party).data

        expected_url_1 = reverse("user-avatar", kwargs={"id": self.player_1.pk})
        expected_url_1 = f"{expected_url_1}?v=karadoc.png"
        self.assertEqual(
            data["player_1"]["avatar"],
            expected_url_1,
        )
        expected_url_2 = reverse("user-avatar", kwargs={"id": self.player_2.pk})
        expected_url_2 = f"{expected_url_2}?v=perceval.png"
        self.assertEqual(
            data["player_2"]["avatar"],
            expected_url_2,
        )

    def test_player_2_without_avatar_returns_null(self):
        self.player_1.avatar.save(
            "karadoc.png",
            ContentFile(b"avatar-karadoc"),
            save=True,
        )

        data = PartySerializer(self.party).data

        self.assertIsNone(data["player_2"]["avatar"])

    def test_waiting_party_has_no_player_2(self):
        waiting_party = Party.objects.create(
            player_1=self.player_1,
            status=PartyStatus.WAITING,
        )

        data = PartySerializer(waiting_party).data

        # self.assertIsNone(data["player_2"]["avatar"] if data["player_2"] else None)
        self.assertIsNone(data["player_2"])
