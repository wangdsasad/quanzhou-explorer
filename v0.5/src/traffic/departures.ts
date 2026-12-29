import {attraction,interest,period,type PlaceKind} from './destinations'
import type {Lane} from './lanes'
import type {Path,Span} from './routes'

const {max,min,round}=Math
type Trip=NonNullable<Lane['trip']>
type Entry={
 key:string,kind:'car'|'edge',options:Span[],credit:number,next:number,
 score:number,rate:number,last:number,weight:number,rank:number,readySince:number
}
const uses:PlaceKind[]=['home','work','shop','station']
// A generated through trip needs room to leave the active neighbourhood.
// A cul-de-sac, cut or obstruction is never a local despawn point.
export function canLeave(path:Path,x:number,z:number,radius:number){
 const end=path.points.at(-1)!
 return (end[0]-x)**2+(end[1]-z)**2>=(radius+8)**2
}
export function preference(t:Trip,car:boolean,h:number){
 const morning=h>=6.5&&h<9,evening=h>=17&&h<19.5,meal=h>=11&&h<13.5||h>=17&&h<21
 const from=t.from,to=t.to
 const source=morning?interest(from,'home'):evening?interest(from,'work')+.5*interest(from,'shop'):0
 const town=interest(to,'shop'),home=interest(to,'home')
 const pull=car?morning?1.45*interest(to,'work')+.65*town:evening?home*1.6:.28*town:
  meal?2.45*town:morning?.85*interest(to,'station'):town*.54
 return 1+.84*source+pull
}
export function destination(t:Trip,h:number,car:boolean):PlaceKind|'through'{
 let best=.3,kind:PlaceKind|'through'='through'
 for(const k of uses){
  const d=attraction(k,h)*interest(t.to,k)*(k==='shop'&&!car?1.5:1)
  if(d>best){kind=k;best=d}
 }
 return kind
}

// Each physical inlet owns a capped arrival clock. Branch alternatives
// share this clock, otherwise adding a left turn would double demand.
export function departures(random:()=>number){
 let entries:Entry[]=[],previous=new Map<string,Entry>()
 let stamp=0,clock=0,retail=0,homes=0,arterial=0
 const metrics={releasedCars:0,releasedRiders:0,blocked:0,peakCredit:0,carBudget:0,riderBudget:0,
  carRate:0,riderRate:0,entrances:0}
 function reset(){
  entries=[];previous.clear();stamp=0;clock=0;version=-1;reach=0
  for(const k of Object.keys(metrics) as (keyof typeof metrics)[])metrics[k]=0
 }
 function tick(dt:number){clock+=dt}
 function rebuild(car:Span[],edge:Span[],h:number,x:number,z:number,radius:number){
  const table=new Map<string,Entry>()
  retail=homes=arterial=0
  let total=0
  for(const spans of [car,edge])for(const s of spans){
   const t=s.path.trip
   if(!t||!canLeave(s.path,x,z,radius))continue
   let e=table.get(t.key)
   if(!e){
    const old=previous.get(t.key)
    e={key:t.key,kind:spans===car?'car':'edge',options:[],credit:old?.credit??random()*.8,
     next:old?.next??0,score:0,rate:0,last:old?.last??clock,weight:0,rank:t.rank,readySince:old?.readySince??clock}
    table.set(t.key,e)
    retail+=interest(t.from,'shop')+interest(t.to,'shop')
    homes+=interest(t.from,'home')+interest(t.to,'home')
    arterial+=t.rank>=3?1:0
    total++
   }
   e.options.push(s)
  }
  const divisor=max(1,total)
  retail/=2*divisor;homes/=2*divisor;arterial/=divisor
  previous=table;entries=[...table.values()]
  metrics.entrances=entries.length
  const time=period(h)
  for(const e of entries){
   let best=0
   const car=e.kind==='car'
   for(const s of e.options){
    const t=s.path.trip!
    const weight=preference(t,car,h)
    const turn=s.path.gates?.[0]?.kind
    s.weight=weight*(turn==='straight'?1.45:turn==='left'?.62:1)
    best=max(best,weight)
    e.weight+=s.weight
   }
   const scale=time==='night'?(e.rank===1?.13:.32):car?time==='morning'?1.35:time==='evening'?1.22:1:
    time==='lunch'||time==='dinner'||time==='evening'?1.46:.95
   e.rate=(car?.070:.062)*(.72+.22*e.rank)*min(2.8,best)*scale
  }
  stamp=clock
 }
 let version=-1,phase='',anchorX=Infinity,anchorZ=Infinity,reach=0
 function sample(x:number,z:number,h:number,low:boolean,rev:number,car:Span[],edge:Span[]){
  const time=period(h)
  const radius=low?72:96
  if(version!==rev||phase!==time||clock<stamp||reach!==radius||(x-anchorX)**2+(z-anchorZ)**2>11**2){
   rebuild(car,edge,h,x,z,radius)
   version=rev;phase=time;anchorX=x;anchorZ=z;reach=radius
  }
  const cap=low?8:14
  const night=time==='night',rush=time==='morning'||time==='evening',meal=time==='lunch'||time==='dinner'
  const busy=min(1,retail+homes*.52+arterial*.72)
  const total=min(cap,max(1,round(cap*(night?.27+.1*arterial:rush?.89+.18*busy:meal?.71+.38*retail:.66+.29*busy))))
  const ratio=night?.73:time==='morning'?.69+homes*.09:time==='evening'?.60-retail*.14:
   meal?.47-retail*.34:.52+.11*arterial-retail*.12
  const hasCars=entries.some(e=>e.kind==='car'),hasRiders=entries.some(e=>e.kind==='edge')
  const cars=hasCars?hasRiders?round(total*ratio):total:0
  const riders=hasRiders?total-cars:0
  metrics.carBudget=cars;metrics.riderBudget=riders
  metrics.carRate=metrics.riderRate=0
  for(const e of entries){
   const dt=max(0,clock-e.last)
   e.last=clock
   if(e.credit<1)e.readySince=clock
   e.credit=min(1,e.credit+dt*e.rate)
   metrics.peakCredit=max(metrics.peakCredit,e.credit)
   if(e.kind==='car')metrics.carRate+=e.rate
   else metrics.riderRate+=e.rate
  }
  return {cars,riders}
 }
 function emit(kind:Entry['kind'],cold:boolean,n:number,spawn:(spans:Span[],weight:number,first:boolean)=>boolean){
  if(n<=0)return
  const ready=entries.filter(e=>e.kind===kind&&(cold||e.credit>=1&&e.next<=clock))
  // A retry delay cannot reset the age of a waiting side street.
  for(const e of ready)e.score=e.rate*(.82+random()*.36)+(cold?0:(clock-e.readySince)*.006)
  ready.sort((a,b)=>b.score-a.score)
  // The landing can be pre-populated. Later only one vehicle per mode
  // and scan can arrive. A blocked inlet retains one opportunity at most.
  const limit=cold?n:1
  let sent=0
  for(let pass=0;pass<(cold?3:1)&&sent<limit;pass++){
   for(const e of ready){
    if(sent>=limit)break
    if(!spawn(e.options,e.weight,cold&&sent<2)){
     metrics.blocked++;e.next=clock+.55;continue
    }
    e.credit=0;e.next=clock+(kind==='car'?2.05:1.6)
    if(kind==='car')metrics.releasedCars++
    else metrics.releasedRiders++
    sent++
   }
  }
 }
 return {sample,tick,emit,reset,metrics}
}
