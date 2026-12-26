import {read,save,browser,label,next} from './浏览器.mjs'
const st=await read(label+'/三地街段.json'),orig=await read(label+'/原位复核.json')
await browser('实装街线',21973,async({p,rep,check,snap})=>{
 check(rep.sha===orig.sha,'线上与验证候选不是同一字节')
 const lines=JSON.parse(await p.evaluate(ids=>{const q=window.quanzhou;return JSON.stringify(ids.map(id=>{const t=q.getStreet(id);return [id,t.points,t.entry]}))},st.map(t=>t.id)))
 for(const [i,[id,path,entry]] of lines.entries())check(id===st[i].id&&path.length>1&&JSON.stringify(entry)===JSON.stringify(st[i].entry),'街段偏移 '+id)
 await save('街线',Object.fromEntries(lines.map(([id,path])=>[id,path])))
 const cases=[st[0],st.at(-1),st.find(t=>t.district==='鲤城区')]
 rep.samples=[]
 for(const c of cases){
  await p.evaluate(id=>location.hash='#street='+encodeURIComponent(id),c.id)
  await next(p)
  const selected=await p.evaluate(()=>window.quanzhouMap.visible().selected)
  rep.samples.push([c.id,selected.id]);check(selected.id===c.id||selected.streetId===c.id,'街段跳转错 '+c.id)
 }
 rep.info={segments:lines.length,nodes:lines.reduce((s,r)=>s+r[1].length,0)}
})
