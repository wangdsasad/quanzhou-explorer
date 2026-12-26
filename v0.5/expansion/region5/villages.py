"""Download public village register titles and their official source links. Optional refresh only."""
from urllib.request import urlopen
from urllib.parse import urljoin
from bs4 import BeautifulSoup
from roster import *
import re
url='https://www.nanan.gov.cn/zwgk/ztzl/jczwgkbzhgfh/cjwgk/'
slugs='xmjd lcjd mljd sxz dtz ydz xyz jtz ssz phz mtz jdz lfz ldz msz hlz hmz kmz fzz xmz gqz stz sjz msx xyx lcz'.split()
def get(url):
    return BeautifulSoup(urlopen(url,timeout=12).read().decode('utf8'),'html.parser')
def titles(d,s):
    root=url+s+'/'
    page=get(root)
    assert d in page.title.text, page.title.text
    pages=int(re.search("pageCount: '([0-9]+)'",str(page))[1])
    out=[]
    for n in range(pages):
        data=get(root+f'index_{n}.htm') if n else page
        for a in data.select('a[href^="./20"]'):
            title=a.get_text(strip=True)
            name=title.replace(d,'').replace('南安市','').replace(' ','').replace('（','(').replace('）',')')
            name=re.split('村[(]居[)]务|村务公开|居务公开|村[(]社区[)]|村民委员会|村级事务|村务|村[(]居[)]|村委会|村居务公开',name)[0]
            out.append(dict(title=title,name=name,source=urljoin(root,a['href'])))
    return out
if __name__=='__main__':
    data={}
    for d,s in zip(DISTRICTS['南安市'].split(),slugs):
        try:
            data[d]=titles(d,s)
            print(d,len(data[d]),[a['name'] for a in data[d]][:4],flush=True)
        except Exception as e:print(d,e,flush=True)
    save('villageDirectory.json',data)
