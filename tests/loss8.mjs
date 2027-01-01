// Nominal impact matrix. Trigger a real windup on an unobstructed range,
// then pass the emitted warning or single projectile through the engine's
// damage pipeline with full HP, with/without shield. This measures a hit,
// not the probability of taking it or the sum of an entire fan.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {strict as assert} from 'node:assert'
const root=resolve(process.argv[2]||'.')
const url=f=>pathToFileURL(resolve(root,f)).href
const {roles}=await import(url('data/gear.js'))
const {beasts,bosses}=await import(url('data/beasts.js'))
const {start}=await import(url('src/run.js'))
const {encounter}=await import(url('src/sim.js'))
const {makeEnemy,updateEnemy}=await import(url('src/ai.js'))
const {trialMove}=await import(url('src/threatsBoss.js'))
const round=n=>+n.toFixed(3)
const abilities=[]
function wind(d,phase,cycle,variant=0,trial='',molt=false,mutation=''){
 const e=makeEnemy(d.id,0,-1,1,variant>0)
 Object.assign(e,{phase,age:3,hp:e.max*[0,1,.5,.3][phase],variant,cycle,trial,molt,mutation,cd:0,a:0})
 const trigger=start('УРОН','vanguard','blade',0)
 Object.assign(trigger,{sector:d.sector,depth:7,node:{kind:'boss',id:'7-0',depth:7,task:'boss',trial}})
 const s=encounter(trigger)
 s.obstacles.length=s.spawns.length=0
 s.enemies=[e];s.p.x=0;s.p.z=.65
 if(mutation==='relay')s.enemies.push(makeEnemy('hound',2,-1))
 updateEnemy(s,e,1/60)
 assert.ok(e.wind>=.5,d.id+' '+e.action)
 for(const q of [...s.warns,...(e.salvo||[]).map(v=>({kind:'bullet',dmg:v.dmg,delay:e.wind}))]){
  if(abilities.some(v=>v.type===d.id&&v.action===(e.action||d.id)&&v.phase===phase&&v.kind===q.kind&&v.dmg===q.dmg&&v.variant===variant&&v.trial===trial&&v.molt===molt&&v.mutation===mutation))continue
  abilities.push({type:d.id,sector:d.sector,phase,variant,trial,molt,mutation,action:e.action||d.id,kind:q.kind,dmg:q.dmg,wind:q.delay,owner:e})
 }
}
for(const d of beasts){
 for(let v=0;v<=4;v++)wind(d,1,0,v)
 if(d.id==='morph')wind(d,2,0,0,'',true)
 for(const m of ['prism','drift','relay'])wind(d,1,0,5,'',false,m)
}
for(const d of bosses){
 const trial=({1:'petals',2:'echo',4:'horizon'})[d.sector]
 for(let phase=1;phase<=3;phase++)for(const t of trial?['',trial]:['']){
  const list=trialMove({phase,trial:t},d)
  for(const [i] of list.entries())wind(d,phase,i,0,t)
 }
}
const matrix=[]
for(const level of [0,3,6,10])for(const role of roles)for(let sector=0;sector<5;sector++){
 const r=start('УРОН',role.id,role.weapon,level)
 Object.assign(r,{stage:'battle',sector,depth:7,node:{kind:'boss',id:'7-0',depth:7,task:'boss'}})
 const s=encounter(r)
 for(const [i,hit] of abilities.entries()){
  if(hit.sector!==sector)continue
  for(const shield of [0,s.shieldMax]){
   Object.assign(s.p,{hp:s.max,shield,iframes:0,death:0})
   s.received=0
   s.hurt(hit.owner,hit.dmg,hit.kind)
   assert.ok(s.p.hp>=s.max*.36-1e-6&&s.received>0)
   matrix.push([level,role.id,i,s.max,shield,round(s.received),round(s.max-s.p.hp)])
  }
 }
}
assert.deepEqual(new Set(abilities.map(h=>h.type)),new Set([...beasts,...bosses].map(d=>d.id)))
console.log(JSON.stringify({abilities:abilities.map(({owner,...q})=>q),columns:['level','role','hitIndex','hull','shield','taken','hpLost'],matrix}))
