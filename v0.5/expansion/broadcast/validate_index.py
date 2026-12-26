"""Validate the broadcast frame index without contacting any source."""

from __future__ import annotations

import json
import re
from pathlib import Path


INDEX = Path(__file__).with_name("index.json")
TIME_RE = re.compile(r"^\d{2}:\d{2}:\d{2}$")
GROUPS = {"fz", "lc", "jn", "js"}
KINDS = {"frame", "preview", "photo", "map", "text", "lead"}


def main() -> int:
    records = json.loads(INDEX.read_text(encoding="utf-8"))
    if not isinstance(records, list):
        raise SystemExit("index.json must contain an array")

    errors: list[str] = []
    expansion_dir = INDEX.parent.parent
    place_ids_by_group: dict[str, set[str]] = {}
    for group in GROUPS:
        place_file = expansion_dir / group / "places.json"
        if place_file.exists():
            entries = json.loads(place_file.read_text(encoding="utf-8"))
            place_ids_by_group[group] = {
                item.get("id") for item in entries if isinstance(item, dict) and item.get("id")
            }

    for number, record in enumerate(records, start=1):
        prefix = f"record {number}"
        if not isinstance(record, dict):
            errors.append(f"{prefix}: expected object")
            continue
        for field in ("group", "url", "title", "kind", "time", "note", "params"):
            if field not in record:
                errors.append(f"{prefix}: missing {field}")
        if record.get("group") not in GROUPS:
            errors.append(f"{prefix}: invalid group {record.get('group')!r}")
        elif record.get("placeId"):
            group = record["group"]
            if group not in place_ids_by_group:
                errors.append(f"{prefix}: no places.json found for group {group!r}")
            elif record["placeId"] not in place_ids_by_group[group]:
                errors.append(f"{prefix}: {record['placeId']!r} does not exist in {group}/places.json")
        if not record.get("placeId") and not record.get("town"):
            errors.append(f"{prefix}: placeId or town is required")
        if not isinstance(record.get("url"), str) or not record["url"].startswith("https://"):
            errors.append(f"{prefix}: url must be HTTPS")
        if record.get("kind") not in KINDS:
            errors.append(f"{prefix}: invalid kind {record.get('kind')!r}")
        if not isinstance(record.get("time"), str) or not TIME_RE.fullmatch(record["time"]):
            errors.append(f"{prefix}: time must use HH:MM:SS")
        if not isinstance(record.get("note"), str) or not record["note"].strip():
            errors.append(f"{prefix}: note must be non-empty text")
        if not isinstance(record.get("params"), dict) or not record["params"]:
            errors.append(f"{prefix}: params must be a non-empty object")

    if errors:
        raise SystemExit("\n".join(errors))
    print(f"OK: {len(records)} records, groups={','.join(sorted({r['group'] for r in records}))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
