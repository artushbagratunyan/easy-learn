"""Check installed distribution versions against PyPI's published advisories.

This is a known-vulnerability check, not a source-code audit. Network/service
failures fail the check instead of being reported as an empty vulnerability set.
"""
import importlib.metadata
import json
import urllib.parse
import urllib.request


def main():
    findings = 0
    for dist in sorted(importlib.metadata.distributions(),
                       key=lambda item: item.metadata['Name'].lower()):
        name, version = dist.metadata['Name'], dist.version
        url = ('https://pypi.org/pypi/' + urllib.parse.quote(name, safe='') +
               '/' + urllib.parse.quote(version, safe='') + '/json')
        with urllib.request.urlopen(url, timeout=25) as response:
            data = json.load(response)
        issues = sorted({issue['id'] for issue in data['vulnerabilities']
                         if not issue.get('withdrawn')})
        findings += len(issues)
        print(json.dumps({'package': name, 'version': version,
                          'known_vulnerabilities': issues}))
    return 1 if findings else 0


if __name__ == '__main__':
    raise SystemExit(main())
