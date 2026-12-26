"""Read CCTV's public HLS timeline, decode only requested stills to stdout. No media saved."""
import sys, requests, base64, re, subprocess, concurrent.futures, bisect
d=requests.get('https://vdn.apps.cntv.cn/api/getHttpVideoInfo.do?pid=0c4567a2dc1947c7a120f5befd7f488a',timeout=10).json()
from urllib.parse import urljoin
def playlist(url):
 t=requests.get(url,timeout=10);t.raise_for_status()
 return [urljoin(url,v) for v in t.text.splitlines() if v and not v.startswith('#')]
url=playlist(d['hls_url'])[0]
r=requests.get(url,timeout=10)

timeline=[0.]
for s in re.findall('#EXTINF:([0-9.]+)',r.text):timeline.append(timeline[-1]+float(s))
segments=playlist(url)
def extract(second):
 try:
  index=bisect.bisect_right(timeline,second)-1
  m=requests.get(segments[index],timeout=12);m.raise_for_status()
  jpg=subprocess.run(['ffmpeg','-threads','1','-hide_banner','-loglevel','error','-i','pipe:0','-ss',str(round(second-timeline[index],3)),'-map','0:v:0','-an','-frames:v','1','-f','image2pipe','-threads','1','-vcodec','mjpeg','-q:v','3','-'],input=m.content,capture_output=True,timeout=10,check=True)
  return base64.b64encode(jpg.stdout).decode()
 except Exception as e:return str(getattr(e,'stderr',e))[:100]
with concurrent.futures.ThreadPoolExecutor(5) as pool:
 for result in pool.map(extract,map(float,sys.argv[1:])):print(result)

