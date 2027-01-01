import {isolated,allMarks} from './relocate.js'
import {linkCase} from './rigCases.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {makeEnemy} from '../src/ai.js'
import {dist} from '../src/room.js'
import {circuits,linked} from '../data/circuits.js'
import {chartCode,reloadCode,rebind} from '../src/controls.js'
import {fresh,parse} from '../src/save.js'
const near=(x,y,d=.00001)=>assert.ok(Math.abs(x-y)<d,`${x} ≠ ${y}`)
const step=(s,k,i={})=>{for(let j=0;j<k;j++)tick(s,i)}
function duel(weapon='rail',mods=[],role='vanguard',d=2){
 const r=start('duel',role,weapon)
 r.mods=mods
 r.node={id:'0-0',kind:'battle',task:'clear',depth:0}
 const calls=[],s=encounter(r,a=>calls.push(a)),p=s.p
 s.calls=calls
 s.spawns.length=s.obstacles.length=0;s.wave=s.waves;s.rand=()=>.96
 p.x=s.world?.ring?6:0;p.z=3;isolated(s)
 const e=makeEnemy('hound',p.x,p.z-d)
 Object.assign(e,{hp:1e6,max:1e6,cd:99,speed:0})
 s.enemies.push(e)
 assert.ok(s.lineOfSight(p,e))
 return [s,p,e]
}
test('Клавиша перезарядки не забирает X у старого профиля и меняется местами с картой',()=>{
 const v=fresh(),a=v.settings
 a.keys.dash='KeyX'
 assert.equal(reloadCode(a),'KeyZ')
 rebind(a,'reload','KeyM')
 assert.equal(reloadCode(a),'KeyM');assert.equal(chartCode(a),'KeyZ')
 rebind(a,'use','KeyM')
 const loaded=parse(JSON.stringify(v)).settings
 assert.equal(loaded.keys.use,'KeyM');assert.equal(reloadCode(loaded),'KeyE')
 assert.equal(loaded.keys.dash,'KeyX')
})
test('Щелчок во время отдачи, рывок на стоп-кадре и истечение очереди',()=>{
 const [s,p]=duel()
 p.attack=.104;p.atkDur=.37
 tick(s,{tapFire:true});step(s,12);assert.equal(s.shots,1)
 tick(s,{tapFire:true});step(s,48);assert.equal(s.shots,1)
 s.stop=.04;tick(s,{x:1,dash:true});step(s,3)
 assert.ok(p.dash>0&&p.x>0)
 const [u,q]=duel()
 q.dashCd=.09;tick(u,{z:1,dash:true});step(u,6)
 assert.ok(q.dash>0&&q.z>3)
})
test('Остановка без дрейфа, одинаковый путь при рендере в 30, 60 и 144 Гц',()=>{
 function path(rate){
  const [s,p]=duel()
  let lag=0,n=0
  for(let f=0;f<rate;f++){
   lag+=60
   while(lag>=rate){tick(s,n<25?{x:1}:{});lag-=rate;n++}
  }
  assert.equal(n,60);near(p.vx,0)
  return p.x
 }
 near(path(30),path(144));near(path(60),path(144))
})
test('Точный сброс сокращает перезарядку и усиливает ровно один залп',()=>{
 const [s,p,e]=duel('rifle')
 s.kit.used=16
 tick(s);step(s,28);tick(s,{reload:true})
 assert.equal(s.kit.loading,0);assert.equal(s.kit.used,0);assert.equal(s.stats.quick,1)
 near(p.charge,6)
 tick(s,{fire:true});step(s,12)
 near(e.max-e.hp,17*1.35)
 tick(s,{fire:true});step(s,12)
 near(e.max-e.hp,17*2.35)
 assert.equal(s.kit.used,2)
})
test('Повторное нажатие вне окна не позволяет перебором получить бонус',()=>{
 const [s]=duel('scatter')
 s.kit.used=4
 step(s,30,{reload:true});assert.ok(s.kit.loading>0)
 step(s,40);assert.equal(s.stats.quick,0);assert.equal(s.kit.used,0)
})
test('Разогретая плазма расходует жар, накладывает ожог и наносит больший урон',()=>{
 function burst(n){
  const [s,p,e]=duel('plasma')
  s.kit.used=n;s.kit.cooling=.36
  tick(s,{alt:true});step(s,14)
  assert.ok(e.burn>0);near(s.kit.used,0);near(p.heat,n/15)
  return s.dealt
 }
 assert.ok(burst(12)>burst(0)*2)
 const [s]=duel('plasma')
 step(s,100,{fire:true});assert.ok(s.kit.loading>0)
 step(s,80);near(s.kit.used,0)
})
test('Капсула разрывается один раз, осколки и турель не бьют через стойку',()=>{
 const [s,p,e]=duel('scatter',['drone'],'vanguard',3.9)
 s.obstacles.push({x:p.x,z:1.04,r:1})
 step(s,35,{alt:true})
 assert.equal(e.hp,e.max);assert.equal(s.calls.filter(v=>v==='boom').length,1)
 assert.equal(s.dealt,0)
})
test('За ширмой нет удара клинком, прострела, ловушки или прыжка через угол',()=>{
 for(const id of ['blade','rail','gravity','plasma','disc','twins']){
  const [s,p,e]=duel(id,['coil','drone','mine'])
  s.obstacles.push({x:p.x,z:2,r:.39})
  tick(s,{skill:true,fire:true})
  step(s,36);near(s.dealt,0)
  s.warn(e,{kind:'line',x:e.x,z:e.z,a:0,width:1,r:8,dmg:30,delay:.35})
  assert.ok(s.warns[0].r<.7);step(s,50)
  near(s.received,0)
 }
})
test('Даже на сложности 10 одно срабатывание опасности не убивает здорового героя',()=>{
 const [s,p,e]=duel('twins',[],'ghost')
 s.level=10;s.sector=4;p.shield=0
 s.hurt(e,600,'line')
 near(p.hp,s.max*.36);assert.equal(s.incoming.kind,'line')
 assert.equal(s.harm[0].name,e.name)
})
test('Заряд от связки, серии и сигнала готовности не повторяется в простое',()=>{
 const [s,p,e]=duel('rail')
 step(s,32);near(p.charge,0)
 tick(s,{fire:true});step(s,43)
 tick(s,{alt:true,skill:true})
 assert.equal(s.stats.combo,1);near(s.stats.charge['Связка'],12)
 step(s,70)
 p.charge=97;e.hp=4
 const q=makeEnemy('hound',e.x,e.z-1.6);q.hp=4;s.enemies.push(q)
 tick(s,{fire:true});step(s,24)
 assert.equal(s.calls.filter(v=>v==='ready').length,1);assert.equal(s.stats.streak,2);near(p.charge,100)
})
const pairs={
 glass:()=>{const [s,p,e]=duel('rifle',['frost','shatter']);step(s,30,{fire:true});assert.ok(e.frozen>s.t);step(s,20);near(s.stats.sources.icebreak,32);return s},
 storm:()=>{const [s]=duel('gravity',['coil']);tick(s,{alt:true});step(s,30);assert.ok(s.stats.sources.chain>0);return s},
 fuse:()=>{const [s]=duel('plasma',['lava']);tick(s,{alt:true});step(s,38,{fire:true});near(s.stats.sources.thermal,38);return s},
 pierce:()=>{const [s,p]=duel('rifle',['claw','fang']);s.rand=()=>0;p.energy=0;step(s,18,{fire:true});assert.ok(p.energy>=13);return s},
 guard:()=>{const [s,p,e]=duel('rail',['mirror','pulse']);s.bullet(e,0,3,7);s.hurt(e,38,'cone');step(s,5);near(s.stats.sources.return,44);assert.equal(s.stats.reflected,1);return s},
 lock:()=>{const [s]=duel('rail',['drone','link']);tick(s,{fire:true});step(s,15);near(s.stats.sources.piercingDevice,13*1.45*1.5);return s},
 back:()=>{const [s,p,e]=duel('rail',['needle','phase']);tick(s,{dash:true,x:1});s.hurt(e,20,'cone');step(s,20);near(s.stats.sources.echoHit,54);near(p.charge,23);return s},
 cloud:()=>{const [s,p,e]=duel('bio',['strain']);const f=makeEnemy('hound',e.x+1.6,e.z);f.cd=98;e.hp=2;s.enemies.push(f);tick(s,{fire:true});step(s,11);assert.ok(f.poison>0);return s},
 trace:()=>{const [s,p,e]=duel('rifle',['twin','scope'],'vanguard',6.3);s.shots=2;tick(s,{fire:true,aim:e});step(s,31);assert.ok(s.dealt>64);return s}
}
for(const {id,name} of circuits)test('Связь · '+name,()=>{
 const s=pairs[id]?pairs[id]():linkCase(id)
 assert.ok(linked(s.run).some(q=>q.id===id))
 assert.equal(s.stats.links[id],1)
})
test('Лимит частоты полей независим от числа дробинок',()=>{
 const [s]=duel('bio',['lava'])
 tick(s,{alt:true});step(s,45)
 assert.ok(s.stats.sources.field>0&&s.stats.sources.field<=36)
 assert.equal(s.zones.length,1)
})
test('Точки появления ожидают на свободном полу и не совмещаются',()=>{
 let checked=0
 for(let k=0;k<500;k++){
  const r=start('Спуск-'+k)
  r.node={kind:'elite',depth:3,id:'3-1',task:'clear'}
  r.difficulty=k%11;r.depth=3;r.sector=k%5
  const s=encounter(r)
  const marks=allMarks(s)
  assert.ok(marks.length>=5)
  for(const [i,q] of marks.entries()){
   assert.ok(!s.blocked(q,q.r))
   assert.ok(dist(q,s.p)>=4)
   for(const a of marks.slice(0,i))assert.ok(dist(q,a)>=q.r+a.r)
   checked++
  }
 }
 assert.ok(checked>=2500)
})
test('Третий контакт Авангарда возвращает 8 щита один раз за взмах, промах не лечит',()=>{
 for(const count of [0,1,2]){
  const [s,p,e]=duel('blade')
  p.wait=5;p.shield=1;p.chain=.9;p.combo=2
  if(!count)e.z=-5
  if(count===2)s.enemies.push({...e,x:e.x+1.1})
  tick(s,{tapFire:true});step(s,15)
  near(p.shield,count?9:1)
 }
})
test('Иглы из одного залпа не могут снять свою метку после старта следующего выстрела',async()=>{
 const {prepareImpact}=await import('../src/reactions.js')
 const [s,p,e]=duel('rifle',['claw','fang'])
 s.shots=1;p.energy=10
 const hit=(crit,id)=>prepareImpact(s,e,crit,false,6,()=>{},id)
 near(hit(true,1),6);s.shots++
 near(hit(false,1),6);near(p.energy,10)
 near(hit(false,2),28);near(p.energy,20)
})
test('Прокол не сокращает оставшееся окно Чёрного зеркала',()=>{
 const [s,p,e]=duel('twins',['mirror'],'ghost')
 s.hurt(e,40,'ring')
 tick(s,{skill:true})
 assert.ok(p.iframes>2)
})

test('Линька элитного изменника снимает незавершённое предупреждение',()=>{
 const [s,p]=duel()
 const e=makeEnemy('morph',p.x,p.z-1.6,1,true)
 Object.assign(e,{age:1,variant:2,cd:0,a:0})
 s.enemies=[e];tick(s,{})
 assert.ok(s.warns.some(q=>q.owner===e&&q.phase===1))
 const shield=p.shield
 e.hp=.4*e.max;tick(s,{})
 assert.equal(e.phase,2);assert.ok(e.molt)
 assert.equal(s.warns.length,0);assert.equal(p.shield,shield)
})
test('Маркер отличает прямое попадание от тика поля',()=>{
 const [s,p,e]=duel()
 tick(s,{aim:e,fire:true})
 assert.ok(s.lastMark);assert.equal(s.lastMark.crit,false)
 const at=s.lastMark.at
 step(s,9)
 assert.equal(s.lastMark.at,at)
})


test('Точный сброс Вектора поражает две цели, третий противник в безопасности',()=>{
 const [s,p,e]=duel('rifle')
 const add=dz=>{const f=makeEnemy('hound',e.x,e.z-dz);Object.assign(f,{hp:500,max:500,cd:99,speed:0});s.enemies.push(f);return f}
 const mid=add(1.7),last=add(3.4)
 s.kit.used=16
 tick(s);step(s,28);tick(s,{reload:true})
 tick(s,{fire:true,aim:e});step(s,17)
 near(mid.max-mid.hp,17*1.35);near(e.max-e.hp,17*1.35);near(last.hp,last.max)
 tick(s,{fire:true,aim:e});step(s,17)
 near(mid.max-mid.hp,17*1.35);near(e.max-e.hp,17*2.35)
 assert.equal(s.hits,2);assert.equal(p.piercingLoad,false)
})
test('Воронка Проводника поглощает не более трёх пуль и отвечает разрядом',()=>{
 const [s,p,e]=duel('arc',[],'conduit',3)
 p.shield=0;p.wait=4
 tick(s,{skill:true,aim:e})
 const z=s.lens
 assert.ok(dist(e,z)<.15);assert.equal(z.charges,3)
 const add=()=>s.bullet(e,0,0,8)
 add();add();tick(s)
 near(p.shield,8);assert.equal(z.charges,2);near(s.stats.sources.chain,24)
 assert.equal(s.bullets.length,1);near(s.stats.charge['Поглощение'],5)
 step(s,14);assert.equal(z.charges,2)
 step(s,9);near(p.shield,16);assert.equal(z.charges,1)
 step(s,22);add();tick(s);near(p.shield,24)
 step(s,24);add();tick(s)
 assert.equal(s.bullets.length,1);assert.equal(s.stats.absorbed,3);near(s.stats.sources.chain,72)
})
test('Воронка пропускает свои выстрелы, истекает и не работает сквозь стену',()=>{
 const [s,p,e]=duel('arc',[],'conduit',3)
 tick(s,{skill:true,aim:e})
 step(s,14,{aim:e,fire:true})
 assert.ok(s.stats.sources.direct>0);assert.equal(s.lens.charges,3)
 s.bullet(e,0,0,4)
 const sight=s.lineOfSight
 s.lineOfSight=(a,b,r)=>a!==s.lens&&sight(a,b,r)
 tick(s);assert.equal(s.lens.charges,3)
 s.lineOfSight=sight;s.bullets.length=0
 step(s,240);s.bullet(e,0,0,4);tick(s)
 assert.equal(s.lens.charges,3);assert.ok(s.lens.well.time<=0)
})
test('Заполненные оружием поля не мешают запустить воронку с Границей льда',()=>{
 const [s,p,e]=duel('gravity',[],'conduit',3)
 for(let i=0;i<12;i++)s.zones.push({kind:'well',x:e.x,z:e.z,r:1,time:3,cd:3})
 s.run.tech=true;tick(s,{skill:true,aim:e})
 assert.equal(s.zones.length,12);assert.ok(s.zones.includes(s.lens.well))
 assert.equal(s.zones.at(-1).kind,'ice')
})
test('Каскад на одиночной цели добавляет урон один раз на залп, резонанс даёт отдельную дугу',()=>{
 const [s,p,e]=duel('arc',[],'conduit',1.45)
 tick(s,{fire:true,aim:e});step(s,24)
 near(e.max-e.hp,42)
 p.res=2
 tick(s,{alt:true,aim:e});step(s,27)
 near(s.stats.sources.chain,32)
 const plain=duel('arc',[],'conduit',1.45)
 tick(plain[0],{alt:true,aim:plain[2]});step(plain[0],27)
 near(plain[0].stats.sources.direct,30*1.26*3+12)
})
