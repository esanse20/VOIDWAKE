// Fixed-room pressure and local population density at first contact. The pilot
// holds position for 18 seconds or until defeat. Visit sensors, not teleports,
// are tested separately in pressure8.mjs.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {strict as assert} from 'node:assert'
const root=resolve(process.argv[2]||'.')
const url=f=>pathToFileURL(resolve(root,f)).href
const {roles}=await import(url('data/gear.js'))
const {start}=await import(url('src/run.js'))
const {allMarks}=await import(url('tests/relocate.js'))
const {localize}=await import(url('src/compartments.js'))
const {tick,encounter}=await import(url('src/sim.js'))
const round=n=>+n.toFixed(2)
function sample(kind,sector,role,trial,level){
 const seed='ДАВЛЕНИЕ-'+trial,depth=kind==='boss'?7:4
 const r=start(seed,role.id,role.weapon,level)
 Object.assign(r,{stage:'battle',sector,depth,node:{kind,id:depth+'-0',depth,task:kind==='boss'?'boss':'clear'}})
 const s=encounter(r),h=s.world?.complex,core=h?.rooms.find(c=>c.k==='core')
 let area=0
 const step=.25
 const width=h?core.maxX:s.w,height=h?core.maxZ:s.h
 for(let x=h?core.minX+step/2:-s.w+step/2;x<width;x+=step)for(let z=h?core.minZ+step/2:-s.h+step/2;z<height;z+=step){
  const q={x,z}
  if((!h||h.at(q)===core)&&!s.blocked(q,s.p.r))area+=step*step
 }
 const beacons=allMarks(s)
 assert.ok(beacons.every(q=>!s.blocked(q,q.r)))
 const actors=beacons.filter(q=>!h||h.at(q)===core)
 const types=actors.map(e=>e.type)
 if(h){
  const start=[{x:0,z:5.7},{x:0,z:6.5},{x:0,z:7.5},...core.tiles].find(p=>h.at(p)===core&&!s.blocked(p,s.p.r))
  assert.ok(start)
  s.p.x=start.x;s.p.z=start.z
  localize(s)
 }
 const initial=[s.p.x,s.p.z]
 let hits=0,first=null,peak=0,fire=0,press=0
 for(let f=0;f<18*60&&!s.p.death&&!s.done;f++){
  const before=s.received
  tick(s,{})
  if(s.received>before){hits++;first??=round(s.t)}
  const live=s.enemies.filter(e=>!e.death&&!e.watch&&e.hp>0)
  peak=Math.max(peak,live.length)
  if(live.some(e=>e.wind))fire++
  if(s.warns.length||s.bullets.some(q=>!q.friend)||live.some(e=>e.wind))press++
 }
 console.log(JSON.stringify({sector,trial,level,role:role.id,kind,initial,n:actors.length,types,area:round(area),peak,first,hits,damage:round(s.received),lost:round(s.max-s.p.hp),alive:s.p.hp>0,time:round(s.t),winding:round(fire/60),threat:round(press/60)}))
}
for(const level of [0,6])for(const kind of ['battle','elite','mini','boss'])for(let sector=0;sector<5;sector++)for(const role of roles)for(let trial=0;trial<3;trial++)sample(kind,sector,role,trial,level)
