"""Roster cross-check. Table 1-1, PDF page 26, Quanzhou Statistics Bureau, 2025-12-31."""
from roster import *
import csv
url='https://tjj.quanzhou.gov.cn/zwgk/zfxxgk/fdzdgknr/tjxx/ndsj/202612/P020261218357626985669.pdf#page=26'
# Types and abbreviations follow the table. Excludes unrequested counties and zones.
rows={
'鲤城区':('开元 鲤中 海滨 临江 江南 浮桥 金龙 常泰','',''),
'丰泽区':('丰泽 东湖 泉秀 华大 清源 东海 城东 北峰 临海','',''),
'洛江区':('万安 双阳','河市 马甲 罗溪','虹山'),
'泉港区':('山腰','前黄 后龙 峰尾 南埔 界山 涂岭',''),
'石狮市':('湖滨 凤里','灵秀 宝盖 蚶江 永宁 祥芝 鸿山 锦尚',''),
'晋江市':('青阳 梅岭 西园 罗山 新塘 灵源','安海 磁灶 陈埭 东石 深沪 金井 池店 内坑 龙湖 永和 英林 紫帽 西滨',''),
'南安市':('溪美 柳城 美林','仑苍 英都 金淘 诗山 码头 罗东 梅山 洪濑 康美 丰州 官桥 水头 石井 东田 翔云 蓬华 九都 洪梅 省新 霞美 乐峰','眉山 向阳'),
'惠安县':('','螺城 崇武 东岭 辋川 涂寨 螺阳 黄塘 山霞 净峰 东桥 紫山 小岞',''),
'泉州台商投资区':('','张坂 洛阳 东园','百崎回族')}
def audit():
    old={r['town'] for r in json.loads((GEO/'streets.json').read_text('utf8'))}
    boundary={v['name']:v for v in json.loads((GEO/'base.json').read_text('utf8'))['boundaries'] if v['adminLevel']==8}
    added={v['town']:v for v in json.loads((HERE/'towns.json').read_text('utf8'))}
    combined={name:dict(district=boundary[name]['district'],stage=0,townBasis='boundary',osmRelationId=boundary[name]['osmRelationId']) for name in old}
    combined.update(added)
    records=[]
    for d,col in rows.items():
        for names,kind in zip(col,['街道','镇','乡']):
            for s in names.split():
                town=s+kind
                data=combined.pop(town)
                assert data['district']==d
                resolved=data['townBasis']=='boundary'
                osm='relation/'+str(data['osmRelationId']) if resolved else 'node/'+str(data['osmNodeId'])
                records.append((d,town,data['stage'],'OSM行政关系' if resolved else '镇街地名与村落附近的估计归属',url,'https://www.openstreetmap.org/'+osm))
    assert not combined and len(records)==100 and len(old)==28
    with (HERE/'towns100.csv').open('w',encoding='utf-8-sig',newline='') as out:
        w=csv.writer(out);w.writerow(['统计区划','镇街','阶段（0原有）','地理依据','统计局表1-1','OSM来源']);w.writerows(records)
    print('100/100 district and town names match the 2025 table')
if __name__=='__main__':audit()
