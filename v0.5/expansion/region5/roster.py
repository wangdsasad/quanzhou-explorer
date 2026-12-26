from pathlib import Path
import json
import os
SOURCE=Path(__file__).resolve().parent
HERE=Path(os.getenv('GIS11_STAGE',SOURCE)).resolve()
assert HERE==SOURCE or HERE.parent==SOURCE
GEO=SOURCE.parent/'geo'
DISTRICTS={
'丰泽区':'清源街道 东海街道',
'鲤城区':'临江街道',
'晋江市':'梅岭街道 陈埭镇 安海镇 深沪镇 金井镇',
'洛江区':'万安街道 双阳街道 罗溪镇 马甲镇 河市镇 虹山乡',
'泉州台商投资区':'张坂镇 洛阳镇 东园镇 百崎回族乡',
'石狮市':'湖滨街道 凤里街道 灵秀镇 宝盖镇 蚶江镇 永宁镇 祥芝镇 鸿山镇 锦尚镇',
'南安市':'溪美街道 柳城街道 美林街道 省新镇 东田镇 英都镇 翔云镇 金淘镇 诗山镇 蓬华镇 码头镇 九都镇 乐峰镇 罗东镇 梅山镇 洪濑镇 洪梅镇 康美镇 丰州镇 霞美镇 官桥镇 水头镇 石井镇 眉山乡 向阳乡 仑苍镇',
'惠安县':'螺城镇 螺阳镇 黄塘镇 紫山镇 辋川镇 涂寨镇 东岭镇 东桥镇 崇武镇 山霞镇 小岞镇 净峰镇',
'泉港区':'山腰街道 后龙镇 峰尾镇 前黄镇 涂岭镇 南埔镇 界山镇'}
towns=[dict(district=d,town=t,stage=i//3+1) for i,(d,ls) in enumerate(DISTRICTS.items()) for t in ls.split()]
assert len(towns)==len({v['town'] for v in towns})==72
def save(name,obj):
    path=HERE/name
    tmp=path.with_suffix('.partial')
    tmp.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf8')
    tmp.replace(path)

