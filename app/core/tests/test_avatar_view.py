# override_settings de django pour pouvoir remplacer une config par une config de test
# => évite de supprimer les vrais avatars en base

# premier upload png : 200, fichier enregistré
# remplacement avatar : 200, ancien fichier supprimé
# image invalide : 202, success=False, avatar actuel conservé
# upload sans jwt : 401
# uplad sans csrf : 403
# upload sans fichier : 202, success=False
# échec de sauvegarde en base : nouveau fichier delete, ancien conservé

import shutil
import tempfile
from io import BytesIO
from unittest.mock import patch
from pathlib import PurePosixPath

from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse

from PIL import Image

from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from core.models.user import User


class CurrentUserAvatarTests(APITestCase):

    def setUp(self):
        # tmp dir : ne pas toucher au vrai volume
        self.media_dir = tempfile.mkdtemp() # pour les img de test uniquement
        self.override = override_settings(MEDIA_ROOT=self.media_dir)
        self.override.enable()
        # remplace temporairement MEDIA_ROOT

        self.addCleanup(self.override.disable) #addCleanup = enregistre des manip de nettoyage en fin de test
        self.addCleanup(shutil.rmtree, self.media_dir)
        # shutil.rmtree : suppr dossier temporaire et son contenu

        self.user = User.objects.create_user(
            email="avatar@example.com",
            username="AvatarUser",
            password="TestPassword123!",
        )

        self.url = reverse("current-user-avatar")
        self.client = APIClient(enforce_csrf_checks=True)

        # simulation de cookie access_token utilisé
        token = AccessToken.for_user(self.user) # génère un vrai access token simplejwt pour le user de test
        self.client.cookies[settings.JWT_ACCESS_COOKIE] = str(token)

        # init CSRF
        self.client.get(reverse("csrf"))
        self.csrf_token = self.client.cookies["csrftoken"].value

    def create_image(self):
        # créé une image PNG en buffer
        buffer = BytesIO()
        Image.new("RGB", (64, 64)).save(buffer, format="PNG")

        return SimpleUploadedFile(
            "avatar.png",
            buffer.getvalue(),
            content_type="image/png",
        )

    def upload_avatar(self, image=None):
        if image is None:
            image = self.create_image()

        return self.client.put(
            self.url,
            {"avatar": image},
            format="multipart",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

    # premier upload png : 200, fichier enregistré et associé au compte
    def test_upload_avatar_success(self):
        response = self.upload_avatar()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIs(response.data["success"], True)
        self.assertEqual(response.data["detail"], "Avatar mis à jour.")
        self.user.refresh_from_db() # recharge l'utilisateur depuis mariadb

        self.assertTrue(self.user.avatar)
        self.assertTrue(
            self.user.avatar.storage.exists(self.user.avatar.name)
        )

        avatar_filename = PurePosixPath(self.user.avatar.name).name
        expected_url = reverse("user-avatar", kwargs={"id": self.user.id})
        expected_url = f"{expected_url}?v={avatar_filename}"
        self.assertEqual(
            response.data["avatar"],
            expected_url,
        )

    # remplacement avatar : 200, ancien fichier supprimé
    def test_replace_avatar(self):
        self.upload_avatar()

        self.user.refresh_from_db()
        old_avatar = self.user.avatar.name

        response = self.upload_avatar()

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.user.refresh_from_db()
        new_avatar = self.user.avatar.name

        self.assertNotEqual(old_avatar, new_avatar)
        self.assertFalse(
            self.user.avatar.storage.exists(old_avatar)
        )
        self.assertTrue(
            self.user.avatar.storage.exists(new_avatar)
        )

    # image invalide : 400, avatar actuel conservé
    def test_invalid_image_keeps_old_avatar(self):
        self.upload_avatar()

        self.user.refresh_from_db()
        old_avatar = self.user.avatar.name

        #SimpleUploadedFile simule un fichier envoyé par un user
        invalid_file = SimpleUploadedFile(
            "fake.png",
            b"not an image",
            content_type="image/png",
        )

        response = self.upload_avatar(invalid_file)

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertEqual(response.data["detail"], "Le fichier avatar est invalide.")
        self.assertIn("avatar", response.data["errors"])

        self.user.refresh_from_db()
        self.assertEqual(self.user.avatar.name, old_avatar)
        self.assertTrue(
            self.user.avatar.storage.exists(old_avatar)
        )

    # upload sans jwt : 401
    def test_upload_without_authentication(self):
        self.client.cookies.pop(settings.JWT_ACCESS_COOKIE, None)

        response = self.upload_avatar()

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    # upload sans csrf : 403
    def test_upload_without_csrf(self):
        response = self.client.put(
            self.url,
            {"avatar": self.create_image()},
            format="multipart",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    # upload sans fichier : 400
    def test_upload_without_file(self):
        response = self.client.put(
            self.url,
            {},
            format="multipart",
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIs(response.data["success"], False)
        self.assertIn("avatar", response.data["errors"])

    # échec de sauvegarde en base : nouveau fichier delete, ancien conservé
    def test_database_error_keeps_old_avatar(self):
        self.upload_avatar()

        self.user.refresh_from_db()
        old_avatar = self.user.avatar.name
        storage = self.user.avatar.storage

        # simuler une erreur lors de user.save() : patch remplace une méthode pour générer une erreur
        with patch.object(User, "save", side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                self.upload_avatar()

        self.user.refresh_from_db()

        self.assertEqual(self.user.avatar.name, old_avatar)
        self.assertTrue(storage.exists(old_avatar))

        # Aucun nouveau fichier ne doit rester dans avatars/
        self.assertEqual(
            storage.listdir("avatars")[1],
            [old_avatar.split("/")[-1]],
        )

    
    # DELETE : supprime la référence en BDD et le fichier
    def test_delete_avatar_success(self):
        self.upload_avatar()

        self.user.refresh_from_db()
        old_avatar = self.user.avatar.name
        storage = self.user.avatar.storage

        response = self.client.delete(
            self.url,
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIs(response.data["success"], True)
        self.assertEqual(response.data["detail"], "Avatar supprimé.")
        self.user.refresh_from_db()
        self.assertFalse(self.user.avatar)
        self.assertFalse(storage.exists(old_avatar))

    # DELETE répété : doit toujours fonctionner
    def test_delete_avatar_twice(self):
        self.upload_avatar()

        for _ in range(2):
            response = self.client.delete(
                self.url,
                HTTP_X_CSRFTOKEN=self.csrf_token,
            )
            self.assertEqual(response.status_code, status.HTTP_200_OK)
            self.assertIs(response.data["success"], True)
            self.assertEqual(response.data["detail"], "Avatar supprimé.")

        self.user.refresh_from_db()
        self.assertFalse(self.user.avatar)

    # DELETE sans authentification
    def test_delete_without_authentication(self):
        self.client.cookies.pop(settings.JWT_ACCESS_COOKIE, None)

        response = self.client.delete(
            self.url,
            HTTP_X_CSRFTOKEN=self.csrf_token,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    # DELETE sans CSRF
    def test_delete_without_csrf(self):
        self.upload_avatar()

        response = self.client.delete(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.user.refresh_from_db()
        self.assertTrue(self.user.avatar)

    # Erreur en BDD : l'ancien fichier doit être conservé
    def test_delete_database_error(self):
        self.upload_avatar()

        self.user.refresh_from_db()
        old_avatar = self.user.avatar.name
        storage = self.user.avatar.storage

        with patch.object(User, "save", side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                self.client.delete(
                    self.url,
                    HTTP_X_CSRFTOKEN=self.csrf_token,
                )

        self.user.refresh_from_db()

        self.assertEqual(self.user.avatar.name, old_avatar)
        self.assertTrue(storage.exists(old_avatar))

    def test_avatar_url_changes_after_upload(self):
        first_response = self.upload_avatar()
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)
        first_avatar_url = first_response.data["avatar"]

        second_response = self.upload_avatar()
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)
        second_avatar_url = second_response.data["avatar"]

        self.assertNotEqual(first_avatar_url, second_avatar_url)