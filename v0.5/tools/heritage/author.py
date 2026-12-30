import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from craft import finish
name=sys.argv[sys.argv.index('--')+1]
for level,tail in enumerate(['','-mid','-far']):
    if name in ('zhenguo','renshou'):
        from pagoda import tower,distant
        if level==2:distant(name=='renshou')
        else:tower(level,name=='renshou')
        label='镇国塔' if name=='zhenguo' else '仁寿塔'
    elif name=='donghai-spiral':
        from centre import spiral
        label=spiral(level)
    elif name.startswith('donghai-'):
        from centre import centre
        label=centre(name,level)
    elif name.startswith('nanyin-'):
        from nanyin import music_hall
        label=music_hall(name[7:],level)
    elif name.startswith('nantai-'):
        from nantai import court
        label=court(name[7:],level)
    elif name.startswith('qingyuan-'):
        from mountqingyuan import summit
        label=summit(name[9:],level)
    elif name.startswith('chaotian-'):
        from chaotian import temple
        label=temple(name[9:],level)
    elif name.startswith('huxiu-'):
        from huxiu import temple
        label=temple(name[6:],level)
    elif name.startswith('liuye-'):
        from liuye import mansion
        label=mansion(name[6:],level)
    elif name.startswith('yongning-'):
        from yongning import shrine
        label=shrine(name[9:],level)
    elif name.startswith('textile-'):
        from textile import trade
        label=trade(name[8:],level)
    elif name.startswith('garment-'):
        from garment import fashion
        label=fashion(name[8:],level)
    elif name.startswith('motian-'):
        from motian import project
        label=project(name[7:],level)
    elif name.startswith('xinhu-'):
        from xinhu import landmark
        label=landmark(name[6:],level)
    elif name.startswith('zhenzhong-'):
        from zhonglu import garden
        label=garden(name[10:],level)
    elif name.startswith('bagua-'):
        from bagua import street
        label=street(name[6:],level)
    elif name.startswith('shishi-hall-'):
        from chapels import church
        label=church(name[12:],level)
    elif name.startswith('tanyue-'):
        from tanyue import shrine
        label=shrine(name[7:],level)
    elif name=='qilin-wall':
        from qilin import mural
        label=mural(level)
    elif name.startswith('ziyun-'):
        from ziyun import monastic
        label=monastic(name[6:],level)
    elif name.startswith('xiangfeng-'):
        from xiangfeng import lanes
        label=lanes(name[10:],level)
    elif name.startswith('xiyue-'):
        from xiyue import temple
        label=temple(name[6:],level)
    elif name.startswith('jieguan-') or name=='shisun':
        from shisun import park
        label=park(name,level)
    elif name.startswith('linzhang-'):
        from linzhang import fortification
        label=fortification(name[9:],level)
    elif name.startswith('qingyang-'):
        from zuchang import centre
        label=centre(name[9:],level)
    elif name.startswith('jjsport-'):
        from sportspark import sport
        label=sport(name[8:],level)
    elif name.startswith('jjn-'):
        from jinjiangair import airport
        label=airport(name,level)
    elif name.startswith(('quanzhounan-','quanzhoudong-','quangang-')) or name in ('quanzhou-station','jinjiang-station','jinjiang-platform'):
        from railway import railway
        label=railway(name,level)
    elif name in ('cinema','quannan','beidi','zuge','puppet','dance'):
        from civic import core
        label=core(name,level)
    elif name.startswith('yuanhe-'):
        from workshops import mill
        label=mill(name,level)
    elif name in ('donghu-pavilion','dongshi-hall','cizao-kilns','cizao-gallery'):
        from parklands import parks
        label=parks(name,level)
    elif name in ('dingci','fumei','baoen','honglai','longshan'):
        from ancestral import temple
        label=temple(name,level)
    elif name in ('gangma','xishawan','xishawan-gate','qingshan','shage'):
        from harbours import coastal
        label=coastal(name,level)
    elif name in ('huaqiao-main','citong-library','citong-studio','donghu-library'):
        from overseas import civic
        label=civic(name,level)
    elif name.startswith(('shilang-','caiqing-','yifeng-','dongguan-')):
        from residences import residence
        label=residence(name,level)
    elif name.startswith('beicheng-'):
        from northshrines import north_town
        label=north_town(name,level)
    elif name.startswith('xiaoshan-'):
        from bamboohill import academy
        label=academy(name,level)
    elif name.startswith(('aiguo-','huishi-','fengshi-','xincun-')):
        from gardenvillas import old_quarter
        label=old_quarter(name,level)
    elif name.startswith('gatehouse-'):
        from towngates import tower
        label=tower(name,level)
    elif name.startswith('duolian-'):
        from duolian import riverside
        label=riverside(name,level)
    elif name.startswith('liyuan-'):
        from liyuan import theatre
        label=theatre(name,level)
    elif name.startswith('gaojia-'):
        from gaojia import theatre
        label=theatre(name,level)
    elif name.startswith('strait-'):
        from straits import sports_park
        label=sports_park(name,level)
    elif name.startswith('arena-'):
        from stadium import centre
        label=centre(name,level)
    elif name.startswith('meishan-'):
        from mariner import palace
        label=palace(name,level)
    elif name.startswith('offices-'):
        from offices import sites
        label=sites(name,level)
    elif name.startswith('jiuri-'):
        from jiuri import mountain
        label=mountain(name,level)
    elif name.startswith('shaolin-'):
        from shaolin import monastery
        label=monastery(name,level)
    elif name.startswith('luojia-'):
        from luojia import island
        label=island(name,level)
    elif name.startswith('seamuseum-'):
        from maritime import museum
        label=museum(name,level)
    elif name.startswith('lingshan-'):
        from lingshan import gardens
        label=gardens(name,level)
    elif name.startswith(('shihu-','jiangkou-')):
        from wharves import quay
        label=quay(name,level)
    elif name.startswith(('caoan-','zhenwu-')):
        from stonehalls import sanctuary
        label=sanctuary(name,level)
    elif name=='liusheng':
        from pagoda import liusheng
        label=liusheng(level)
    elif name=='wanshou':
        from haikou import wanshou
        label=wanshou(level)
    elif name=='ruiguang':
        from white import ruiguang
        label=ruiguang(level)
    elif name in ('hongyi','huaxiang','zhenji','shijing','shuixin','cangjing'):
        from lanes import lanes
        label=lanes(name,level)
    elif name.startswith('wulin-'):
        from wulin import village
        label=village(name,level)
    elif name in ('xilan','fuzhai','quanxi','shiphall'):
        from oldtown import oldtown
        label=oldtown(name,level)
    elif name.startswith('chongwu-'):
        from fortress import fort
        label=fort(name,level)
    elif name=='mintai-body':
        from mintai import mintai
        label=mintai(level)
    elif name=='laojun':
        from laojun import laojun
        label=laojun(level)
    elif name.startswith(('xunpu-','wudian-','anping-')):
        from coast import coast
        label=coast(name,level)
    elif name.startswith('luoyang-'):
        from bridge import luoyang
        label=luoyang(name,level)
    elif name=='citong' or name.startswith('qzm-'):
        from westlake import lake
        label=lake(name,level)
    elif name.startswith('chengtian-'):
        from chengtian import chengtian
        label=chengtian(name,level)
    elif name.startswith('guanyue-'):
        from guanyue import temple
        label=temple(name,level)
    elif name=='dacheng':
        from confucius import dacheng
        label=dacheng(level)
    elif name.startswith('qingjing-'):
        from mosque import qingjing
        label=qingjing(name,level)
    elif name.startswith('tianhou-') or name=='deji':
        from south import south
        label=south(name,level)
    elif name=='xiaoxicheng':
        from streets import wall
        label=wall(level)
    elif name.startswith('front-'):
        from streets import street
        label=street(name,level)
    else:
        from halls import hall
        label=hall(name,level)
    finish(name+tail,label,level)
