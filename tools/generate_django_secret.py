"""Create a NEW secret file, without printing the value or overwriting a secret."""
import argparse
import os
from pathlib import Path
import secrets


def write_secret(path):
    # O_EXCL refuses overwrite and existing symlinks. Windows still requires private ACLs.
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as stream:
        stream.write(secrets.token_urlsafe(64) + '\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    write_secret(args.output)
    print('Created a new secret file. Import it into your secret store; restrict Windows ACLs.')
