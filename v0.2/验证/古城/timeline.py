"""Check the timed seek images supplied by the public player. Display only in memory."""
import requests,json,sys,base64,concurrent.futures
def get(i):
 try:
  video, level, n=i.split(':')
  t=requests.get('https://www.youtube.com/watch?v='+video,timeout=12).text
  d=json.JSONDecoder().raw_decode(t.split('ytInitialPlayerResponse = ',1)[1])[0]
  spec=d['storyboards']['playerStoryboardSpecRenderer']['spec'].split('|')
  w,h,num,nx,ny,ms,name,sig=spec[int(level)+1].split('#')
  url=spec[0].replace('$L',level).replace('$N',name).replace('$M',n)+'&sigh='+sig
  r=requests.get(url,timeout=12)
  if not r.ok or not r.content.startswith(b'\xff\xd8'):return 'error '+str(r.status_code)+' '+r.headers.get('content-type','')
  return base64.b64encode(r.content).decode()
 except Exception as e:return str(e)[:100]
with concurrent.futures.ThreadPoolExecutor(6) as pool:
 for result in pool.map(get,sys.argv[1:]):print(result)
