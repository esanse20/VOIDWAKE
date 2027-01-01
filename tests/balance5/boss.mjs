// Matched late fight: fixed kit, fixed gun, full health, empty resonance.
// Q and R are independently held back at the input boundary only.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {engine,watchImpact} from './flight.mjs'
const [path,count='12',first='1',resume]=process.argv.slice(2)
assert.ok(path&&+first>0&&+count>0,'node boss.mjs <game> [count] [first] [resume.jsonl]')
const game=await engine(path)
const ids=new Set(resume&&existsSync(resume)?readFileSync(resume,'utf8').trim().split('\n').filter(Boolean).map(row=>JSON.parse(row).id):[])
const kit='plate wing renew guard pulse mirror edge frost shatter claw fang motor'.split(' ')
assert.ok(kit.every(k=>game.by(game.modules,k)))
const round=n=>+n.toFixed(3)
function duel(seed,role,gun,skill,resonance){
 const r=game.start(seed,role,gun,10)
 Object.assign(r,{sector:4,depth:7,stage:'battle',mods:[...kit]})
 r.node=game.route(r)[7][0]
 const s=game.encounter(r),p=s.p
 assert.ok(s.kind==='boss'&&s.level===10&&p.hp===s.max&&p.shield===s.shieldMax&&p.charge===0)
 const finalHit=watchImpact(game,s)
 let casts=0
 for(let k=0;k<60*240&&!s.done;k++){
  const i=game.control.deliberate(s),cooldown=p.cd
  if(!skill)i.skill=false
  if(!resonance)i.res=false
  game.tick(s,i)
  if(p.cd>cooldown)casts++
 }
 assert.ok(['reward','death'].includes(s.done))
 if(!skill)assert.equal(casts,0)
 if(!resonance)assert.equal(s.stats.resonances,0)
 return {win:s.done==='reward',sec:round(s.t),hp:round(p.hp),shieldEnd:round(p.shield),
   hpLost:round(s.max-p.hp),shield:round(s.stats.blocked),raw:round(s.received),
   casts,perfect:s.perfect,res:s.stats.resonances,quick:s.stats.quick,
   cracks:s.stats.ruptures||0,cause:s.source||'',death:finalHit()}
}
for(let n=+first;n<+first+(+count);n++){
 const seed='ПУЛЬС-'+String(n).padStart(3,'0')
 for(const gun of ['hammer','rifle'])for(const {id:role} of game.roles)for(const Q of [true,false])for(const R of [true,false]){
  const mode=(Q?'Q':'-')+(R?'R':'-')
  const id=[game.tag,seed,gun,role,mode].join('/')
  if(ids.has(id))continue
  console.log(JSON.stringify({id,version:game.tag,job:'boss',seed,gun,role,mode,...duel(seed,role,gun,Q,R)}))
 }
}
