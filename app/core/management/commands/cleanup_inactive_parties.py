import time
import logging

from django.core.management.base import BaseCommand
from django.db import close_old_connections

from core.models import Party, PartyStatus
from core.services.party import expire_inactive_party

logger = logging.getLogger(__name__)
DEFAULT_LOOP_TIME=15

class Command(BaseCommand):
    #python manage.py cleanup_inactive_parties --loop --interval=15
    def add_arguments(self, parser):
        parser.add_argument(
            "--loop",
            action="store_true",
        )
        parser.add_argument(
            "--interval",
            type=int,
            default=DEFAULT_LOOP_TIME,
        )


    def handle(self, *args, **options):
        loop = options["loop"]
        interval = options["interval"]

        if interval <= 0:
            raise ValueError("L'intervalle doit être supérieur à zéro.")

        self.stdout.write("Service démarré.")

        if not loop:
            self.cleanup()
            return

        while True:
            try:
                close_old_connections()
                self.cleanup()
            except Exception:
                logger.exception("Erreur pendant le nettoyage des lobbies.")
            finally:
                close_old_connections()
            time.sleep(interval)


    def cleanup(self):
        deleted = 0
        closed = 0
        unchanged = 0

        party_ids = list(
            Party.objects
            .exclude(status=PartyStatus.CLOSED)
            .values_list("pk", flat=True)
        )

        for party_id in party_ids:
            result = expire_inactive_party(party_id)
            if result == "deleted":
                deleted += 1
            elif result == "closed":
                closed += 1
            else:
                unchanged += 1

        # Only print a message if a lobby was cleaned up, to avoid excessive output
        if deleted > 0 or closed > 0:
            self.stdout.write(
                self.style.SUCCESS(
                    f"Nettoyage terminé : "
                    f"{deleted} supprimé(s), "
                    f"{closed} fermé(s), "
                    f"{unchanged} inchangé(s)."
                )
            )
