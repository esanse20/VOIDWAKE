// Identical controls for every run. Empty profile, no metaprogression.
// Individual room trials, deliberately not an estimate of player win rate.
import {start} from '../src/run.js'
import {tick,encounter} from '../src/sim.js'
import {roles,weapons,by} from '../data/gear.js'
import {matching} from '../data/styles.js'
import {doctrine} from '../data/fieldcraft.js'
import {deliberate} from './choices.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const trials=[]
function fight(id,weapon,style,mods,sector,kind,seed,tag){
 const r=start(seed,id,weapon,0,{specialty:style})
 const boss=kind==='boss',depth=boss?7:4
 Object.assign(r,{stage:'battle',sector,depth,mods:[...mods],charge:0,node:{kind,depth,id:depth+'-0',task:boss?'boss':'clear'}})
 const s=encounter(r),p=s.p
 assert.equal(r.specialty||'',style)
 let casts=0,alt=0,peak=0,total=0
 const phases=new Set()
 for(let n=0;n<60*192&&!s.done;n++){
  const i=deliberate(s),cd=p.cd,a=s.shots
  tick(s,i)
  if(cd<p.cd)casts++
  if(s.shots>a&&p.heavy)alt++
  if(s.pack6)peak=Math.max(peak,s.pack6.level)
  if(!s.complete)total=s.t
  const guardian=s.enemies.find(q=>q.boss)
  if(guardian)phases.add(guardian.phase)
 }
 const row={tag,id,weapon,style,mods,seed,sector,kind,result:s.done||'timeout',time:+total.toFixed(2),kills:s.kills,received:Math.round(s.received),hp:Math.round(p.hp),perfect:s.perfect,casts,peak,events:s.rig?.events||{},primary:s.shots-alt,alt,quick:s.stats.quick,links:s.stats.links,phases:[...phases]}
 if(!s.done)console.log('STUCK',JSON.stringify(row),s.task,p.x,p.z)
 trials.push(row)
 return row
}
const seeds=process.argv.slice(3)
if(!seeds.length)seeds.push('МЕРИДИАН-071')
for(const seed of seeds){
 for(const role of roles)for(const {id:style} of matching(role.id)){
  // All ten kits face an early crowd and five guardians. The same
  // neutral defensive kit scales with sector, no free damage stack.
  for(const sector of [0,1,2,3,4]){
   const mods=['plate','wing','guard','convert','motor','renew'].slice(0,2+sector)
   fight(role.id,role.weapon,style,mods,sector,'boss',seed,'pilot')
   if(sector===0||sector===3)fight(role.id,role.weapon,style,mods,sector,'battle',seed,'pilot')
  }
 }
 for(const w of weapons)for(const p of doctrine[w.id].paths){
  const role=roles.find(r=>r.weapon===w.id)?.id||'sniper'
  for(const kind of ['battle','elite','boss'])fight(role,w.id,'',p.ids,0,kind,seed,p.link)
 }
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(trials))
const pass=arr=>arr.filter(t=>t.result==='reward').length+'/'+arr.length
console.log('room trials',trials.length,'completed',pass(trials),'deaths',trials.filter(t=>t.result==='death').length)
for(const role of roles)for(const {id} of matching(role.id)){
 const group=trials.filter(q=>q.style===id)
 console.log(role.id,id,'crowd',pass(group.filter(q=>q.kind==='battle')),'boss',pass(group.filter(q=>q.kind==='boss')),'casts',group.reduce((n,q)=>n+q.casts,0),'proc',group.reduce((n,q)=>n+(q.events[id]||0),0))
}
assert.ok(!trials.some(q=>q.result==='timeout'))
assert.ok(trials.every(q=>q.primary+q.alt>0))
assert.equal(new Set(trials.filter(q=>q.casts).map(q=>q.style).filter(Boolean)).size,20)
