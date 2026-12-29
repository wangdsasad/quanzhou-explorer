// A single temporary room. No directory serving, discovery or message history.
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {isIPv4} from 'node:net'
import {networkInterfaces} from 'node:os'
import {parseArgs} from 'node:util'

const {values}=parseArgs({options:{
 city:{type:'boolean'},host:{type:'string',default:'0.0.0.0'},port:{type:'string',default:'0'}
}})
const host=values.host==='localhost'?'127.0.0.1':values.host,port=Number(values.port)
function local(ip){
 return isIPv4(ip)&&/^(127|10|192\.168|172\.(1[6-9]|2\d|3[01])|169\.254)\./.test(ip)
}
if(host!=='0.0.0.0'&&!local(host))throw new Error('--host 仅支持本机或局域网 IPv4 地址')
if(!/^\d+$/.test(values.port)||port>65535)throw new Error('--port 范围是 0 到 65535')
const game=values.city?'网上泉州·百镇漫游.html':'v0.5/tests/integration/west100-v05.html'
const html=readFileSync(new URL('../../'+game,import.meta.url))
const room='/duel-room/'+randomBytes(18).toString('hex')+'/'
const streams=new Set(),limits=new Map(),maxBytes=8192

// Multiple tabs on one device can share an address. Charge more for loading
// the full map than for relaying a single move.
function allow(ip,cost){
 const now=Date.now()
 const entry=limits.get(ip)||{left:96,time:now}
 const left=Math.min(96,entry.left+(now-entry.time)*.064)
 if(left<cost)return false
 limits.set(ip,{left:left-cost,time:now})
 return true
}
function broadcast(frame){
 for(const stream of streams)if(!stream.write(frame))stream.destroy()
}
setInterval(()=>{
 broadcast(': ping\n\n')
 for(const [ip,entry] of limits)if(Date.now()-entry.time>10000)limits.delete(ip)
},5000).unref()

const server=createServer({requestTimeout:8000,headersTimeout:5000},(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('X-Frame-Options','DENY')
 const reject=status=>res.writeHead(status,{Connection:'close'}).end()
 const ip=req.socket.remoteAddress
 if(!local(ip))return reject(403)
 if(!allow(ip,req.url===room&&req.method==='GET'?20:1))return reject(429)
 if(req.url===room&&(req.method==='GET'||req.method==='HEAD')){
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':html.length})
  return res.end(req.method==='HEAD'?undefined:html)
 }
 if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return reject(403)
 if(req.url===room+'events'&&req.method==='GET'){
  if(streams.size>=24)return reject(503)
  res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
  res.write(': connected\n\n')
  streams.add(res)
  res.on('close',()=>streams.delete(res))
  return
 }
 if(req.url!==room+'send'||req.method!=='POST')return reject(404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return reject(415)
 if(Number(req.headers['content-length'])>maxBytes)return reject(413)
 let size=0
 const chunks=[]
 req.on('data',chunk=>{
  size+=chunk.length
  if(size>maxBytes){
   if(!res.headersSent)reject(413)
  }else chunks.push(chunk)
 })
 req.on('end',()=>{
  if(res.headersSent)return
  let message
  try{message=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return reject(400)}
  const from=message?.from
  if(!Number.isFinite(from)&&!(typeof from==='string'&&from.length&&from.length<=128))return reject(400)
  broadcast('data: '+JSON.stringify(message)+'\n\n')
  res.writeHead(204).end()
 })
})
server.maxConnections=96
server.on('error',error=>{console.error('房间启动失败',error.message);process.exitCode=1})
server.listen(port,host,()=>{
 const url=ip=>'http://'+ip+':'+server.address().port+room
 console.log('局域网划拳 · '+game)
 console.log('本机打开  '+url(host==='0.0.0.0'?'127.0.0.1':host))
 if(host==='0.0.0.0'){
  const ips=Object.values(networkInterfaces()).flat().filter(n=>!n.internal&&local(n.address)).map(n=>n.address)
  for(const ip of new Set(ips))console.log('同网设备  '+url(ip))
  if(!ips.length)console.log('未发现局域网地址，请检查网络连接。')
 }
 console.log('将完整链接仅分享给同一网络的可信玩家。保持此窗口打开，按 Ctrl+C 关闭房间。')
})
