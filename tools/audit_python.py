"""Check installed distribution versions against PyPI and OSV advisories.

This is a known-vulnerability check, not a source-code audit. Network/service
failures fail the check instead of being reported as an empty vulnerability set.
"""
import importlib.metadata
import json
import urllib.parse
import urllib.request


def main():
    findings = 0
    distributions = sorted(importlib.metadata.distributions(),
                           key=lambda item: item.metadata['Name'].lower())
    query = {'queries': [{'package': {'name': dist.metadata['Name'], 'ecosystem': 'PyPI'},
                           'version': dist.version} for dist in distributions]}
    request = urllib.request.Request('https://api.osv.dev/v1/querybatch',
                                     data=json.dumps(query).encode('utf-8'),
                                     headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(request, timeout=25) as response:
        results = json.load(response)['results']
    if len(results) != len(distributions):
        raise ValueError('Incomplete OSV response')
    if any('error' in item or item.get('next_page_token') for item in results):
        raise ValueError('Incomplete OSV result; errors/pagination must not pass the audit')
    for dist, osv in zip(distributions, results):
        name, version = dist.metadata['Name'], dist.version
        url = ('https://pypi.org/pypi/' + urllib.parse.quote(name, safe='') +
               '/' + urllib.parse.quote(version, safe='') + '/json')
        with urllib.request.urlopen(url, timeout=25) as response:
            data = json.load(response)
        issues = sorted({issue['id'] for issue in data['vulnerabilities']
                         if not issue.get('withdrawn')})
        issues = sorted(set(issues) | {issue['id'] for issue in osv.get('vulns', [])})
        findings += len(issues)
        print(json.dumps({'package': name, 'version': version,
                          'known_vulnerabilities': issues}))
    return 1 if findings else 0


if __name__ == '__main__':
    raise SystemExit(main())
