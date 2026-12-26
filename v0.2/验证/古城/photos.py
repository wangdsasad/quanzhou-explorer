"""Display public reference photographs transiently. Nothing from the web is saved in the game."""
import sys,io,requests,base64,concurrent.futures
from PIL import Image
def view(url):
 try:
  raw=requests.get(url,timeout=12);raw.raise_for_status()
  im=Image.open(io.BytesIO(raw.content));im.thumbnail((int(sys.argv[1]),int(sys.argv[1])*.85))
  f=io.BytesIO();im.convert('RGB').save(f,format='JPEG',quality=86)
  return base64.b64encode(f.getvalue()).decode()
 except Exception as e: return '!'+str(e)
with concurrent.futures.ThreadPoolExecutor(8) as pool:
 for result in pool.map(view,sys.argv[2:]):print(result)
