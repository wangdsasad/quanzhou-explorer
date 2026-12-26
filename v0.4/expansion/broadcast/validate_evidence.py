"""Validate the v0.4 broadcast frame-evidence JSON schema."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PATH = ROOT / "evidence.json"
TOWNS = {
    "丰泽街道", "泉秀街道", "东湖街道", "北峰街道", "华大街道", "城东街道", "临海街道",
    "开元街道", "鲤中街道", "海滨街道", "江南街道", "浮桥街道", "金龙街道", "常泰街道",
    "青阳街道", "西园街道", "罗山街道", "新塘街道", "灵源街道", "池店镇", "西滨镇",
    "紫帽镇", "磁灶镇", "内坑镇", "东石镇", "永和镇", "英林镇", "龙湖镇",
}
REQUIRED = {
    "id", "town", "street", "platform", "title", "url", "time", "kind", "note",
    "params", "locate", "confidence",
}
TIME_RE = re.compile(r"^\d{2}:\d{2}:\d{2}$")


def main() -> int:
    records = json.loads(PATH.read_text(encoding="utf-8"))
    errors = []
    if not isinstance(records, list):
        print("FAIL evidence.json must be a top-level array")
        return 1

    seen = set()
    for index, row in enumerate(records):
        where = f"row {index}"
        if not isinstance(row, dict):
            errors.append(f"{where}: expected object")
            continue
        missing = REQUIRED - row.keys()
        if missing:
            errors.append(f"{where}: missing {', '.join(sorted(missing))}")
        identifier = row.get("id")
        if not isinstance(identifier, str) or not identifier.strip():
            errors.append(f"{where}: id must be a non-empty string")
        elif identifier in seen:
            errors.append(f"{where}: duplicate id {identifier}")
        else:
            seen.add(identifier)
        if row.get("town") not in TOWNS:
            errors.append(f"{where}: town must be one of the 28 target names")
        if not isinstance(row.get("street"), str) or not row["street"].strip():
            errors.append(f"{where}: street must be non-empty")
        url = row.get("url")
        if not isinstance(url, str) or not url.startswith("https://"):
            errors.append(f"{where}: url must use https")
        if not isinstance(row.get("time"), str) or not TIME_RE.fullmatch(row["time"]):
            errors.append(f"{where}: time must use HH:MM:SS")
        if row.get("kind") not in {"frame", "preview"}:
            errors.append(f"{where}: kind must be frame or preview")
        if row.get("confidence") not in {"high", "medium", "low"}:
            errors.append(f"{where}: confidence must be high, medium, or low")
        if not isinstance(row.get("params"), dict) or not row["params"]:
            errors.append(f"{where}: params must be a non-empty object")
        for key in ("platform", "title", "note", "locate"):
            if not isinstance(row.get(key), str) or not row[key].strip():
                errors.append(f"{where}: {key} must be non-empty")
        if ("lon" in row) != ("lat" in row):
            errors.append(f"{where}: lon and lat must be supplied together")

    if errors:
        print("FAIL")
        print("\n".join(errors))
        return 1
    print(f"OK {len(records)} records; {len(seen)} unique ids; all required fields valid")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
