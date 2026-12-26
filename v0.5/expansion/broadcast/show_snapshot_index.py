"""Render one public QZTV MP4 element's JPEG snapshot, in memory only.

Usage: python show_snapshot_index.py <article-url> <video-index> <seconds>

The selected MP4 must already appear in a <video> or <source> element in the
public page HTML. This script requests only QZTV's public JPEG snapshot
transform, never the MP4 stream or any audio track, and writes no image file.
"""
import base64
import io
import json
import sys
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup
from PIL import Image

from frames import snapshot_url


def main() -> int:
    if len(sys.argv) != 4:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    page_url = sys.argv[1]
    try:
        video_index = int(sys.argv[2])
        second = float(sys.argv[3])
    except ValueError:
        print("video-index must be an integer and seconds numeric", file=sys.stderr)
        return 2
    if video_index < 0 or second < 0:
        print("video-index and seconds must be non-negative", file=sys.stderr)
        return 2

    page = requests.get(page_url, timeout=20)
    page.raise_for_status()
    videos = BeautifulSoup(page.content, "html.parser").find_all("video")
    if video_index >= len(videos):
        raise SystemExit(f"No public video element at index {video_index}; found {len(videos)}")
    video = videos[video_index]
    source = video.get("src")
    if not source:
        child = video.find("source")
        source = child.get("src") if child else None
    if not source:
        raise SystemExit("Selected public video element has no explicit media source")
    source = urljoin(page_url, source)

    snapshot = requests.get(snapshot_url(source, round(second * 1000)), timeout=20)
    mime = snapshot.headers.get("content-type", "").split(";", 1)[0].lower()
    if not snapshot.ok or mime not in {"image/jpeg", "image/jpg", "image/png", "image/webp"}:
        raise SystemExit(f"Snapshot unavailable: status={snapshot.status_code} mime={mime}")
    image = Image.open(io.BytesIO(snapshot.content)).convert("RGB")
    image.thumbnail((320, 180))
    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=52, optimize=True)
    print(json.dumps({
        "video_index": video_index,
        "time_seconds": second,
        "mime": "image/jpeg",
        "image_base64": base64.b64encode(buffer.getvalue()).decode("ascii"),
    }))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
