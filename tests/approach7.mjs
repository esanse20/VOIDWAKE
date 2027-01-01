// Observe an actual reinforcement wave from a legal point just inside
// the gate. The observer remains passive. No damage boost or invulnerability.
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {tick,encounter} from '../src/sim.js'
import {dist} from '../src/room.js'
import {localize,other} from '../src/compartments.js'
import {forms} from '../data/beasts.js'
import {allMarks,isolated} from './relocate.js'
import {writeFileSync} from 'node:fs'
const records=[]
for(let j=0;j<Number(process.argv[2]||32);j++)for(let sector=0;sector<5;sector++){
 const seed=j?'КАРАУЛ-'+j:'ЛАБ-1',level=j%2?0:3
 const r=start(seed,'sniper','rail',level),depth=j%4
 Object.assign(r,{stage:'battle',sector,depth,cleared:8*sector+depth,node:{id:depth+'-0',kind:'elite',depth,task:'clear'}})
 const s=encounter(r),h=s.world.complex,p=s.p
 const wave=[2,2,s.waves,3][j%4]
 for(let n=1;n<wave;n++){
  isolated(s);tick(s)
  assert.equal(s.wave,n+1)
 }
 const hidden=allMarks(s).filter(q=>q.post&&q.watch&&h.at(q)!==h.current)
 if(!hidden.length)continue
 const cell=h.at(hidden[j%hidden.length])
 if(!hidden.some(q=>h.at(q)===cell&&q.type!=='hive'))continue
 const choices=[]
 for(const d of cell.ports)if(other(d,cell).k!=='out'){
  for(const a of [-1,1]){
   const u={x:d.x+a*d.di*1.16,z:d.z+a*d.dj*1.16}
   if(!s.blocked(u,p.r)&&h.at(u)===cell)choices.push({d,u})
  }
 }
 if(!choices.length)continue
 const {u,d}=choices.sort((a,b)=>dist(p,a.u)-dist(p,b.u))[j%choices.length]
 const asleep=hidden.map(q=>q.time)
 for(let k=0;k<12;k++)tick(s)
 assert.deepEqual(hidden.map(q=>q.time),asleep)
 assert.ok(!s.enemies.length&&!s.warns.length)
 Object.assign(p,u)
 localize(s)
 assert.equal(h.current,cell)
 let tell=0,clear=0,revive=0,idle=0,observed=0,first='',where=null
 const timers=new WeakMap()
 for(let k=1;k<=60*48;k++){
  tick(s)
  assert.equal(h.current,cell)
  for(const e of s.enemies){
   assert.equal(h.at(e),cell)
   if(!e.watch&&!revive)revive=k
   if(!observed)observed=k
   const visible=s.lineOfSight(e,p,.09)
   if(visible){
    if(!clear)clear=k
   }
   if(e.watch&&visible&&dist(e,p)<=forms[e.type].reach+.3){
    const t=(timers.get(e)||0)+1
    if(t>idle)where=[e.type,+dist(e,p).toFixed(2)]
    timers.set(e,t);idle=Math.max(idle,t)
   }else timers.delete(e)
   if(e.wind&&!tell){tell=k;first=e.type}
  }
  if(tell||p.death)break
 }
 records.push({seed,sector,level,depth,wave,room:cell.k,at:u,gate:[d.x,d.z],members:hidden.filter(q=>h.at(q)===cell).map(q=>q.type),first,tell,observed,clear,revive,idle,where})
}
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(records)+'\n')
const count=f=>records.filter(f).length,pct=(v,f)=>records.map(f).sort((a,b)=>a-b)[Math.ceil(records.length*v)-1]
console.log(JSON.stringify({n:records.length,failed:count(q=>!q.tell),rooms:[...new Set(records.map(q=>q.room))],tell:[.5,.95,1].map(p=>pct(p,q=>q.tell)),long:count(q=>q.revive-q.observed>600),maxIdle:pct(1,q=>q.idle),sight:count(q=>q.idle>60)}))
assert.ok(records.length&&records.every(q=>q.tell))
assert.ok(records.every(q=>q.observed>60&&q.revive>=q.observed&&q.revive-q.observed<260&&q.idle<60))
