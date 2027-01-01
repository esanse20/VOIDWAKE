// Probes only the established test pilot. Never modify the engine, import a
// profile or write to the reference tree. See BALANCE.md for paired cases.
// node tests/pressure8.mjs /path/to/VOIDWAKE-3D-7.0 [trials] [levels] [policy]
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]||'.')
const url=f=>pathToFileURL(resolve(root,f)).href
const target=url('tests/cohort7.mjs')
const key=t=>[t.seed,t.level,t.role,t.strategy,+t.trained].join('/')
const reference=process.env.CHECK7?new Map(gunzipSync(readFileSync(resolve(root,'tests/results/7.0/routes.jsonl.gz'))).toString().trim().split('\n').map(l=>{const t=JSON.parse(l);return [key(t),[t.ticks,t.cleared,t.kills,t.won]]})):null
const observer=registerHooks({load(id,ctx,next){
 const module=next(id,ctx)
 if(id!==target)return module
 const tick='tick(s,steering(s,f,strategy,local))'
 const source=module.source.toString()
 assert.equal(source.split(tick).length,2)
 const probe=`
   if(!f)Object.assign(row,{dashes:0,perfect:0,hits:0,peak:0,peakReady:0,maxHp:s.max,shield:s.shieldMax,closeFight:0})
   const before=s.p.dash,received=s.received
   ${tick}
   if(s.p.dash>before)row.dashes++
   if(s.received>received)row.hits++
   const live=s.enemies.reduce((n,e)=>n+(e.hp>0&&!e.death&&!e.watch?1:0),0)
   if(live)row.closeFight++
   row.peak=Math.max(row.peak,live)
   row.peakReady=Math.max(row.peakReady,live+s.spawns.length)
   row.perfect=s.perfect
   `
 return {...module,source:source.replace(tick,probe)}
}})
const {trip}=await import(target)
observer.deregister()
const {roles}=await import(url('data/gear.js'))
const comma=(n,d)=>(process.argv[n]||d).split(',')
for(const trial of comma(3,'0,1').map(Number))
 for(const level of comma(4,'0,3,6,10').map(Number))
  for(const strategy of comma(5,'tactical'))
   for(const role of roles)for(const trained of [false,true]){
    if(process.env.ROLE&&!process.env.ROLE.split(',').includes(role.id))continue
    if(process.env.TRAINED!=null&&trained!==!!+process.env.TRAINED)continue
    try{
     const t=trip({trial,role,level,strategy,trained,walkingAim:!!process.env.WALKING_AIM})
     const {seed,won,source,impact,cleared,ticks,stops,kills,weapon,style}=t
     if(reference)assert.deepEqual([ticks,cleared,kills,won],reference.get(key(t)),key(t))
     const combat=stops.filter(q=>q.task).map(({n,kind,task,gun,fight,hp,maxHp,shield,hits,dashes,perfect,kills,taken,peak,peakReady,closeFight})=>({n,kind,task,gun,fight,hp,maxHp,shield,hits,dashes,perfect,kills,taken,peak,peakReady,active:+(closeFight/60).toFixed(2)}))
     console.log(JSON.stringify({seed,trial,level,strategy,role:role.id,trained,weapon,style,won,source,impact,cleared,ticks,kills,combat}))
    }catch(error){console.error(JSON.stringify({trial,level,strategy,role:role.id,trained,error:error.message,stack:error.stack}));process.exitCode=1}
   }
