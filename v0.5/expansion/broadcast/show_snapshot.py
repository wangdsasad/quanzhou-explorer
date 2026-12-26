"""Render one already-public QZTV snapshot for visual inspection, in memory."""
import base64
import io
import json
import sys
import requests
from PIL import Image
from frames import find_video_url, snapshot_url

page_url, second = sys.argv[1], float(sys.argv[2])
page = requests.get(page_url, timeout=20)
page.raise_for_status()
video_url = find_video_url(page.text)
response = requests.get(snapshot_url(video_url, round(second * 1000)), timeout=20)
mime = response.headers.get("content-type", "").split(";", 1)[0].lower()
if not response.ok or mime not in {"image/jpeg", "image/jpg", "image/png", "image/webp"}:
    raise SystemExit(f"Snapshot unavailable: status={response.status_code} mime={mime}")
image = Image.open(io.BytesIO(response.content)).convert("RGB")
image.thumbnail((256, 180))
buffer = io.BytesIO()
image.save(buffer, format="JPEG", quality=50, optimize=True)
print(json.dumps({"time": second, "mime": "image/jpeg", "image_base64": base64.b64encode(buffer.getvalue()).decode("ascii")}))
