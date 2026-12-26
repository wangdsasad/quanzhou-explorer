#!/usr/bin/env python3
"""Validate the media evidence index without accessing the network."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ALLOWED_KINDS = {"frame", "preview", "photo", "map", "text", "lead"}
TIME_RE = re.compile(r"^\d{2,}:\d{2}(?:\.\d{1,3})?$")
FORBIDDEN_MEDIA_FIELDS = {"jpeg_base64", "audio_base64", "video_base64", "media_bytes"}


def validate(path: Path) -> list[str]:
    errors: list[str] = []
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("schema_version") != 1:
        errors.append("schema_version must equal 1")

    items = data.get("items")
    if not isinstance(items, list) or not items:
        errors.append("items must be a non-empty array")
        return errors

    seen_ids: set[str] = set()
    valid_groups = {"fz", "lc", "jn", "js"}
    for index, item in enumerate(items):
        label = f"items[{index}]"
        item_id = item.get("id")
        if not isinstance(item_id, str) or not item_id:
            errors.append(f"{label}.id must be a non-empty string")
        elif item_id in seen_ids:
            errors.append(f"duplicate item id {item_id}")
        else:
            seen_ids.add(item_id)

        groups = item.get("groups")
        if not isinstance(groups, list) or not groups:
            errors.append(f"{label}.groups must be a non-empty array")
        elif any(group not in valid_groups for group in groups):
            errors.append(f"{label}.groups contains an unknown group")

        place_ids = item.get("place_ids")
        if place_ids is not None:
            if not isinstance(place_ids, list) or not place_ids:
                errors.append(f"{label}.place_ids must be a non-empty array when present")
            else:
                if any(not isinstance(place_id, str) or not place_id for place_id in place_ids):
                    errors.append(f"{label}.place_ids must contain non-empty strings")
                if isinstance(groups, list) and not any(
                    isinstance(place_id, str)
                    and any(place_id.startswith(f"{group}-") for group in groups)
                    for place_id in place_ids
                ):
                    errors.append(f"{label}.place_ids must match at least one group prefix")

        sources = item.get("sources")
        if not isinstance(sources, list) or not sources:
            errors.append(f"{label}.sources must be a non-empty array")
            continue
        for source_index, source in enumerate(sources):
            source_label = f"{label}.sources[{source_index}]"
            kind = source.get("kind")
            if kind not in ALLOWED_KINDS:
                errors.append(f"{source_label}.kind is invalid: {kind}")
            if not isinstance(source.get("url"), str) or not source["url"].startswith("https://"):
                errors.append(f"{source_label}.url must be an https URL")
            if kind in {"frame", "preview"}:
                timecode = source.get("time")
                if not isinstance(timecode, str) or not TIME_RE.fullmatch(timecode):
                    errors.append(f"{source_label}.time must be a verified timecode")
                if item.get("visual_status") != "sampled_timecoded_frames":
                    errors.append(f"{source_label} is visual evidence but item status is not sampled")
            if kind == "lead" and source.get("time") is not None:
                errors.append(f"{source_label}.time must be null for a lead")

        parameter_suggestions = item.get("parameter_suggestions", [])
        if not isinstance(parameter_suggestions, list):
            errors.append(f"{label}.parameter_suggestions must be an array")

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
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("index.json")
    try:
        errors = validate(path)
    except (OSError, json.JSONDecodeError) as error:
        print(f"FAIL {error}")
        return 1
    if errors:
        for error in errors:
            print(f"FAIL {error}")
        return 1
    data = json.loads(path.read_text(encoding="utf-8"))
    previews = sum(1 for item in data["items"] for source in item["sources"] if source["kind"] == "preview")
    leads = sum(1 for item in data["items"] for source in item["sources"] if source["kind"] == "lead")
    mapped_place_items = sum(1 for item in data["items"] if item.get("place_ids"))
    print(
        f"PASS items={len(data['items'])} timecoded_previews={previews} "
        f"leads={leads} mapped_place_items={mapped_place_items} embedded_media=0"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
