#!/usr/bin/env python3
"""Return selected stills from a public CCTV HLS video without saving media.

Only the public video playlist is used. The separate audio playlist is never
requested. Encrypted playlists or playlists that declare an audio rendition
are rejected. JPEG frames are emitted as base64 JSON on stdout so callers can
inspect them in memory and discard them immediately.
"""

from __future__ import annotations

import argparse
import base64
import bisect
import json
import re
import shutil
import subprocess
import sys
from urllib.parse import urljoin, urlparse

import requests

# CCTV titles are Unicode. PowerShell on Windows may expose a legacy console
# encoding, so keep the JSON interface readable and rerunnable there as well.
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="backslashreplace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="backslashreplace")

API_URL = "https://vdn.apps.cntv.cn/api/getHttpVideoInfo.do"
ALLOWED_SUFFIXES = (".cntv.cn", ".cctv.com", ".qcloudcdn.com", ".lxdns.com")
HEX_PID = re.compile(r"^[0-9a-fA-F]{32}$")


def allowed_host(url: str) -> bool:
    host = (urlparse(url).hostname or "").lower()
    return host == "cntv.cn" or any(host.endswith(suffix) for suffix in ALLOWED_SUFFIXES)


def get_public_response(url: str, *, timeout: float = 15.0) -> requests.Response:
    if not allowed_host(url):
        raise RuntimeError(f"Refusing non-CCTV host: {urlparse(url).hostname}")
    response = requests.get(url, timeout=timeout)
    if not allowed_host(response.url):
        raise RuntimeError(f"Refusing redirected host: {urlparse(response.url).hostname}")
    response.raise_for_status()
    return response


def text_playlist(url: str) -> tuple[str, str]:
    response = get_public_response(url)
    text = response.content.decode("utf-8-sig", errors="strict")
    if "#EXT-X-KEY:" in text:
        raise RuntimeError("Encrypted HLS playlist. Stopped without requesting segments.")
    if any(
        line.startswith("#EXT-X-MEDIA:") and "TYPE=AUDIO" in line.upper()
        for line in text.splitlines()
    ):
        raise RuntimeError("Playlist declares an audio rendition. Stopped.")
    return text, response.url


def video_playlist_url(master_url: str) -> tuple[str, str]:
    text, final_url = text_playlist(master_url)
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    stream_rows = [line for line in lines if line.startswith("#EXT-X-STREAM-INF:")]
    if not stream_rows:
        return text, final_url

    candidates: list[tuple[str, str]] = []
    for index, line in enumerate(lines):
        if not line.startswith("#EXT-X-STREAM-INF:"):
            continue
        attrs = line.partition(":")[2].upper()
        if "AUDIO=" in attrs or "MP4A" in attrs:
            raise RuntimeError("Master playlist references audio. Stopped.")
        child = next((item for item in lines[index + 1 :] if not item.startswith("#")), None)
        if child:
            candidates.append((child, line))
    if not candidates:
        raise RuntimeError("No public video rendition found.")

    child_url = urljoin(final_url, candidates[0][0])
    child_text, child_final_url = text_playlist(child_url)
    return child_text, child_final_url


def parse_segments(playlist_text: str, playlist_url: str) -> tuple[list[float], list[str]]:
    if "#EXT-X-KEY:" in playlist_text:
        raise RuntimeError("Encrypted media playlist. Stopped without requesting segments.")
    starts: list[float] = []
    urls: list[str] = []
    cursor = 0.0
    pending_duration: float | None = None
    for line in (row.strip() for row in playlist_text.splitlines()):
        if line.startswith("#EXTINF:"):
            pending_duration = float(line[8:].split(",", 1)[0])
        elif line and not line.startswith("#") and pending_duration is not None:
            starts.append(cursor)
            urls.append(urljoin(playlist_url, line))
            cursor += pending_duration
            pending_duration = None
    if not urls:
        raise RuntimeError("No media segments found in public video playlist.")
    return starts, urls


def chapter_at(info: dict, second: float) -> str | None:
    milliseconds = second * 1000
    for chapter in info.get("segments", []):
        if chapter.get("start", -1) <= milliseconds < chapter.get("end", -1):
            return chapter.get("title")
    return None


def extract_frame(segment: bytes, offset: float, ffmpeg: str) -> bytes:
    command = [
        ffmpeg,
        "-hide_banner",
        "-loglevel",
        "error",
        "-threads",
        "1",
        "-i",
        "pipe:0",
        "-ss",
        f"{offset:.3f}",
        "-map",
        "0:v:0",
        "-an",
        "-frames:v",
        "1",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-q:v",
        "4",
        "pipe:1",
    ]
    result = subprocess.run(
        command,
        input=segment,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        timeout=15,
        check=False,
    )
    if result.returncode != 0 or not result.stdout.startswith(b"\xff\xd8"):
        error = result.stderr.decode("utf-8", errors="replace")[-500:]
        raise RuntimeError(f"FFmpeg could not produce a silent still: {error}")
    return result.stdout


def format_time(second: float) -> str:
    whole = int(second)
    minutes, seconds = divmod(whole, 60)
    return f"{minutes:02d}:{seconds:02d}.{int((second - whole) * 1000):03d}"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pid", help="32-character CCTV video GUID from the public player page")
    parser.add_argument("seconds", nargs="+", type=float, help="player time in seconds")
    args = parser.parse_args()
    if not HEX_PID.fullmatch(args.pid):
        parser.error("pid must be a 32-character hexadecimal CCTV GUID")

    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg is required and was not found on PATH")

    api = get_public_response(f"{API_URL}?pid={args.pid}").json()
    if api.get("ack") != "yes" or api.get("status") != "001":
        raise RuntimeError("CCTV public player metadata was unavailable")
    if api.get("public") != "1" or api.get("is_protected") != "0":
        raise RuntimeError("Source is not explicitly marked public and unprotected. Stopped.")
    master_url = api.get("hls_url")
    if not master_url:
        raise RuntimeError("Public video playlist was not provided")

    playlist_text, playlist_url = video_playlist_url(master_url)
    starts, urls = parse_segments(playlist_text, playlist_url)
    total = float(api.get("video", {}).get("totalLength", 0) or 0)
    ffmpeg_frames = []
    segment_cache: dict[int, bytes] = {}
    for second in args.seconds:
        if second < 0 or (total and second >= total):
            raise RuntimeError(f"Time outside video duration: {second}")
        segment_index = bisect.bisect_right(starts, second) - 1
        segment_index = max(0, min(segment_index, len(urls) - 1))
        if segment_index not in segment_cache:
            segment_cache[segment_index] = get_public_response(urls[segment_index]).content
        frame = extract_frame(segment_cache[segment_index], second - starts[segment_index], ffmpeg)
        ffmpeg_frames.append(
            {
                "time_seconds": second,
                "timecode": format_time(second),
                "chapter": chapter_at(api, second),
                "mime_type": "image/jpeg",
                "jpeg_base64": base64.b64encode(frame).decode("ascii"),
            }
        )

    payload = {
        "title": api.get("title"),
        "pid": args.pid,
        "duration_seconds": total,
        "public": api.get("public"),
        "is_protected": api.get("is_protected"),
        "audio_playlist_requested": False,
        "frames": ffmpeg_frames,
    }
    json.dump(payload, sys.stdout, ensure_ascii=False)
    sys.stdout.write("\n")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, requests.RequestException, RuntimeError) as error:
        print(json.dumps({"error": str(error)}, ensure_ascii=False), file=sys.stderr)
        raise SystemExit(2)
