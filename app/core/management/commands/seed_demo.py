from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError

from core.services.demo_data import (
    generate_demo_data,
    DEMO_PASSWORD,
    DEMO_RANDOM_SEED,
    DEMO_EMAIL_DOMAIN,
    DEMO_USERNAMES,
)

#base command fournit plusieurs args par defaut et les gère avec argparse : 
# --help, version, verbosity, settings, traceback, no-color
# (testé avec --help seulement pour l'instant)
class Command(BaseCommand):
    help = "Generate demonstration data for Transcendence."

    def add_arguments(self, parser):
        #ajoute args input aux args gérés de base déjà par django
        parser.add_argument(
            "--seed",
            type=int,
            default=DEMO_RANDOM_SEED,
            help="Random seed used to generate demonstration data.",
        )
        #make seed-demo ARGS="--seed 123"
    def handle(self, *args, **options):
        self.stdout.write("Generating demonstration data...")

        try:
            result = generate_demo_data(
                seed=options["seed"],
            )

        except ValidationError as exc:
            raise CommandError(str(exc)) from exc

        self.stdout.write(
            self.style.SUCCESS(
                "Demonstration data generated successfully."
            )
        )

        for name, count in result.items():
            self.stdout.write(f"  {name}: {count}")

        self.stdout.write("")
        self.stdout.write("Demo accounts:")

        for username in DEMO_USERNAMES:
            email = f"{username.lower()}@{DEMO_EMAIL_DOMAIN}"
            self.stdout.write(f"  {email}")

        self.stdout.write("")
        self.stdout.write(f"Password: {DEMO_PASSWORD}")