from time import sleep

from django.core.management.base import BaseCommand, CommandError

from ...check_rate import purge_expired_windows


class Command(BaseCommand):
    help = 'Remove expired rate-limit IP records; --watch runs independently of traffic.'

    def add_arguments(self, parser):
        parser.add_argument('--watch', action='store_true')
        parser.add_argument('--interval', type=int, default=30)

    def handle(self, *args, **options):
        if not 1 <= options['interval'] <= 30:
            raise CommandError('Interval must be between 1 and 30 seconds.')
        try:
            while True:
                deleted = purge_expired_windows()
                self.stdout.write(f'Expired rate windows removed: {deleted}')
                if not options['watch']:
                    return
                sleep(options['interval'])
        except KeyboardInterrupt:
            return
