import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fixed,step,dash,skill,bullet,linkCase,shot} from './rigCases.js'
import {styles,newLinks,changes,newGear,variations,tuneFor} from '../data/styles.js'
import {modules,weapons,by} from '../data/gear.js'
import {circuits} from '../data/circuits.js'
import {tick} from '../src/sim.js'
import {start,choices} from '../src/run.js'
import {trigger} from '../src/rhythm.js'
import {chooseBranch} from '../src/systems.js'
import {fresh,parse} from '../src/save.js'
import {dist} from '../src/room.js'
const trials={
 sleet:(s,p,e)=>{skill(s);assert.equal(s.zones.filter(z=>z.kind==='ice').length,2);assert.equal(e.max-e.hp,78)},
 shelter:(s,p)=>{p.shield=1;p.wait=3;skill(s);assert.equal(s.zones[0].z,p.z);step(s,65);assert.equal(p.shield,17)},
 briar:s=>{shot(s);skill(s);assert.equal(s.pack6.hunt,0);step(s,45);assert.equal(s.stats.sources.pulse,14)},
 bud:(s,p,e)=>{e.z=-2.2;shot(s);skill(s);assert.equal(s.stats.sources.skill,94);assert.ok(s.pack6.hunt>1.7)},
 ballast:(s,p)=>{const v=bullet(s,p,0,1.8);skill(s);assert.equal(v.time,0)},
 undertow:(s,p,e)=>{skill(s);assert.ok(Math.abs(dist(e,p)-1.4)<.001)},
 solo:s=>{shot(s);shot(s);assert.equal(s.pack6.level,2);skill(s);assert.equal(s.stats.sources.skill,146)},
 repeater:(s,p,e)=>{s.enemies.push({...e,x:e.x+2.3});shot(s);skill(s);assert.equal(s.stats.sources.chain,44);assert.equal(s.stats.sources.skill,81)},
 runner:(s,p,e)=>{shot(s);assert.ok(e.brand);dash(s);step(s,24);assert.equal(s.stats.sources.echoHit,37);assert.equal(s.rig.paints.length,0)},
 fort:(s,p)=>{skill(s);p.shield=1;p.wait=3;step(s,39,{x:1});step(s,39,{x:-1});assert.equal(p.shield,15);assert.equal(s.rig.fort,null)},
 plot:(s,p,e)=>{skill(s);shot(s);step(s,33,{x:1});assert.equal(s.stats.sources.wire,94)},
 kick:(s,p,e)=>{const a=dist(p,e);shot(s,true);assert.ok(dist(p,e)>a+2&&s.zones[0].kind==='ice')},
 breakwater:(s,p,e)=>{skill(s);e.z=p.z-1.6;assert.equal(p.iframes,1.7);for(let n=0;n<5;n++)bullet(s,p,1.5,.4);step(s,1);assert.equal(s.rig.erased,4);assert.equal(s.bullets.length,1);step(s,15);assert.equal(s.stats.sources.pulse,112)},
 march:(s,p,e)=>{skill(s);e.z=p.z-1.8;assert.equal(p.iframes,1.8);step(s,51,{x:1});step(s,42,{x:-1});assert.equal(s.rig.march,0);assert.ok(s.stats.sources.pulse>=57)},
 counter:(s,p,e)=>{dash(s);s.hurt(e,12,'cone');step(s,18);shot(s,true);step(s,40);assert.equal(s.stats.sources.echoHit,72);assert.equal(s.rig.copy,false)},
 splice:s=>{skill(s);dash(s);assert.equal(s.stats.sources.wire,87);assert.equal(s.rig.start,null)},
 crewman:(s,p)=>{skill(s);step(s,1);assert.ok(s.zones.some(v=>v.kind==='ice')&&p.energy>=78);assert.ok(s.rig.site&&!s.rig.site.orbit)},
 skiff:s=>{skill(s);assert.ok(s.rig.carrier.orbit);dash(s);assert.ok(s.queue.some(q=>q.d===44))},
 catch:(s,p)=>{skill(s);p.shield=1;p.energy=5;bullet(s,s.lens,.11);step(s,1);assert.ok(p.shield>=15&&p.energy>=15);assert.equal(s.stats.absorbed,1);assert.ok(!s.stats.sources.chain)},
 string:s=>{skill(s);step(s,1);assert.equal(s.lens.charges,2);assert.equal(s.stats.sources.wire,34)}
}
for(const {role,id,name} of styles)test('Костюм · '+name,()=>{
 const a=fixed([],role,id,'rail',id==='plot'?6:2.2)
 trials[id](...a)
 assert.ok(a[0].rig.events[id]>0)
 assert.equal(parse(JSON.stringify({...fresh(),run:a[0].run})).run.specialty,id)
})
for(const [id,name]of newLinks)test('Вторая специализация и два пути развития · '+name,()=>{
 const s=linkCase(id,'sniper','plot')
 assert.equal(s.stats.links[id],1)
 assert.equal(chooseBranch(s.run,id,'pulse'),false)
 trigger(s,id);trigger(s,id)
 const base=structuredClone(s.run)
 for(const mode of Object.keys(variations)){
  const r=structuredClone(base)
  assert.ok(chooseBranch(r,id,mode));assert.ok(!chooseBranch(r,id,mode))
  assert.equal(parse(JSON.stringify({...fresh(),run:r})).run.evolutions[id],mode)
  const [a,p]=fixed(r.mods)
  Object.assign(a.run,{uses:r.uses,evolutions:r.evolutions})
  for(let n=0;n<900;n++)trigger(a,id)
  assert.equal(a.rig[mode],id)
  if(mode==='pulse'){
   shot(a,true);shot(a,true)
   assert.equal(a.queue.filter(v=>v.d===46).length,1)
  }else{
   dash(a);assert.equal(a.rig.screens.filter(v=>v.n===2).length,1)
  }
  trigger(a,id);assert.equal(a.rig[mode],null)
 }
})
for(const gun of weapons)test('Настройка · '+gun.name,()=>{
 const {id}=tuneFor(gun.id)
 assert.equal(changes.filter(t=>t.guns.includes(gun.id)).length,1)
 const [s,p,e]=fixed([],'vanguard','',gun.id,2.1,true)
 if(id==='zip'){
  s.kit.used=4;s.kit.loading=gun.reload*.49
  tick(s,{reload:true});assert.equal(s.stats.quick,1)
  shot(s);step(s,23);assert.ok(s.stats.sources.pulse>=19)
 }else if(id==='turn'){
  shot(s);step(s,8);shot(s,true);step(s,58)
  assert.ok(s.stats.sources.pulse>=38)
 }else if(id==='rip'){
  shot(s,true);step(s,28);assert.ok(s.rig.rip)
  step(s,48,{x:1});assert.ok(s.stats.sources.echoHit>=55)
 }else{
  shot(s,true);step(s,25)
  assert.equal(s.rig.screens.length,1)
  assert.equal(s.rig.screens[0].n,2)
 }
 assert.ok(s.rig.events[id])
})
test('Ни один новый модуль не выпадает в старом маршруте, предметы и стили имеют уникальные ключи',()=>{
 for(const a of [styles,modules,circuits])assert.equal(new Set(a.map(x=>x.id)).size,a.length)
 const old=start('ЛАБ-2','titan','blade',0,{legacy:true})
 assert.ok(!choices(old,'reward',120).some(x=>by(modules,x).five))
 assert.equal(start('А','sniper','rail',1,{specialty:'catch'}).specialty,'')
})
test('30 минут модельного боя · нет рекурсивных попаданий, накопления зарядов и неограниченного роста коллекций',()=>{
 const ids=newGear.map(x=>x.id)
 for(const [j,g]of ['plasma','scatter','rail','twins','disc','arc'].entries()){
  const st=styles[j*2],a=ids.slice(j*2).concat(ids).slice(0,12)
  const [s,p,e]=fixed(a,st.role,st.id,g,2.1,true)
  for(const q of s.links){s.run.uses[q.id]=3;s.run.evolutions[q.id]=j%2?'pulse':'guard'}
  for(let i=0;i<18000;i++){
   if(i%154===0)p.charge=100
   if(i%97===0)bullet(s,p,.1,.7)
   if(e.hp<1e5)e.hp=e.max
   if(i%240===0){e.x=p.x=0;p.z=3;e.z=.6;p.hp=s.max}
   tick(s,{fire:true,alt:i%37<18,res:true,skill:true,dash:i%103===0,aim:e,x:i%220<110?1:-1})
   assert.ok(p.shield<=s.shieldMax&&p.energy<=s.energyMax&&p.energy>=0&&p.charge<=100&&p.hp<=s.max)
   assert.ok(s.rig.screens.length<=5&&s.rig.hits.length<3&&s.rig.paints.length<=2&&s.rig.stamps.length<=48)
   assert.ok(s.queue.length<=30&&s.zones.length<=12&&s.drones.length<=6&&s.bullets.length<=150)
  }
  assert.ok(!s.done&&Number.isFinite(s.dealt)&&s.dealt>500&&s.dealt<3e6)
 }
})

test('Пеленгатор действует на мобильный прибор Каравана без усиления постоянного дрона',async()=>{
 const {makeEnemy}=await import('../src/ai.js')
 const {present}=await import('../src/salvage.js')
 function check(tech,deploy){
  const [s,p,e]=fixed([],'engineer','skiff','gravity',3.2)
  assert.match(present(s.run,'tech').desc,/Каравана/)
  s.run.tech=tech
  s.enemies.push(Object.assign(makeEnemy('hound',2,e.z),{hp:3000,max:3000,cd:99,speed:0}))
  if(deploy)skill(s)
  step(s,26)
  if(deploy){
    assert.equal(s.drones.filter(d=>d.carrier).length,1)
    assert.ok(s.drones.every(d=>d.orbit))
  }
  return s.stats.sources.chain||0
 }
 assert.equal(check(true,false),0)
 assert.equal(check(false,true),0)
 assert.equal(check(true,true),27)
})
