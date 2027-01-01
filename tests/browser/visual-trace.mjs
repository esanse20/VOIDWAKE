// Run via tests/qa.mjs visual. For a side-by-side comparison, also supply
// VOIDWAKE3D_REFERENCE_PORT with a local server for the unchanged 4.0 source. Paired mode uses the 4.0 route in both tabs.
import {go,js,send,size,close} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const compare=process.env.VOIDWAKE3D_REFERENCE_PORT,local=process.env.VOIDWAKE3D_PORT??'8775'
if(compare)assert.ok(/^\d{1,5}$/.test(compare)&&Number(compare)<=65535&&compare!==local)
async function trace(plan,draw){
 const {startRoom,paint,step}=take
 await startRoom(plan)
 const {s}=take,{stage}=qa
 const trace=[],seen=new Set(),bosses=new Set()
 let drawn=0,poses=0,volumes=0
 const state=()=>JSON.stringify([s.t,s.p,s.kit,s.done,s.stop,s.received,s.dealt,s.wave,s.kills,s.perfect,s.shots,s.hits,s.target?.hp,s.complete,s.failed,
   s.enemies.map(e=>[e.type,e.r,e.x,e.z,e.a,e.hp,e.cycle,e.action,e.wind,e.recover,e.cd,e.stun,e.weak,e.variant,e.phase,e.protected,e.frozen,e.burn,e.poison,e.death,e.jump]),
   s.bullets.map(v=>[v.x,v.z,v.vx,v.vz,v.r,v.friend,v.time,v.dmg,v.shot]),
   s.warns.map(o=>[o.kind,o.x,o.z,o.r,o.a,o.arc,o.width,o.time,o.delay,o.dmg]),
   s.effects.map(v=>[v.kind,v.x,v.z,v.r,v.time]),s.spawns.map(v=>[v.type,v.x,v.z,v.time]),
   s.drones.map(v=>[v.x,v.z,v.time,v.cd]),s.zones.map(v=>[v.x,v.z,v.kind,v.r,v.time])])
 let fired=false,marks=0
 for(let j=1;j<=plan.ticks&&!s.done;j++){
  const prev=s.shots
  step()
  const i=take.input
  const impact=s.shots!==prev
  const line=state()
  trace.push(JSON.stringify([i.x,i.z,i.aim?.x,i.aim?.z,i.fire,i.alt,i.use,i.dash,i.skill,i.res,i.reload]),line)
  if(impact)fired=true
  if(j===1||j%43===0||impact&&marks<5||j===plan.ticks){
   if(impact)marks++
   if(draw){
    paint(Math.min(.05,(j-drawn)/60))
    if(line!==state())throw Error('Simulation changed while rendering '+plan.seed+' at '+j)
    drawn=j
    const model=stage.actorPool.get('@'+(s.paint||'base')+s.run.role+s.run.weapon+s.run.mods.filter(x=>['halo','wing','drone','battery','plate','prism'].includes(x)).join())?.[0]
    if(!model||!model.visible||!model.matrixWorld.elements.every(Number.isFinite))throw Error('Missing or invalid actor '+plan.seed)
    const p=s.p
    if(Math.hypot(model.position.x-p.x,model.position.z-p.z)>1e-5)throw Error('Detached actor')
    poses++
    const risk=stage.riskPool?.filter(m=>m.visible)||[]
    if(s.warns.length!==risk.length||risk.some(m=>!s.warns.includes(m.last)))throw Error('Warning count or ID')
    volumes+=risk.length
   }
  }
  for(const e of s.enemies){
    seen.add(e.type)
    if(e.boss)bosses.add(e.type+'/'+e.phase)
  }
 }
 const data=new TextEncoder().encode(trace.join('\n'))
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('')
 return {poses,volumes,simulation:{sha,seed:plan.seed,role:s.role.id,weapon:s.weapon.id,n:take.n,fired,shots:s.shots,
   enemies:[...seen],bosses:[...bosses],hp:s.p.hp,shield:s.p.shield,received:s.received,dealt:s.dealt,kills:s.kills,done:s.done}}
}
async function suite(port,expected,plain){
 process.env.VOIDWAKE3D_PORT=port
 await go('?qa')
 const info=await js('('+setupControlled.toString()+')()')
 assert.equal(info.version,expected)
 await js('window.runTrace='+trace.toString()+';true')
 const rows=[]
 for(const [a,role] of info.roles.entries())for(const [b,weapon] of info.weapons.entries()){
  const i=a*11+b
  const p={legacy:!!compare,seed:'ПУЛЬС-'+i,sector:i%5,role,weapon,delay:121,quality:i%3,reduce:i%5===0,
    mods:['anchor','plate','prism','twin','frost','drone','mine','coil','link','phase','void','scope'],
    ticks:a===0&&b<5?4000:381}
  const run=draw=>js('runTrace('+JSON.stringify(p)+','+draw+')')
  const original=plain?await run(false):null
  const frame=await run(true)
  if(original)assert.deepEqual(frame.simulation,original.simulation)
  assert.ok(frame.poses>1&&frame.simulation.fired,p.seed)
  rows.push(frame)
  if(b===0)console.log(expected,p.seed,role,frame.simulation.shots,frame.simulation.n)
 }
 assert.equal(await js('qa.stage.gl.getContext().getError()'),0)
 writeFileSync('visual-trace-'+expected+'.json',JSON.stringify(rows,null,2))
 return rows
}
try{
 await size(1440,810)
 const refs=compare?await suite(compare,process.env.VOIDWAKE3D_REFERENCE_VERSION||'4.0',false):null
 const rows=await suite(local,'7.0',true)
 if(refs)assert.deepEqual(rows.map(x=>x.simulation),refs.map(x=>x.simulation))
 const bosses=new Set(rows.flatMap(r=>r.simulation.bosses))
 console.log(JSON.stringify({reference:!!refs,pairs:rows.length,ticks:rows.reduce((n,r)=>n+r.simulation.n,0),poses:rows.reduce((n,r)=>n+r.poses,0),
   volumes:rows.reduce((n,r)=>n+r.volumes,0),bosses:[...bosses],shots:rows.reduce((n,r)=>n+r.simulation.shots,0)}))
}finally{await close()}
