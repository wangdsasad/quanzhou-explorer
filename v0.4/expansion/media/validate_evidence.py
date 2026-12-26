#!/usr/bin/env python3
"""Validate the round-two media observation array without network access."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

TARGET_TOWNS = {
    "丰泽街道", "泉秀街道", "东湖街道", "北峰街道", "华大街道", "城东街道", "临海街道",
    "开元街道", "鲤中街道", "海滨街道", "江南街道", "浮桥街道", "金龙街道", "常泰街道",
    "青阳街道", "西园街道", "罗山街道", "新塘街道", "灵源街道", "池店镇", "西滨镇", "紫帽镇",
    "磁灶镇", "内坑镇", "东石镇", "永和镇", "英林镇", "龙湖镇",
}
TIME_RE = re.compile(r"^\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?$")
REQUIRED = {
    "id", "town", "street", "platform", "title", "url", "time", "kind",
    "note", "params", "locate", "confidence",
}
FORBIDDEN_MEDIA_FIELDS = {"jpeg_base64", "audio_base64", "video_base64", "media_bytes"}


def validate(path: Path) -> list[str]:
    errors: list[str] = []
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(data, list):
        return ["top-level JSON value must be an array"]

    seen: set[str] = set()
    for index, row in enumerate(data):
        label = f"[{index}]"
        if not isinstance(row, dict):
            errors.append(f"{label} must be an object")
            continue
        missing = REQUIRED - row.keys()
        if missing:
            errors.append(f"{label} missing fields: {', '.join(sorted(missing))}")
        identifier = row.get("id")
        if not isinstance(identifier, str) or not identifier.strip():
            errors.append(f"{label}.id must be a non-empty string")
        elif identifier in seen:
            errors.append(f"duplicate id: {identifier}")
        else:
            seen.add(identifier)

        town = row.get("town")
        if town not in TARGET_TOWNS:
            errors.append(f"{label}.town must be one of the 28 exact target names")
        if row.get("kind") not in {"frame", "preview"}:
            errors.append(f"{label}.kind must be frame or preview")
        if row.get("confidence") not in {"high", "medium", "low"}:
            errors.append(f"{label}.confidence must be high, medium, or low")
        if not isinstance(row.get("time"), str) or not TIME_RE.fullmatch(row["time"]):
            errors.append(f"{label}.time must be HH:MM:SS with optional milliseconds")
        if not isinstance(row.get("url"), str) or not row["url"].startswith("https://"):
            errors.append(f"{label}.url must be an https URL")
        if not isinstance(row.get("params"), dict) or not row["params"]:
            errors.append(f"{label}.params must be a non-empty object")
        for field in ("street", "platform", "title", "note", "locate"):
            if not isinstance(row.get(field), str) or not row[field].strip():
                errors.append(f"{label}.{field} must be a non-empty string")
        place_id = row.get("place_id")
        if place_id is not None and (not isinstance(place_id, str) or not place_id.strip()):
            errors.append(f"{label}.place_id must be a non-empty string when present")

    def find_forbidden(value: object, path_label: str = "root") -> None:
        if isinstance(value, dict):
            for key, child in value.items():
                if key in FORBIDDEN_MEDIA_FIELDS:
                    errors.append(f"{path_label}.{key} must not embed third-party media")
                find_forbidden(child, f"{path_label}.{key}")
        elif isinstance(value, list):
            for index, child in enumerate(value):
                find_forbidden(child, f"{path_label}[{index}]")

    find_forbidden(data)
    return errors


def main() -> int:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("evidence.json")
    try:
        errors = validate(path)
    except (OSError, json.JSONDecodeError) as error:
        print(f"FAIL {error}")
        return 1
    if errors:
        for error in errors:
            print(f"FAIL {error}")
        return 1
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    towns = len({row["town"] for row in rows})
    print(f"PASS observations={len(rows)} towns={towns} embedded_media=0")
    return 0


if __name__ == "__main__":
    sys.exit(main())
