import {displayName} from '../avatar'
import {Vector3, type Camera} from 'three'
import {cast,readLocal,saveLocal,type Avatar} from '../avatar'
import {localModel} from '../models/asset'
import type {Sample} from '../actions/motion'
import soup from './soup.svg?inline'
import './style.css'

// Title ownership is player-wide. Keep it independent of the appearance draft.
const collection=[{id:'soup',name:'四果汤仙人',art:soup}]
export type Title=typeof collection[number]|undefined
const key='title.v1'
export function loadTitle():Title{
 const id=readLocal(key)
 return id===null?collection[0]:collection.find(t=>t.id===id)
}
export const saveTitle=(title:Title)=>saveLocal(key,title?.id??'none')

function badge(title:NonNullable<Title>){
 const b=document.createElement('b')
 b.className='titleBadge'
 b.style.backgroundImage='url("'+title.art+'")'
 b.textContent=title.name
 return b
}

// The HUD and the dressing room use the same artwork and live text.
export function nameplate(el:HTMLElement){
 const nickname=document.createElement('span')
 const anchor=new Vector3()
 let current:Title
 function set(title:Title,avatar:Avatar){
  if(current!==title){
   current=title
   el.replaceChildren(...(title?[badge(title),nickname]:[]))
  }
  nickname.textContent=displayName(avatar)
  el.hidden=!title
 }
 function place(camera:Camera,width:number,height:number,root:Vector3,a:Avatar,
  lift:number,seat:number,action?:Sample){
  if(!current)return
  // Anchor to the root, not the animated head. Ignore breathing, footfalls and
  // shoulder sway, but keep jumps, steps, changes of posture and body size.
  const fit=localModel(a.model)?.stats
  const hip=fit?.hips??(.868+.79*(a.legs/100-1))
  const crown=fit?fit.height-fit.hips+.05:(a.hat===1 ? .93 : .89)+.581*(a.torso/100-1)
  anchor.copy(root)
  anchor.y+=hip+((fit?.seat??.84)-hip)*seat+crown+lift
  if(action)anchor.y+=action.pose.hip[1]*action.weight*(fit?.rig.legs??a.legs/100)
  anchor.project(camera)
  const x=Math.round((1+anchor.x)*width/2),y=Math.round((1-anchor.y)*height/2)-8
  const outside=anchor.z < -1||anchor.z>1||x<0||x>width||y<=0||y>=height
  if(el.hidden!==outside)el.hidden=outside
  if(outside)return
  const transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-100%)'
  if(el.style.transform!==transform)el.style.transform=transform
  el.classList.toggle('mounted',seat>.5)
 }
 return {set,place}
}

export function titlePicker(panel:HTMLElement,refresh:()=>void){
 const list=panel.querySelector('#titleList')!
 panel.querySelector('#titleCount')!.textContent=collection.length+' 枚'
 let saved:Title,selected:Title
 const rows=[...collection,undefined].map(title=>{
  const button=document.createElement('button'),status=document.createElement('small')
  button.dataset.title=title?.id??'none'
  button.append(title?badge(title):'不佩戴',status)
  button.onclick=()=>{selected=title;sync();refresh()}
  list.append(button)
  return {button,status,title}
 })
 function sync(){
  for(const {button,status,title} of rows){
   button.setAttribute('aria-pressed',String(selected===title))
   status.textContent=title===saved?(title?'已佩戴':'已卸下'):
    title===selected?(title?'试戴中':'待卸下'):(title?'试戴':'卸下')
  }
 }
 return {
  reset(title:Title){saved=selected=title;sync()},
  get value(){return selected},
  get changed(){return saved!==selected}
 }
}
