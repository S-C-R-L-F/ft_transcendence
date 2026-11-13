
from django.core.management.base import BaseCommand

from core.models import Party, PartyStatus
from core.services.party import expire_inactive_party


class Command(BaseCommand):
    help = "Retire les lobbies inactifs du morpion."

    def handle(self, *args, **options):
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

        self.stdout.write(
            self.style.SUCCESS(
                f"Nettoyage terminé : {deleted} supprimé(s), "
                f"{closed} fermé(s), {unchanged} inchangé(s)."
            )
        )
