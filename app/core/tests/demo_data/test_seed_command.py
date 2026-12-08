from io import StringIO
from unittest.mock import patch

from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import SimpleTestCase

from core.services.demo_data.constants import (
    DEMO_RANDOM_SEED,
    DEMO_PASSWORD,
    DEMO_USERNAMES,
    DEMO_EMAIL_DOMAIN,
)


class DemoSeedCommandTests(SimpleTestCase):

    def setUp(self):
        self.output = StringIO()

        self.result = {
            "users": 10,
            "login_activities": 620,
            "friendships": 21,
            "parties": 100,
            "game_sessions": 199,
            "chat_messages": 50,
        }

    @patch("core.management.commands.seed_demo.generate_demo_data")
    def test_command_with_default_seed(self, mock_generator):
        mock_generator.return_value = self.result

        call_command(
            "seed_demo",
            stdout=self.output,
        )

        mock_generator.assert_called_once_with(
            seed=DEMO_RANDOM_SEED,
        )

        output = self.output.getvalue()

        self.assertIn(
            "Demonstration data generated successfully.",
            output,
        )

        for name, count in self.result.items():
            self.assertIn(f"{name}: {count}", output)

        for username in DEMO_USERNAMES:
            email = f"{username.lower()}@{DEMO_EMAIL_DOMAIN}"
            self.assertIn(email, output)

        self.assertIn(
            f"Password: {DEMO_PASSWORD}",
            output,
        )

    @patch("core.management.commands.seed_demo.generate_demo_data")
    def test_command_with_custom_seed(self, mock_generator):
        mock_generator.return_value = self.result

        call_command(
            "seed_demo",
            "--seed",
            "123",
            stdout=self.output,
        )

        mock_generator.assert_called_once_with(seed=123)

    @patch("core.management.commands.seed_demo.generate_demo_data")
    def test_validation_error_is_converted_to_command_error(
        self,
        mock_generator,
    ):
        mock_generator.side_effect = ValidationError(
            "Demo account already exists."
        )

        with self.assertRaisesMessage(
            CommandError,
            "Demo account already exists.",
        ):
            call_command(
                "seed_demo",
                stdout=self.output,
            )

        self.assertNotIn(
            "Demonstration data generated successfully.",
            self.output.getvalue(),
        )
