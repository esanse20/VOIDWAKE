import {start} from '../src/run.js'
import {encounter} from '../src/sim.js'
import {guidance,lights} from '../src/navigator.js'
import {observe} from '../src/discovery.js'
import {tickDoors} from '../src/compartments.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const point=q=>[q.x,q.z]
function walk(i){
 const r=start('ШЛЮЗ-'+i,'sniper','rifle')
 Object.assign(r,{sector:i%5,depth:3,node:{kind:'battle',task:'clear',depth:3,id:'3-2'}})
 const s=encounter(r),{p,world:w}=s,h=w.complex
 s.complete=true
 const frames=[]
 let detour=0
 for(let j=0;j<1800&&Math.hypot(p.x-s.door.x,p.z-s.door.z)>1.55;j++){
  const nav=guidance(s),q=nav.path[0]
  assert.ok(q,nav.label)
  if(j%4===0){
   const cell=h.current
   const marks=lights(s)
   for(const d of marks)assert.ok(h.at(d)===cell&&!s.blocked(d,p.r))
   frames.push({p:point(p),room:h.rooms.indexOf(cell),dots:marks.map(d=>[...point(d),d.a]),gate:nav.gate?.id,label:nav.label||'К шлюзу',y:w.floor(p.x,p.z)})
   if(nav.path.length>=2)detour++
  }
  tickDoors(s,1/60)
  const to=nav.gate&&nav.path.length===1&&Math.hypot(q.x-p.x,q.z-p.z)<.28?nav.gate:q
  const a=Math.atan2(to.x-p.x,to.z-p.z)
  s.move(p,Math.sin(a)*.1,Math.cos(a)*.1);s.t+=1/60;observe(s)
 }
 assert.ok(frames.length<450)
 const rooms={}
 for(const {room} of frames)if(!rooms[room]){
  const c=h.rooms[room]
  rooms[room]={tiles:c.tiles.map(t=>[...point(t),t.y]),name:c.title,obs:s.obstacles.filter(q=>h.at(q)===c).map(q=>[...point(q),q.r]),
   edges:c.sides.map(d=>[...point(d),d.di,d.dj,d.door?.id])}
 }
 return {seed:r.seed,title:w.name,sector:r.sector+1,frames,rooms,detour}
}
const rows=Array.from({length:80},(_,i)=>walk(i)).sort((a,b)=>b.detour-a.detour)
const best=[rows[0]]
for(const r of rows)if(!best.some(a=>a.title===r.title||a.sector===r.sector)&&best.length<3)best.push(r)
writeFileSync('protocol8/traces.js','window.traces='+JSON.stringify(best,(k,v)=>typeof v==='number'?+v.toFixed(3):v))
console.log(best.map(r=>[r.title,r.seed,r.detour,r.frames.length]))
