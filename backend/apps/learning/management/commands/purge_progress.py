from time import sleep

from django.core.management.base import BaseCommand, CommandError

from ...progress import purge_progress


class Command(BaseCommand):
    help = "Purge expired guests, attempts and replay records; optionally run continuously."

    def add_arguments(self, parser):
        parser.add_argument("--watch", action="store_true")
        parser.add_argument("--interval", type=int, default=3600)

    def handle(self, *args, **options):
        if not 1 <= options["interval"] <= 3600:
            raise CommandError("Interval must be between 1 and 3600 seconds.")
        try:
            while True:
                counts = purge_progress()
                self.stdout.write(f"Expired progress removed: {counts}")
                if not options["watch"]:
                    return
                sleep(options["interval"])
        except KeyboardInterrupt:
            return
