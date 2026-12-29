// Each game stays self-contained. Old bookmarks open the corresponding v0.5
// location on the same file that holds the player's wallet and wardrobe.
export const main='网上泉州·百镇漫游.html'
export const west='v0.5/tests/integration/west100-v05.html'
const play=[
 ['逐街漫游','ride','从钟楼骑行出发，按 E 下车，点「玩法」体验街头活动。'],
 ['西街100米样板','west','进入西街步行样板，按 7 选动作，按 I 划拳。'],
 ['自由造型','looks','创建或编辑角色，可随机生成，也可分别调整轮廓、五官、发型、神态和体型。'],
 ['动作轮盘','actions','按 1–8 选位，空格确认，X 结束动作。'],
 ['闽南划拳','duel','按 M 切换电脑与本地双人，Esc 回到街上。'],
 ['外卖配送','delivery','从蓝氏钟楼肉粽店前出发，按 0 选单，按 F 取餐和交餐。'],
 ['轿车试驾','drive','免费试驾清源 S1，按 F 换起点，按 E 停车下车。'],
 ['公交试玩','bus','从钟楼站出发，按 Enter 选目的地。'],
 ['秉正堂取餐','bingzhengtang','按 W 进店，走到柜台按 F 取四果汤，按 S 沿过道走回街上。']
]
export const shortcuts=play.map(([name,hash,hint])=>{
 const game=hash==='west'?west:main
 const file='网上泉州·'+name+'.html'
 const href='./'+game+'#'+hash
 const html=[
  '<!doctype html>','<html lang="zh-CN"><head>','<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<title>网上泉州 · '+name+' · v0.5</title>',
  '<meta http-equiv="refresh" content="0;url='+href+'">',
  '</head><body style="background:#103a36;color:#ffe4ad;font:18px system-ui;text-align:center;padding:20vh 4vw">',
  '<a id="start" style="color:inherit" href="'+href+'">进入'+name+'</a>',
  '<p>'+hint+'</p>','<small>请保留此入口与 '+game+' 的相对位置。</small>',
  '</body></html>',''
 ].join('\n')
 return {file,game,hash,html}
})
for(const [file,hash] of [
 ['v0.5/从钟楼坐公交.html','bus'],['网上泉州·刺桐商场.html','market'],
 ['网上泉州·我的背包.html','bag'],['网上泉州·汽车展厅.html','garage'],['网上泉州·烟花夜游.html','fireworks']
])shortcuts.push({file,game:main,hash})
