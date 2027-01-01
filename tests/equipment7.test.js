import test from 'node:test'
import assert from 'node:assert/strict'
import {modules,roles,weapons,by} from '../data/gear.js'
import {linked,echoLinks} from '../data/circuits.js'
import {fieldNotes} from '../data/equipment7.js'
import {start,serviceCost,advance,options,enter} from '../src/run.js'
import {pack,present,wanted} from '../src/salvage.js'
import {tick,inside,encounter} from '../src/sim.js'
import {fixed,step,bullet,shot,dash,skill} from './rigCases.js'
import {localize,other,tickDoors} from '../src/compartments.js'
import {comparison,difference,equipmentState} from '../src/value7.js'
import {emergency,provision} from '../src/provisions.js'
import {plan,dispatch,pin,shipping} from '../src/workshop.js'
import {fresh,parse} from '../src/save.js'
import {stabilizer} from '../src/stabilizer7.js'
import {scanPattern} from './floorProbe7.js'
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' / '+b)
function takeRoute(n,d=0){
 const r=start('ЗАМЫКАНИЕ',undefined,undefined,d)
 for(let i=0;i<n;i++){enter(r,options(r)[0].id);advance(r)}
 return r
}
const round=r=>parse(JSON.stringify({...fresh(),run:r})).run

test('При отходе сохраняются каскады, защита, метки и цели. Возврат без лишних срабатываний',()=>{
 const [s,p,e]=fixed(['mirror','pulse','claw','fang','notch','drone','link','moor','rapid','focus'],'beacon','solo')
 s.rand=()=>0
 shot(s);s.rand=()=>.96
 const h=s.world.complex,a=h.current,d=a.ports[0],b=other(d,a)
 const current={x:p.x,z:p.z},time=s.t
 assert.ok(e.sight>time&&e.lock>time&&s.pack6.wires.length===1)
 const {sight,lock,notch}=e
 const deadline=s.pack6.wires[0].until
 s.rig.screens.push({x:p.x,z:p.z,r:2,n:3,until:s.t+2})
 s.rig.rip={x:p.x,z:p.z,until:s.t+1.4}
 const point=b.tiles.find(q=>!s.blocked(q,.42))
 Object.assign(p,{x:point.x,z:point.z});localize(s)
 assert.equal(h.current,b);assert.equal(s.rig.screens.length,0);assert.equal(s.pack6.level,0)
 step(s,240)
 assert.equal(s.rig.events.rip,undefined)
 assert.equal(e.lock,lock)
 const away=s.t-time
 Object.assign(p,current);localize(s)
 assert.equal(h.current,a);assert.equal(s.rig.screens[0].n,3)
 for(const [u,v]of [[e.sight,sight],[e.lock,lock],[e.notch,notch],[s.pack6.wires[0].until,deadline]])near(u,v+away)
 assert.equal(s.pack6.wires[0].e,e)
 assert.equal(s.pack6.level,1)
 shot(s,true);assert.equal(s.stats.links.pierce,1)
})
test('Смена палубы пешком с турелью после зачистки, без копий при повторном входе',()=>{
 const [s,p,e]=fixed(['nest'],'engineer')
 const h=s.world.complex,a=h.current,d=a.ports[0],b=other(d,a)
 const k=d.a===a?1:-1,x=k*d.di,z=k*d.dj
 s.kills=4;e.hp=1;shot(s)
 assert.ok(s.drones.some(v=>v.portable))
 const gun=s.drones.find(v=>v.portable)
 s.spawns.push({x:b.tiles[0].x,z:b.tiles[0].z,time:10,type:'hound'})
 Object.assign(p,{x:d.x-x*.72,z:d.z-z*.72});localize(s)
 for(let t=0;t<27;t++)tickDoors(s,1/60)
 for(let j=0;j<20&&h.current===a;j++)tick(s,{x,z})
 assert.equal(h.current,b);assert.ok(s.drones.includes(gun))
 assert.ok(Math.hypot(gun.x-p.x,gun.z-p.z)<.35)
 for(let j=0;j<22&&h.current===b;j++)tick(s,{x:-x,z:-z})
 assert.equal(h.current,a)
 assert.ok(!s.drones.includes(gun))
 assert.equal(b.parked.drones.filter(q=>q===gun).length,1)
 assert.equal(s.drones.filter(v=>v.orbit).length,1)
})
test('Навык инженера остаётся доступен, пока старые автоматы стоят за переборкой',()=>{
 const [s,p]=fixed([],'engineer')
 const h=s.world.complex,c=h.rooms.find(q=>q!==h.current)
 c.parked.drones=Array.from({length:5},()=>({time:2,portable:true}))
 skill(s)
 assert.equal(c.parked.drones.length,4)
 assert.ok(s.drones.some(v=>v.time>10&&!v.orbit))
 assert.ok(s.drones.some(v=>v.orbit))
})
test('Отражение не начисляется без снарядов. Пробившая щит пуля не удаляется после отражения',()=>{
 const [s,p,e]=fixed(['mirror','pulse'])
 s.hurt(e,37,'cone')
 assert.equal(s.stats.links.guard,undefined)
 Object.assign(p,{iframes:0,shield:1,glassCd:0,wait:2})
 const v=bullet(s,p,0,-.3)
 tick(s,{})
 assert.ok(v.reflected&&v.time>0)
 step(s,16)
 assert.equal(s.stats.reflected,1);assert.equal(s.stats.links.guard,1)
 near(s.stats.sources.return,44)
})
test('Иглы Разветвителя не расходуют заряд ПКМ до контакта основного удара',()=>{
 const [s,p,e]=fixed(['twin','notch','latch'],'vanguard','','hammer',1.8)
 s.shots=2;s.rig.pulse='snare'
 shot(s,true);step(s,5)
 assert.equal(s.rig.pulse,'snare');assert.equal(e.notch,undefined)
 step(s,24)
 assert.equal(s.rig.pulse,null)
 assert.ok(s.stats.sources.echoHit>0||s.queue.some(q=>q.d===46))
})
test('Короткая очередь проверяет стоимость на выстреле, различает залпы и теряет заряд через 3 с',()=>{
 const [s,p,e]=fixed(['rapid','focus'],'vanguard','','scatter',1.9)
 shot(s);step(s,12)
 assert.equal(s.rig.volley7.n,1)
 assert.match(equipmentState(s,'rapid'),/1 \/ 3/)
 for(let i=0;i<2;i++){shot(s);step(s,12)}
 assert.ok(s.rig.surge7>s.t)
 assert.match(equipmentState(s,'focus'),/ПКМ/)
 step(s,190);shot(s,true);step(s,20)
 assert.equal(s.stats.links.volley,undefined)
 const [q,u]=fixed(['rapid','focus'])
 u.energy=50;for(let i=0;i<4;i++)shot(q)
 assert.ok(!q.rig.surge7)
})
test('Ожидание мины и проход мимо неё. Лёд ловит одного стража без оглушения',()=>{
 const [s,p,e]=fixed(['mine','wake'],'vanguard','','rail',5)
 e.boss=true
 const x=p.x,z=p.z
 dash(s);step(s,50)
 assert.ok(s.queue.some(q=>q.armed));assert.equal(s.stats.links.trip,undefined)
 Object.assign(e,{x,z})
 step(s,14)
 assert.ok(e.slow>0&&!e.stun);assert.equal(s.stats.links.trip,1)
 const [q]=fixed(['mine','wake'],'vanguard','','rail',6)
 dash(q);step(q,132)
 assert.equal(q.stats.links.trip,undefined);assert.equal(q.queue.length,0)
})
test('Клинч у пробитого щита во всех десяти костюмах, на дистанции остаётся отталкивание',()=>{
 for(const r of roles){
  const [s,p,e]=fixed(['dry','sweep'],r.id)
  s.hurt(e,(s.shieldMax+2)/(r.id==='titan'?.84:1),'cone');assert.equal(p.shield,0);p.energy=35
  const z=e.z;shot(s)
  assert.ok(e.stun>.55&&Math.abs(z-e.z)<.3)
  assert.equal(p.shield,8);assert.ok(p.energy>=47)
  assert.equal(s.stats.links.clinch,1);p.shield=0;shot(s);assert.equal(s.stats.links.clinch,1)
 }
 const [s,p,e]=fixed(['dry','sweep'],'vanguard','','rail',5)
 p.shield=0;p.wait=3;shot(s)
 assert.equal(s.stats.links.clinch,undefined);assert.equal(p.shield,0)
})
test('Одиночный разряд и эффект после резонанса работают без группы врагов',()=>{
 const [s,p,e]=fixed(['spark','dusk','impact'])
 s.rand=()=>0
 shot(s);near(s.dealt,66*1.7+10);step(s,3)
 shot(s);near(s.dealt,2*66*1.7+10)
 e.boss=true;shot(s,true);assert.ok(e.slow>0&&!e.stun)
 Object.assign(p,{shield:0,wait:3,res:.001})
 s.rig.res=true;tick(s,{})
 assert.equal(p.shield,6)
})
test('Лечение при тяжёлом повреждении помещается в две карты и не вытесняет реликвию',()=>{
 for(const level of [0,8,10])for(const challenge of [false,true])for(const boss of [0,1]){
  const r=start('ВЫДАЧА','sniper','rifle',level,{protocols:challenge?['salvage']:[]})
  r.node={kind:boss?'boss':'battle',id:'0-0',depth:0};r.hp=30
  const prizes=pack(r,['rapid','latch','clock'])
  assert.equal(prizes.length,(level>=8?2:3)-Number(challenge))
  assert.ok(by(modules,prizes[0]))
  assert.equal(prizes.includes('care'),prizes.length>=2)
 }
})
test('Один аварийный ремонт на сектор. Нельзя списать кредиты, если до обычного ремонта ещё далеко',()=>{
 const r=takeRoute(3,10)
 r.hp=15;r.credits=r.parts=0
 assert.equal(emergency(r),24);assert.ok(provision(r,'aid'))
 assert.equal(r.hp,39);assert.equal(r.credits,0)
 assert.equal(emergency(round(r)),0);assert.ok(!provision(r,'aid'))
 while(r.sector===0){enter(r,options(r)[0].id);advance(r)}
 assert.equal(emergency(r),24)
 r.parts=3;assert.equal(emergency(r),0)
})
test('Заказ в пути не дублирует образец и не тратит ресурсы до выбора замены',()=>{
 const r=takeRoute(4)
 r.mods=['rapid',...modules.filter(m=>!['rapid','focus'].includes(m.id)).slice(0,11).map(m=>m.id)]
 r.cargo=modules.filter(m=>!r.mods.includes(m.id)&&m.id!=='focus').slice(0,6).map(m=>m.id)
 r.credits=800;r.parts=9
 const p=shipping(r,plan(r,'volley')),retire=r.cargo[1]
 assert.equal(p.parts,8)
 const raw=JSON.stringify(r)
 assert.ok(!dispatch(r,'volley'));assert.equal(JSON.stringify(r),raw)
 assert.ok(dispatch(r,'volley',retire))
 assert.equal(r.credits,800-p.price);assert.equal(r.parts,3+by(modules,retire).rarity)
 assert.ok(r.cargo.includes('focus'));assert.equal(round(r).dispatch7,true)
 assert.equal(dispatch(r,'snare'),false)
})
test('Профиль даёт субсидию и заряд один раз за сектор, страховка действует в магазине',()=>{
 const r=takeRoute(7);r.training=['grant','pilot','clinic']
 const before=r.credits
 assert.equal(serviceCost(r),serviceCost({...r,training:[]})-6)
 enter(r,options(r)[0].id);advance(r)
 assert.equal(r.credits,before+2);assert.equal(r.charge,2)
 enter(r,options(r)[0].id);advance(r)
 assert.equal(r.credits,before+2);assert.equal(r.charge,2)
})
test('Старое прохождение не получает три новых схемы или изменённые условия чертежей',()=>{
 const r=takeRoute(4);delete r.edition
 for(const [id,,a,b]of echoLinks){
  r.mods=[a];assert.equal(plan(r,id),undefined);assert.ok(!wanted(r).has(b))
  r.mods.push(b);assert.ok(!linked(r).some(c=>c.id===id));assert.equal(pin(r,id),false)
 }
})
test('Полевые пояснения, совместимость и потери при замене снаряжения',()=>{
 assert.equal(Object.keys(fieldNotes).length,modules.length)
 const ids=new Set([...weapons,...roles,...modules].map(v=>v.id))
 for(const m of modules){
  assert.ok(fieldNotes[m.id].supports.every(id=>ids.has(id)),m.id)
  for(const w of weapons){
   const r=start('ПОМОЩЬ','sniper',w.id)
   const {summary,more}=comparison(r,present(r,m.id))
   assert.ok(summary&&more&&!/(NaN|undefined|«»)/.test(summary+more),m.id)
  }
 }
 const r=start('ТЕЛЕМЕТРИЯ','vanguard','gravity')
 r.mods=['coil','strain']
 const m=comparison(r,present(r,'gun-bio'))
 assert.deepEqual(m.gained.map(c=>c.id),['cloud']);assert.deepEqual(m.lost.map(c=>c.id),['storm'])
 assert.match(m.summary,/Погаснет/);assert.match(m.more,/Цветение/)
 assert.equal(difference(r,['strain']).lost[0].id,'storm')
})
test('В тесном переходе нет преследования в пустоте и одновременного двойного импульса с опасностью пола',()=>{
 const r=takeRoute(1,10);enter(r,options(r).find(n=>n.task)?.id||options(r)[0].id)
 r.node={kind:'battle',id:'1-0',task:'clear',depth:1}
 const s=encounter(r),p=s.p
 Object.assign(s,{t:8,spawns:[],hazard:23,arrival:1})
 stabilizer(s,inside);assert.equal(s.warns.length,0)
 s.enemies=[{hp:1}];s.hazard=8.05;stabilizer(s,inside);assert.equal(s.warns.length,0)
 s.hazard=20;stabilizer(s,inside)
 assert.deepEqual(s.warns.map(o=>o.kind),['circle','ring'])
 const row={};scanPattern(s,row)
 assert.equal(row.floor.shut,0)
})
