"""Expose the approved wire/trace reachability conflict without code execution."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def encoded(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode('utf-8')


def main():
    snapshot = {'stdout': ['😀' * 128, 'x' * 128, 'y' * 128, 'z' * 128, ''], 'values': {}}
    remaining = 1024 - len(encoded(snapshot))
    assert 0 <= remaining <= 128
    snapshot['stdout'][-1] = 'r' * remaining
    assert len(encoded(snapshot)) == 1024
    assert len(snapshot['stdout']) <= 16
    assert all(len(value) <= 128 and len(value.encode('utf-8')) <= 512 for value in snapshot['stdout'])
    assert sum(len(v.encode('utf-8')) + 1 for v in snapshot['stdout']) <= 4096
    trace = [snapshot for _ in range(64)]
    trace_bytes = sum(len(encoded(item)) for item in trace)
    assert trace_bytes == 65536
    wire_bytes = len(encoded({'trace': trace, 'snapshot': snapshot}))
    assert wire_bytes > 8192
    result = dict(status='RESOLVED_OWNER_APPROVED_VARIANT_1',
        trace_snapshots=64,each_snapshot_bytes=1024,trace_payload_bytes=trace_bytes,
        full_fixture_including_trace_bytes=wire_bytes,approved_full_fixture_limit=8192,
        proof='A complete wire representation containing a 65536-byte trace cannot be <=8192 bytes. Keeping both caps makes the positive trace N unreachable in this interpretation.',
        resolution='Owner approved variant1: public snapshot/return8192, private trace65536, combined memory262144; independent N/N+1 and fail closed. Trace never crosses Attempt API/persistence. See25-final-06b-approval.md.',
        limits_changed=False,source_execution=False)
    path=ROOT/'docs/final-sprint/evidence/final06b-limit-scope.json'
    path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n','utf-8')
    print(json.dumps(result,ensure_ascii=False,indent=2))


if __name__ == '__main__':
    main()
