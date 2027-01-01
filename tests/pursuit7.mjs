// Can a mobile sentry see and engage a pilot who waits behind cover?
// These are single-actor movement probes, with the real geometry, post,
// steering and AI updates, stopped as soon as the attack tell begins.
// Up to 25 simulated seconds around the hub. A long way around a rear
// passage puts the slower suits over 35 metres away, so allow 45 there.
import {pathToFileURL} from 'node:url'
import {start} from '../src/run.js'
import {assumePost} from '../src/director7.js'
import {encounter,tick} from '../src/sim.js'
import {makeEnemy,updateEnemy} from '../src/ai.js'
import {dist} from '../src/room.js'
import {isolated,allMarks} from './relocate.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
export function rehearse(j,sector,edition=8){
 const rows=[]
 const seed=j?'ПЕРЕХОД-'+j:'ЛАБ-1',r=start(seed,'vanguard','blade',j%3*3)
 const depth=j%4
 Object.assign(r,{edition,stage:'battle',sector,depth,cleared:8*sector+depth,node:{id:depth+'-0',kind:'elite',depth,task:'clear'}})
 const s=encounter(r),h=s.world.complex
 // First 48 seeds preserve the reproducible, neutral-side regression.
 // Later seeds include actual handedness, second wing, split watches
 // and rearguards. Advance the wave counter via the game's own tick.
 const wave=j<48?1:[1,2,s.waves,1,2,Math.min(3,s.waves)][j%6]
 for(let n=1;n<wave;n++){
  isolated(s);tick(s)
  assert.equal(s.wave,n+1)
 }
 const roster=allMarks(s).filter(q=>q.post&&q.type!=='hive')
 for(const q of roster){
  const core=h.at(q)
  if(j<48&&core.k!=='core')continue
  const p=s.p,eligible=[]
  const f=j<48?2.26:s.world.size/2-p.r-.04
  const offsets=[[0,0],[f,f],[-f,f],[f,-f],[-f,-f]]
  if(j>=48)offsets.push([f,0],[-f,0],[0,f],[0,-f])
  for(const t of core.tiles)for(const [x,z]of offsets){
   const b={x:t.x+x,z:t.z+z}
   if(s.blocked(b,p.r+.03)||h.at(b)!==core||dist(q,b)<(j<48?5:3.1)||s.lineOfSight(q,b,.09))continue
   eligible.push(b)
  }
  eligible.sort((a,b)=>dist(b,q)-dist(a,q))
  if(!eligible.length)continue
  const target=eligible[(j+q.post.rank)%Math.min(j<48?3:12,eligible.length)]
  Object.assign(p,target)
  isolated(s)
  assert.equal(h.current,core)
  const e=makeEnemy(q.type,q.x,q.z,1,q.elite)
  s.enemies=[e];s.warns=[];s.t=0
  if(j<48)e.post={...q.post}
  else assumePost(s,e,{post:{...q.post}})
  let k=0,clear=null,idle=0,stuck=0
  const path=[]
  for(;k<60*(core.k==='core'?25:45)&&!e.wind;k++){
   const x=e.x,z=e.z
   if(k%60===0)path.push([+x.toFixed(2),+z.toFixed(2)])
   s.t+=1/60;updateEnemy(s,e,1/60)
   assert.ok(Number.isFinite(e.x+e.z)&&h.at(e)===core&&!s.blocked(e,e.r-1e-5),seed+' / '+sector+' / '+e.type+' / '+k)
   if(clear==null&&s.lineOfSight(e,p,.09))clear=k+1
   idle=Math.hypot(e.x-x,e.z-z)<.001?idle+1:0
   stuck=Math.max(idle,stuck)
  }
  const row={sector,seed,room:core.k,wave,plan:core.plan,enemy:e.type,elite:e.elite,rank:e.post.rank,to:target,from:path[0],distance:+dist(q,p).toFixed(2),stuck,clear,k,attack:e.wind>0}
  if(row.attack)assert.ok(clear&&s.lineOfSight(e,p,.09))
  else row.path=path
  rows.push(row)
 }
 return rows
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
const count=Number(process.argv[2]||240),record=process.argv[3]
const rows=[]
for(let j=0;j<count;j++)for(let sector=0;sector<5;sector++)rows.push(...rehearse(j,sector))
if(record)writeFileSync(record,JSON.stringify(rows)+'\n')
const bad=rows.filter(q=>!q.attack)
console.log('PURSUIT',JSON.stringify({entries:rows.length,engaged:rows.length-bad.length,rooms:[...new Set(rows.map(q=>q.room))],waves:[...new Set(rows.map(q=>q.wave))],types:new Set(rows.map(q=>q.enemy)).size,plans:new Set(rows.map(q=>q.plan).filter(Boolean)).size,
 stuck:rows.filter(q=>q.stuck>90).length,peak:Math.max(...rows.map(q=>q.stuck)),p95:rows.map(q=>q.k).sort((a,b)=>a-b)[Math.ceil(rows.length*.95)-1]}))
if(bad.length)console.log('TIMEOUT',JSON.stringify(bad[0]))
assert.ok(rows.length&&bad.length===0)
assert.ok(rows.every(q=>q.stuck<=90))
}
