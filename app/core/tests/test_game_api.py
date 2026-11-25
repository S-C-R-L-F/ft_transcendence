
from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from core.models import (
    User,
    Party,
    PartyStatus,
    GameSession,
    GameSessionStatus,
)

class GameApiTest(TestCase):

    def setUp(self):
        self.client = APIClient()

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

        self.outsider = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

    def test_matchmaking_requires_authentication(self):
        response = self.client.post("/api/matchmaking/join/")

        self.assertIn(
            response.status_code,
            [status.HTTP_401_UNAUTHORIZED,
             status.HTTP_403_FORBIDDEN],
        )
        self.assertEqual(Party.objects.count(), 0)

    def test_matchmaking_creates_lobby(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post("/api/matchmaking/join/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], PartyStatus.WAITING)
        self.assertIsNone(response.data["player_2"])
        self.assertIsNone(response.data["session"])


    def test_join_matchmaking_twice_returns_same_party(self):
        self.client.force_authenticate(user=self.player_1)

        first = self.client.post("/api/matchmaking/join/")
        second = self.client.post("/api/matchmaking/join/")

        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(second.status_code, status.HTTP_200_OK)

        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(first.data["status"], PartyStatus.WAITING)
        self.assertEqual(Party.objects.count(), 1)

    def test_second_player_starts_game(self):
        self.client.force_authenticate(user=self.player_1)
        first = self.client.post("/api/matchmaking/join/")

        self.client.force_authenticate(user=self.player_2)
        second = self.client.post("/api/matchmaking/join/")

        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(second.data["status"], PartyStatus.PLAYING)
        self.assertEqual(GameSession.objects.count(), 1)
        self.assertEqual(second.data["session"]["board"], ".........")

    def test_player_can_read_party(self):
        self.client.force_authenticate(user=self.player_1)
        response = self.client.post("/api/matchmaking/join/")

        party_id = response.data["id"]

        detail = self.client.get(f"/api/parties/{party_id}/")

        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertEqual(detail.data["id"], party_id)

    def test_outsider_cannot_read_party(self):
        self.client.force_authenticate(user=self.player_1)
        response = self.client.post("/api/matchmaking/join/")

        party_id = response.data["id"]

        self.client.force_authenticate(user=self.outsider)
        detail = self.client.get(f"/api/parties/{party_id}/")

        self.assertEqual(detail.status_code, status.HTTP_404_NOT_FOUND)

    def test_cancel_matchmaking_via_api(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post("/api/matchmaking/join/")
        party_id = response.data["id"]

        response = self.client.delete(
            f"/api/matchmaking/{party_id}/cancel/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )
        self.assertFalse(
            Party.objects.filter(pk=party_id).exists()
        )

    def test_cannot_cancel_other_player_party(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post("/api/matchmaking/join/")
        party_id = response.data["id"]

        self.client.force_authenticate(user=self.player_2)

        response = self.client.delete(
            f"/api/matchmaking/{party_id}/cancel/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            response.data["detail"],
            "Vous ne pouvez pas annuler ce matchmaking.",
        )
        self.assertTrue(
            Party.objects.filter(pk=party_id).exists()
        )

    def test_cannot_cancel_after_match_started(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post("/api/matchmaking/join/")
        party_id = response.data["id"]

        self.client.force_authenticate(user=self.player_2)
        self.client.post("/api/matchmaking/join/")

        self.client.force_authenticate(user=self.player_1)

        response = self.client.delete(
            f"/api/matchmaking/{party_id}/cancel/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Le matchmaking est déjà terminé.")
        self.assertEqual(
            GameSession.objects.filter(party_id=party_id).count(),
            1,
        )


class GameMoveApiTest(TestCase):

    def setUp(self):
        self.client = APIClient()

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

        self.outsider = User.objects.create_user(
            username="Arthur",
            email="arthur@example.com",
            password="TestPassword123!",
        )

        self.party = Party.objects.create(
            player_1=self.player_1,
            player_2=self.player_2,
            status=PartyStatus.PLAYING,
        )

        self.session = GameSession.objects.create(
            party=self.party,
            x_player_slot=1,
        )

        self.url = f"/api/sessions/{self.session.pk}/move/"

    def test_player_x_can_play_via_api(self):
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post(
            self.url,
            {"position": 4},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["session"]["board"], "....X....")
        self.assertEqual(response.data["session"]["current_turn"], "O")

        # Vérifier aussi la sauvegarde dans MariaDB
        self.session.refresh_from_db()
        self.assertEqual(self.session.board, "....X....")

    def test_player_o_can_play_after_x(self):
        self.client.force_authenticate(user=self.player_1)
        self.client.post(self.url, {"position": 4}, format="json")

        self.client.force_authenticate(user=self.player_2)
        response = self.client.post(
            self.url,
            {"position": 0},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["session"]["board"], "O...X....")
        self.assertEqual(response.data["session"]["current_turn"], "X")

    def test_cannot_play_out_of_turn(self):
        self.client.force_authenticate(user=self.player_2)

        response = self.client.post(
            self.url,
            {"position": 4},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Ce n'est pas votre tour.")

        self.session.refresh_from_db()
        self.assertEqual(self.session.board, ".........")

    def test_cannot_play_on_occupied_cell(self):
        self.client.force_authenticate(user=self.player_1)
        self.client.post(self.url, {"position": 4}, format="json")

        self.client.force_authenticate(user=self.player_2)
        response = self.client.post(
            self.url,
            {"position": 4},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Coup invalide")

        self.session.refresh_from_db()
        self.assertEqual(self.session.board, "....X....")

    def test_invalid_position(self):
        self.client.force_authenticate(user=self.player_1)

        for position in (-1, 9, "4", True):
            with self.subTest(position=position):
                response = self.client.post(
                    self.url,
                    {"position": position},
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    status.HTTP_202_ACCEPTED,
                )
                self.assertIs(response.data["success"], False)
                self.assertEqual(
                    response.data["detail"],
                    "La position envoyée est invalide."
                )
                self.assertIn("position", response.data["errors"])

        self.session.refresh_from_db()
        self.assertEqual(self.session.board, ".........")

    def test_outsider_cannot_play(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.post(
            self.url,
            {"position": 4},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_move_requires_authentication(self):
        response = self.client.post(
            self.url,
            {"position": 4},
            format="json",
        )

        self.assertIn(
            response.status_code,
            (
                status.HTTP_401_UNAUTHORIZED,
                status.HTTP_403_FORBIDDEN,
            ),
        )

    def test_cannot_play_finished_session(self):
        self.session.status = GameSessionStatus.FINISHED
        self.session.save(update_fields=["status"])

        self.client.force_authenticate(user=self.player_1)

        response = self.client.post(
            self.url,
            {"position": 4},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "La partie n'est pas en cours.")


    def test_reconnect_via_api_returns_existing_game_state(self):
        self.client.force_authenticate(user=self.player_1)

        first = self.client.post("/api/matchmaking/join/")
        party_id = first.data["id"]

        self.client.force_authenticate(user=self.player_2)
        second = self.client.post("/api/matchmaking/join/")

        self.assertEqual(second.data["id"], party_id)

        session = GameSession.objects.get(party_id=party_id)

        GameSession.objects.filter(pk=session.pk).update(
            board="X...O....",
            current_turn="X",
        )

        #joueur 1 revient sur l'interface de matchmaking
        self.client.force_authenticate(user=self.player_1)

        response = self.client.post("/api/matchmaking/join/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], party_id)
        self.assertEqual(response.data["status"], PartyStatus.PLAYING)
        self.assertEqual(response.data["session"]["id"], session.pk)
        self.assertEqual(response.data["session"]["board"], "X...O....")
        self.assertEqual(response.data["session"]["current_turn"], "X")
        self.assertEqual(GameSession.objects.filter(party_id=party_id).count(), 1)
