// 以泉州公交集团 2026-04-12 的公开名单为快照，逐条对照游戏线路。
// 数据来源及统计范围见 ../公交进度与任务.md。不要把本表当成全市实时运营表。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {lines} from '../src/transit/routes.ts'

const groups={
 '数字线路':'1 3 4 6 7 10 11 14 15 17 19 20 21 22 23 24 25 26 27 28 31 32 33 35 37 39 40 41 42 44 45 49 55 60 61 101 202 203 301 302 303 305 306 307 308 501 502 503 701 702 703 704 705 706 707 708 710 713',
 '其他':'11复 老年大学专线 龙岭 旅游1路 旅游2路 旅游3路 旅游4路 旅游5路 旅游6路 旅游7路 微1 微2 微4 微5 微6 微7 E5 X6',
 'K字头':'K1 K2 K6 K7 K8 K15 K19 K20 K201 K202 K203 K204 K205 K207 K208 K301 K306 K307 K308 K501 K503 K507 K508 K509 K510 K601 K602 K603 K604 K605 K606 K607 K608 K612 K701 K702 K901 K902',
 '石狮':'石狮1路 石狮2路 石狮3路 石狮4路 石狮5路 石狮6路 石狮7路 石狮8路 石狮9路 石狮10路 石狮12路 石狮13路 石狮15路 石狮17路 石狮18路 石狮22路 石狮801路 石狮拥军旅游线',
}
const railway=new Set('3 17 22 33 39 45 202 203 308 K1 K208 K507 K6 K602 K901 旅游2路'.split(' '))
const aliases=new Map([['11复','11路复线'],['K15','惠安K15路'],['K19','惠安K19路']])
const routes=new Set(lines.filter(line=>!line.service?.startsWith('游戏')).map(l=>l.id))
const rows=[],seen=new Set()
let included=0
for(const [group,ids] of Object.entries(groups)){
 for(const id of ids.split(' ')){
  assert(!seen.has(id),'重复路号 '+id)
  seen.add(id)
  const candidates=aliases.has(id)?[aliases.get(id)]:[id,id+'路']
  const match=candidates.find(name=>routes.has(name))
  if(match)included++
  rows.push([group,id,match?'已收录':'待核对',match??'',railway.has(id)?'泉州站始发':''].join(','))
 }
}
assert.equal(seen.size,132)
for(const id of railway)assert(seen.has(id),'缺少泉州站线路 '+id)
const file=new URL('../tests/bus/泉州公交集团线路对照.csv',import.meta.url)
const csv='\uFEFF'+['分组,公开路号,收录状态,游戏线路名,2026年6月枢纽清单',...rows,''].join('\n')
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8'),csv,'请重建对照表并同步公交进度与任务')
else writeFileSync(file,csv)
console.log('公开名单',seen.size,'条，游戏已收录',included,'条，待核对',seen.size-included,'条')
