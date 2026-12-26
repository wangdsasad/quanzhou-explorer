"""Report media elements explicitly present in one public HTML page.

This script fetches only the page HTML. It does not request media or images.
"""
import re
import sys
import requests

url = sys.argv[1]
response = requests.get(url, timeout=20)
response.raise_for_status()
html = response.text
print("html_chars", len(html))
print("video_tags", len(re.findall(r"<video\b", html, flags=re.I)))
for pattern in (
    r"<source\b[^>]*\bsrc=[\"']([^\"']+)[\"']",
    r"<video\b[^>]*\bsrc=[\"']([^\"']+)[\"']",
    r"https?[^\"'\s<>]+\.(?:mp4|m3u8)(?:\?[^\"'\s<>]*)?",
):
    urls = re.findall(pattern, html, flags=re.I | re.S)
    for item in urls[:12]:
        print(item)
