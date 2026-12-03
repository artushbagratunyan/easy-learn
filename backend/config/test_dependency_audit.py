from contextlib import redirect_stdout
from importlib.util import module_from_spec, spec_from_file_location
from io import BytesIO, StringIO
import json
from pathlib import Path
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

spec = spec_from_file_location('dependency_audit', Path(__file__).resolve().parents[2] / 'tools/audit_python.py')
audit = module_from_spec(spec)
spec.loader.exec_module(audit)


class DependencyAuditTests(TestCase):
    def run_audit(self, osv, pypi):
        responses = [BytesIO(json.dumps(osv).encode()), BytesIO(json.dumps(pypi).encode())]
        dist = SimpleNamespace(metadata={'Name': 'synthetic-package'}, version='1.0')
        with patch.object(audit.importlib.metadata, 'distributions', return_value=[dist]), patch.object(
            audit.urllib.request, 'urlopen', side_effect=responses
        ), redirect_stdout(StringIO()):
            return audit.main()

    def test_clean_responses_pass_and_active_advisory_fails(self):
        self.assertEqual(self.run_audit({'results': [{}]}, {'vulnerabilities': []}), 0)
        self.assertEqual(self.run_audit({'results': [{'vulns': [{'id': 'TEST-1'}]}]},
                                        {'vulnerabilities': []}), 1)

    def test_incomplete_or_paginated_response_cannot_pass(self):
        for results in ([], [{'error': 'unavailable'}], [{'next_page_token': 'next'}]):
            with self.assertRaises(ValueError):
                self.run_audit({'results': results}, {'vulnerabilities': []})

    def test_network_failure_is_not_an_empty_advisory_result(self):
        with patch.object(audit.urllib.request, 'urlopen', side_effect=OSError('offline')):
            with self.assertRaises(OSError):
                audit.main()
