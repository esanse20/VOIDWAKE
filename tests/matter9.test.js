import test from 'node:test'
import assert from 'node:assert/strict'
import {roles,modules,by} from '../data/gear.js'
import {ranks9,priceFor} from '../data/matter9.js'
import {start,choices} from '../src/run.js'
import {plan} from '../src/workshop.js'
import {present} from '../src/salvage.js'
import {rigImpact} from '../src/systems.js'
import {fixed} from './rigCases.js'

test('Пять редкостей · шкала и цена отделены от оформления других наград',()=>{
 const r=start('Шкала')
 assert.deepEqual(ranks9,['Обычный','Необычный','Редкий','Эпический','Легендарный'])
 assert.equal(modules.filter(m=>m.nine).length,40)
 assert.equal(new Set(modules.map(m=>m.id)).size,106)
 for(const m of modules){
  const q=present(r,m.id)
  assert.equal(q.title,ranks9[m.rarity]+' артефакт')
  assert.equal(q.rarity,m.rarity)
  assert.equal(priceFor(m,r),[85,110,135,180,245][m.rarity])
 }
 for(const id of ['gun-rifle','pact-haste','tech','care','funds','tools','energy']){
  const q=present(r,id)
  assert.ok(Number.isInteger(q.tone))
  assert.equal(q.rarity,undefined)
 }
})
test('Маршруты прежних выпусков · сохранены пул, цены и выбор схем',()=>{
 const r=start('Дальний дозор')
 for(const edition of [7,8]){
  r.edition=edition
  assert.equal(plan(r,'anvil9'),undefined)
  const ids=choices(r,'reward',120)
  assert.ok(ids.length>40)
  for(const id of ids){
   const m=by(modules,id)
   assert.ok(!m.nine)
   assert.equal(priceFor(m,r),[85,135,180][m.legacyRarity])
  }
 }
})
test('Распределение редкостей · 6000 обычных и 6000 улучшенных вариантов',t=>{
 const normal=[0,0,0,0,0],premium=normal.slice()
 for(let i=0;i<2000;i++){
  const a=roles[i%roles.length],r=start('ШКАЛА-'+i,a.id,a.weapon)
  for(const counts of [normal,premium]){
   const ids=choices(r,'reward',3,counts===premium)
   assert.equal(new Set(ids).size,3)
   for(const id of ids)counts[by(modules,id).rarity]++
  }
 }
 t.diagnostic('Обычная выборка '+normal.join(' / ')+' • улучшенная '+premium.join(' / '))
 assert.ok(normal.every((n,i)=>n>0&&(!i||n<normal[i-1])))
 assert.ok(normal[4]<150&&premium[4]>normal[4]&&premium[4]<360)
 assert.ok(premium[2]+premium[3]>normal[2]+normal[3])
})
test('Один залп на много целей засчитывается один раз для серийных ударов',()=>{
 const [s,p,e]=fixed(['gouge'])
 for(let i=0;i<100;i++)rigImpact(s,e,false,false,1)
 assert.equal(s.rig.matter.blows,1)
 assert.equal(s.rig.events.gouge,undefined)
 rigImpact(s,e,false,false,2);rigImpact(s,e,false,false,3)
 assert.equal(s.rig.matter.blows,3)
 assert.equal(s.rig.events.gouge,1)
})

test('9.1 · бонус за строй и одиночную цель не оплачиваются одновременно',()=>{
 const [s,p,e]=fixed(['axis'],'sniper','','rail',6)
 assert.equal(rigImpact(s,e,false,true,1),23)
 assert.equal(rigImpact(s,e,false,true,2),0)
 s.t+=2.1
 const other={...e,z:(e.z+p.z)/2}
 s.enemies.push(other)
 assert.equal(rigImpact(s,e,false,true,3),0)
 assert.equal(other.hp,other.max-46)
})

test('9.1 · одинокие Тиски, Мицелий и Вулкан работают без обязательной пары',()=>{
 for(const id of ['tongs','fungus','plume']){
  const [s,p,e]=fixed([id])
  rigImpact(s,e,false,id==='tongs',1)
  assert.equal(s.rig.events[id],undefined)
  if(id==='tongs')assert.equal(e.slow,1.6)
  if(id==='fungus')e.hp=e.max*.5
  s.t+=1
  rigImpact(s,e,false,id==='tongs',2)
  assert.equal(s.rig.events[id],1)
  if(id==='tongs')assert.equal(e.stun,.9)
  else assert.ok(s.zones.some(q=>q.kind===(id==='plume'?'lava':'spores')&&q.time===(id==='plume'?1:2)))
  rigImpact(s,e,false,id==='tongs',3);assert.equal(s.rig.events[id],1)
 }
})
test('9.1 · скоростные залпы не дублируют взрыв Резца, накопленные попадания не теряются',()=>{
 const [s,p,e]=fixed(['gouge'])
 for(let i=0;i<10;i++)rigImpact(s,e,false,false,i)
 assert.equal(s.rig.events.gouge,1)
 s.t+=.61;rigImpact(s,e,false,false,10)
 assert.equal(s.rig.events.gouge,2)
})
test('9.1 · дальняя награда доступна с запасным оружием, заявка не выпадает из пула',()=>{
 const r=start('Шлюз','vanguard','blade')
 r.mods=modules.filter(m=>!['axis','parallax','guard','plate','saving'].includes(m.id)).map(m=>m.id)
 for(const rare of [false,true])assert.deepEqual(choices(r,'reward',3,rare).sort(),['guard','plate','saving'])
 r.inventory.push('rifle')
 assert.equal(choices(r,'reward',5,true)[0],'axis')
 r.inventory.pop();r.wish='laser9'
 assert.ok(choices(r,'reward',5,true).includes('axis'))
})
test('9.1 · автосбор не отнимает детали, оплата снабжения совпадает с объявленной ценой',async()=>{
 const {options,enter,resolve}=await import('../src/run.js')
 const {supplyMenu,provision}=await import('../src/provisions.js')
 for(const n of [0,7,8,22]){
  const r=start('ВЕГА-1','sniper','rifle')
  r.parts=n
  enter(r,options(r).find(n=>n.kind==='battle').id)
  resolve({done:'reward',run:r,sector:r.sector,kind:r.node.kind,task:r.node.task,p:{hp:r.hp,charge:r.charge},
   kills:0,accuracy:0,t:0,dealt:0,received:0,perfect:0,seen:new Set()})
  assert.equal(r.parts,n+(n<8?1:0))
 }
 const r=start('ВЕГА-1','sniper','rifle')
 r.credits=500;r.parts=17
 const rate=()=>supplyMenu(r).find(q=>q.id==='tune')
 const original=rate()
 r.parts=18
 const deal=rate()
 assert.equal(deal.parts,original.parts+6)
 assert.equal(deal.price,original.price-54)
 assert.ok(provision(r,'tune'))
 assert.equal(r.parts,10);assert.equal(r.credits,500-deal.price)
})
