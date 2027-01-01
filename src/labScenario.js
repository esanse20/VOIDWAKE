// Stateless construction of isolated developer rooms. Never point at a live save.
import {roles,weapons,modules,by} from '../data/gear.js'
import {beasts,bosses,forms} from '../data/beasts.js'
import {types} from '../data/world.js'
import {contracts,anomalies} from '../data/perks.js'
import {canRisk} from './salvage.js'
import {graph} from './map.js'
import {start} from './run.js'
export const tasks={
 battle:['clear','precision','survive'],elite:['clear'],mini:['hunt'],
 rescue:['escort','defend'],station:['destroy','collect','lasers','escape','grid','seal','evac','echoes'],boss:['boss']
}
export const kinds=[...Object.keys(types),'vault']
export const defaults={seed:'ВЕГА-1',sector:0,depth:0,node:'',kind:'battle',task:'clear',
  role:'vanguard',weapon:'blade',level:0,mods:[],group:[],risk:false,tech:false,
  ready:false,auto:false,pact:'',field:''}
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const require=value=>{if(!value)throw Error('Проверьте параметры сценария или версию записи.')}
export function normalize(q){
 require(q&&typeof q==='object')
 const a=Object.fromEntries(Object.keys(defaults).map(k=>[k,q[k]??defaults[k]]))
 require(typeof a.seed==='string'&&a.seed.trim().length&&a.seed.length<=40&&int(a.level,10)&&int(a.sector,4)&&int(a.depth,7))
 require(kinds.includes(a.kind)&&by(roles,a.role)&&by(weapons,a.weapon))
 require(Array.isArray(a.mods)&&a.mods.every(k=>by(modules,k))&&a.mods.length<=modules.length)
 a.mods=[...new Set(a.mods)]
 require(Array.isArray(a.group)&&a.group.length<=10&&a.group.every(row=>Array.isArray(row)&&row.length===2&&by(beasts,row[0])&&typeof row[1]==='boolean'))
 a.group=a.group.map(([k,v])=>[k,v])
 require(['ready','auto','risk','tech'].every(k=>typeof a[k]==='boolean'))
 require(typeof a.node==='string'&&typeof a.task==='string')
 require(typeof a.field==='string'&&(!a.field||Object.hasOwn(anomalies,a.field))&&typeof a.pact==='string'&&(!a.pact||Object.hasOwn(contracts,a.pact)))
 if(a.node){
  const n=graph(a.seed,a.sector,a.level).flat().find(n=>n.id===a.node)
  require(n);Object.assign(a,{depth:n.depth,kind:n.kind,task:n.task||''})
 }else{
   const set=tasks[a.kind]
   if(!set?.includes(a.task))a.task=set?.[0]||''
   if(a.kind==='boss')a.depth=7
 }
 if(!canRisk(a))a.risk=false
 if(!a.task)a.group=[]
 if(a.kind==='boss')a.group=a.group.slice(0,9)
 return a
}
export function scenario(q){
 const c=normalize(q),r=start(c.seed,c.role,c.weapon,c.level)
 const node=c.node?graph(c.seed,c.sector,c.level).flat().find(n=>n.id===c.node):
 {id:c.kind==='vault'?'vault':c.depth+'-0',depth:c.depth,kind:c.kind,task:c.task||undefined}
 Object.assign(r,{sector:c.sector,depth:c.depth,mods:[...c.mods],tech:c.tech,risk:c.risk,pact:c.pact||null,field:c.field||null,
 charge:c.ready?100:0,node,stage:'battle',debug:true})
 return r
}
export function deploy(s,c){
 if(!c.group.length||s.peaceful)return
 if(s.kind!=='boss'){
  s.spawns.length=0;s.waves=s.wave=1
 }
 for(const [i,[type,elite]] of c.group.entries()){
   const u=2.4*i,r=4+Math.sqrt(i)
   const marker=s.spawn(type,Math.sin(u)*r,Math.cos(u)*r,elite)
   if(marker)marker.time=1.05
 }
}
export const bossLabel=c=>bosses[c.sector].name
const flags=['auto','res','dash','fire','alt','use','skill','tapFire','tapAlt','tapUse','reload']
const finite=(v,max)=>Number.isFinite(v)&&Math.abs(v)<=max
export function inputCopy(q){
 require(q&&finite(q.x??0,1.52)&&finite(q.z??0,1.52))
 const out={x:q.x||0,z:q.z||0}
 if(q.aim){
  require(finite(q.aim.x,512)&&finite(q.aim.z,512))
  out.aim={x:q.aim.x,z:q.aim.z}
 }
 for(const k of flags)if(q[k])out[k]=true
 return out
}
export const frameLimit=36000
export function trace(s){
 const p=s.p
 return JSON.stringify([s.t,s.done||'',s.wave,s.steps,p.x,p.z,p.hp,p.shield,p.charge,p.energy,s.kills,s.perfect,s.shots,s.hits,s.dealt,s.received,
  s.enemies.map(q=>[q.type,q.x,q.z,q.hp,q.a,q.phase,q.cd]),s.bullets.map(q=>[q.x,q.z,q.vx,q.vz]),s.stats.links,s.mission||null,
  s.target?[s.target.x,s.target.z,s.target.hp,!!s.target.powered,!!s.target.docked,s.limit]:null])
}
export function beginRecord(config){return {format:'VOIDWAKE-3D/5',config:normalize(config),count:0,rows:[]}}
export function record(out,input){
 if(out.count>=frameLimit)return false
 const i=inputCopy(input),last=out.rows.at(-1)
 if(last&&JSON.stringify(last[1])===JSON.stringify(i))last[0]++
 else out.rows.push([1,i])
 out.count++
 return true
}
export function playback(source){
 if(source?.format==='VOIDWAKE-3D/4')throw Error('Повтор записан в прежней симуляции. Откройте его в стенде версии 5.0 или 6.0.')
 if(source?.format==='VOIDWAKE-3D/3')throw Error('Повтор записан в прежней симуляции. Воспроизведите его в стенде версии 4.0.')
 require(source?.format==='VOIDWAKE-3D/5'&&int(source.count,frameLimit)&&source.count>0)
 require(Array.isArray(source.rows)&&source.rows.length<=frameLimit)
 let total=0,index=0,local=0
 const rows=source.rows.map(row=>{
  require(Array.isArray(row)&&int(row[0],frameLimit)&&row[0]>0);total+=row[0]
  return [row[0],inputCopy(row[1])]
 })
 require(total===source.count&&typeof source.check==='string'&&source.check.length<=160000)
 const config=normalize(source.config)
 return {config,total,check:source.check,next(){
   if(index===rows.length)return null
   const [length,keys]=rows[index]
   if(++local>=length){local=0;index++}
   return keys
 }}
}
