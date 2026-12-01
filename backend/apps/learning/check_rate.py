from ipaddress import IPv6Address, ip_address
from math import ceil
from time import time
from django.db import IntegrityError

from .models import CheckRateWindow

CHECKS_PER_MINUTE = 10
WINDOW_SECONDS = 60


def peer_key(remote_addr):
    try:
        address = ip_address(remote_addr)
    except ValueError:
        return ""
    if isinstance(address, IPv6Address):
        address = address.ipv4_mapped or IPv6Address(int(address))
    return str(address)


def check_retry_after(remote_addr):
    peer = peer_key(remote_addr)
    windows = CheckRateWindow.objects
    for _ in range(8):
        window = windows.filter(pk=peer).first()
        now = time()
        if window is None:
            windows.filter(expires_at__lte=now).delete()
            try:
                _, created = windows.get_or_create(
                    pk=peer, defaults={"timestamps": [now], "expires_at": now + WINDOW_SECONDS},
                )
            except IntegrityError:
                created = False
            if created:
                return None
            continue

        recent = [timestamp for timestamp in window.timestamps if timestamp > now - WINDOW_SECONDS]
        if len(recent) >= CHECKS_PER_MINUTE:
            return max(1, ceil(recent[0] + WINDOW_SECONDS - now))

        if windows.filter(pk=peer, timestamps=window.timestamps).update(
            timestamps=[*recent, now], expires_at=now + WINDOW_SECONDS,
        ):
            return None
    # Fail closed if repeated contention prevents an atomic reservation.
    return WINDOW_SECONDS
