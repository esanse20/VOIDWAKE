import {test} from 'node:test'
import assert from 'node:assert/strict'
import {roles,weapons} from '../data/gear.js'
import {matching} from '../data/styles.js'
import {advantages,roster} from '../data/suits.js'
import {fresh,parse} from '../src/save.js'
import {finish} from '../src/run.js'
import {fitting,targets,fitStep} from '../src/fitting.js'
import {encounter,tick} from '../src/sim.js'
import {displayPilot,directImpact,pilotStep} from '../src/pilot6.js'
import {fixed,step,bullet,skill,shot,dash} from './rigCases.js'
import {makeHero} from '../src/hero.js'

test('Ангар · три стартовых костюма, две специализации и 110 комплектов',()=>{
 const v=fresh()
 assert.equal(roles.length,10)
 assert.equal(weapons.length,11)
 assert.deepEqual(roster(v,false).slice(0,3).map(r=>r.id),['vanguard','sniper','cryo'])
 assert.deepEqual(roster(v,true),roles)
 assert.deepEqual(parse(JSON.stringify(v)),v)
 for(const {id,weapon} of roles){
  assert.equal(matching(id).length,2)
  assert.equal(advantages[id].length,2)
  assert.ok(weapons.some(w=>w.id===weapon))
  for(const w of weapons){
   const hero=makeHero(id,w.id)
   let tris=0,calls=0
   hero.traverse(obj=>{if(obj.isMesh){tris+=obj.geometry.index.count/3;calls++}})
   assert.ok(tris<=32000&&calls<=24,id+' '+w.id+' '+tris+'/'+calls)
  }
 }
})
for(const {id:role,weapon,name}of roles)test('Проба · '+name+' не изменяет профиль',()=>{
 const v=fresh(),snapshot=structuredClone(v),c={role,weapon,specialty:matching(role)[0].id}
 const r=fitting(c,'new'),s=encounter(r)
 targets(s)
 assert.equal(s.enemies.length,3)
 assert.equal(s.spawns.length,0)
 assert.equal(r.specialty,c.specialty)
 assert.equal(s.ready,true)
 for(let i=0;i<380;i++)fitStep(s,{aim:s.enemies[0],skill:i===1,fire:true,res:i===2})
 assert.ok(s.dealt>0&&s.usedSkill&&s.stats.resonances===1&&s.shots>0)
 assert.ok(!s.done&&!s.complete&&!s.p.death)
 assert.ok(!finish(v,r))
 assert.deepEqual(v,snapshot)
})
test('Крионик · повторная встреча с одним залпом не создаёт лишний кристалл',()=>{
 const [s,p,e]=fixed([],'cryo')
 directImpact(s,e,1);directImpact(s,e,2);directImpact(s,e,1)
 assert.equal(s.pack6.level,0)
 directImpact(s,e,3)
 assert.equal(s.pack6.level,1)
 assert.ok(e.slow>0)
 for(let n=4;n<100;n++)directImpact(s,e,n)
 assert.equal(displayPilot(s),'Лёд 3/3')
 skill(s)
 assert.equal(s.queue.filter(x=>x.mode==='icebreak').length,3)
 assert.equal(s.pack6.level,0)
 step(s,60)
 assert.equal(s.stats.sources.icebreak,102)
})
test('Зимовка · уход из центра за секунду отменяет защиту',()=>{
 const [s,p]=fixed([],'cryo','shelter')
 p.shield=0;p.wait=4
 skill(s);step(s,31,{x:1});step(s,34,{x:-1})
 assert.equal(p.shield,0)
})
test('Биоморф · почки растут вблизи, щит и резонанс предотвращают потерю двух',()=>{
 const [s,p,e]=fixed([],'marrow')
 e.z=-2.84;shot(s)
 assert.equal(s.pack6.level,0)
 e.z=1
 for(let n=0;n<6;n++){shot(s);step(s,23)}
 assert.equal(s.pack6.level,5)
 s.hurt(e,3,'shot');assert.equal(s.pack6.level,5)
 step(s,35);s.hurt(e,28,'shot');assert.equal(s.pack6.level,3)
 step(s,35);p.charge=100;tick(s,{res:true});s.hurt(e,4,'shot')
 assert.equal(s.pack6.level,3)
 skill(s)
 assert.equal(s.stats.sources.skill,130)
 assert.ok(s.pack6.hunt>s.t)
})
test('Водолаз · обычный рывок расходует запас, усиленный сохраняет его',()=>{
 const [s,p]=fixed([],'diver')
 for(let j=0;j<12;j++)pilotStep(s,1)
 assert.equal(s.pack6.level,3)
 dash(s);assert.equal(s.stats.sources.pulse,43)
 assert.equal(s.pack6.level,0)
 const [q,a]=fixed([],'diver')
 a.charge=100;tick(q,{res:true})
 for(let j=0;j<6;j++)pilotStep(q,1)
 dash(q);assert.equal(q.stats.sources.pulse,43)
 assert.equal(q.pack6.level,3)
})
test('Водолаз · продувка защищает только от вражеского огня в секторе',()=>{
 const [s,p]=fixed([],'diver')
 const close=bullet(s,p,0,-1),back=bullet(s,p,0,1.3),own=bullet(s,p,0,-1.7)
 own.friend=true
 skill(s);assert.equal(close.time,0)
 assert.ok(back.time>0&&own.time>0)
})
test('Связист · импульс не пересекает стену, три метки исчезают через 5 с',()=>{
 const [s,p,e]=fixed([],'beacon')
 p.energy=40
 for(let k=1;k<=4;k++){
  const mob={...e,x:k-.7}
  s.enemies.push(mob);directImpact(s,mob,k)
 }
 assert.equal(s.pack6.wires.length,3)
 assert.equal(p.energy,49)
 s.lineOfSight=()=>false
 skill(s)
 assert.ok(!s.stats.sources.skill)
 assert.equal(s.pack6.level,3)
 step(s,310)
 assert.equal(s.pack6.level,0)
})
for(const {id:role} of roles.slice(6))test('Оружие · активный бой со всеми 11 образцами и модулями у '+role,()=>{
 for(const gun of weapons){
  const [s,p,e]=fixed(['drone','convert','edge','notch','latch'],role,'',gun.id,1.5)
  p.charge=100
  // Start the melee attack before Diver pushes the target beyond reach.
  step(s,24,{fire:true,aim:e})
  step(s,210,{fire:true,aim:e,skill:true,res:true})
  assert.ok(s.stats.sources.direct>0,gun.id+' нет урона оружием')
  assert.ok(s.stats.sources.skill>0,gun.id+' нет урона навыком')
  assert.ok(!s.complete&&s.pack6.casts===1&&s.stats.resonances===1)
  assert.ok(s.pack6.wires.length<=3&&s.pack6.level<=s.pack6.cap)
 }
})
