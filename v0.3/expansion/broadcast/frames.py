"""Request timestamped JPEG snapshots from QZTV's published OSS player URLs.

This script never requests an MP4 or HLS media segment. It reads the public
article markup, asks the same media object for an OSS video/snapshot JPEG,
checks that the response is an image, and writes JSON with base64 image data
to stdout. No media or image is written to disk.

Usage:
    python frames.py <article-url> <seconds> [seconds ...]

Only use this with a page that already exposes its video URL and snapshot
poster transformation. If the host rejects a snapshot request, stop on that
source instead of changing signatures, headers, or access controls.
"""

from __future__ import annotations

import base64
import html
import json
import re
import sys
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import requests


def find_video_url(page_html: str) -> str:
    """Return the first MP4 source exposed in an article's video element."""
    patterns = (
        r'<source\b[^>]*\bsrc=["\']([^"\']+\.mp4(?:\?[^"\']*)?)["\']',
        r'<video\b[^>]*\bsrc=["\']([^"\']+\.mp4(?:\?[^"\']*)?)["\']',
    )
    for pattern in patterns:
        match = re.search(pattern, page_html, flags=re.IGNORECASE | re.DOTALL)
        if match:
            return html.unescape(match.group(1)).replace("&amp;", "&")
    raise ValueError("No public MP4 source was exposed in the article markup")


def snapshot_url(video_url: str, milliseconds: int) -> str:
    """Append the public OSS snapshot transformation without altering tokens."""
    parts = urlsplit(video_url)
    query = parse_qsl(parts.query, keep_blank_values=True)
    # A modest width keeps the in-memory inspection payload small while still
    # showing building and street relationships clearly.
    query.append(("x-oss-process", f"video/snapshot,t_{milliseconds},f_jpg,w_640,m_fast"))
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), ""))


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__.strip(), file=sys.stderr)
        return 2

    page_url = sys.argv[1]
    try:
        seconds = [float(value) for value in sys.argv[2:]]
    except ValueError:
        print("timestamps must be numeric seconds", file=sys.stderr)
        return 2

    session = requests.Session()
    page_response = session.get(page_url, timeout=20)
    page_response.raise_for_status()
    video_url = find_video_url(page_response.text)

    for second in seconds:
        if second < 0:
            print(json.dumps({"time": second, "error": "negative timestamp"}))
            continue
        milliseconds = round(second * 1000)
        url = snapshot_url(video_url, milliseconds)
        try:
            response = session.get(url, timeout=20)
            content_type = response.headers.get("content-type", "").split(";", 1)[0].lower()
            if not response.ok:
                print(json.dumps({
                    "time": second,
                    "status": response.status_code,
                    "mime": content_type,
                    "error": "snapshot request rejected; source not retried",
                }, ensure_ascii=False))
                continue
            if content_type not in {"image/jpeg", "image/jpg", "image/png", "image/webp"}:
                print(json.dumps({
                    "time": second,
                    "status": response.status_code,
                    "mime": content_type,
                    "error": "response was not an image; source not retried",
                }, ensure_ascii=False))
                continue
            print(json.dumps({
                "time": second,
                "snapshot_time_ms": milliseconds,
                "status": response.status_code,
                "mime": content_type,
                "bytes": len(response.content),
                "image_base64": base64.b64encode(response.content).decode("ascii"),
            }, ensure_ascii=False))
        except requests.RequestException as error:
            print(json.dumps({
                "time": second,
                "error": f"{type(error).__name__}; source not retried",
            }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
