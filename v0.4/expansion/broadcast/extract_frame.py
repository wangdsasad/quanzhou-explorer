"""Extract one public-page MP4 still in memory, mapping only its video stream.

The only media output is one JPEG written to stdout. No source video, audio
stream, playlist, segment, or image is written to disk. This intentionally
uses the source URL already exposed by the supplied public article HTML.
"""
import base64
import html
import io
import json
import re
import subprocess
import sys
from urllib.parse import urljoin

import requests
from PIL import Image

page_url, seconds_text = sys.argv[1], sys.argv[2]
seconds = float(seconds_text)
if seconds < 0:
    raise SystemExit("negative time is not valid")
page = requests.get(page_url, timeout=20)
page.raise_for_status()
matches = re.findall(
    r"<source\b[^>]*\bsrc=[\"']([^\"']+\.mp4(?:\?[^\"']*)?)[\"']",
    page.text,
    flags=re.I | re.S,
)
if not matches:
    matches = re.findall(
        r"<video\b[^>]*\bsrc=[\"']([^\"']+\.mp4(?:\?[^\"']*)?)[\"']",
        page.text,
        flags=re.I | re.S,
    )
if not matches:
    # Some official pages publish the MP4 as an ordinary attachment link.
    matches = re.findall(
        r"<a\b[^>]*\bhref=[\"']([^\"']+\.mp4(?:\?[^\"']*)?)[\"']",
        page.text,
        flags=re.I | re.S,
    )
if not matches:
    raise SystemExit("public page did not expose an MP4 player source or attachment; stopped")
source_url = urljoin(page.url, html.unescape(matches[0]).replace("&amp;", "&"))

command = [
    "ffmpeg", "-hide_banner", "-loglevel", "error", "-i", source_url,
    "-ss", seconds_text, "-map", "0:v:0", "-an", "-frames:v", "1",
    "-vf", "scale=320:-2,format=yuvj420p", "-f", "image2pipe", "-vcodec", "mjpeg",
    "-threads:v", "1", "-strict", "-1", "-q:v", "5", "pipe:1",
]
try:
    result = subprocess.run(command, capture_output=True, timeout=90, check=False)
except subprocess.TimeoutExpired:
    raise SystemExit("frame extraction timed out after 90 seconds; source stopped without retry")
if result.returncode != 0 or not result.stdout.startswith(b"\xff\xd8"):
    error = result.stderr.decode("utf-8", errors="replace")[-1200:]
    raise SystemExit(f"frame extraction failed; source not retried; {error}")
try:
    picture = Image.open(io.BytesIO(result.stdout)).convert("RGB")
    picture.thumbnail((320, 240))
    output = io.BytesIO()
    picture.save(output, format="JPEG", quality=60, optimize=True)
except Exception as error:
    raise SystemExit(f"in-memory JPEG normalization failed; source not retried; {error}")
print(json.dumps({
    "seconds": seconds,
    "mime": "image/jpeg",
    "stream_map": "0:v:0",
    "audio_output": "disabled (-an)",
    "image_base64": base64.b64encode(output.getvalue()).decode("ascii"),
}))
