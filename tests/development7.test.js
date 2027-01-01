import test from 'node:test'
import assert from 'node:assert/strict'
import {start,finish,enter,options,outcome,allowed,chooseEvent,maxHP} from '../src/run.js'
import {embark,learn,refund} from '../src/academy.js'
import {fresh,parse} from '../src/save.js'
import {events} from '../data/events.js'
import {weapons,modules} from '../data/gear.js'
import {replies} from '../data/signals.js'
import {allMods} from '../src/salvage.js'
import {nodes} from '../data/academy.js'
import {payBar,payoff} from '../src/academyUi.js'
function settle(v,patch={}){
 const r=v.run=start('КОШЕЛЁК')
 assert.ok(embark(v,r))
 enter(r,options(r)[0].id)
 Object.assign(r,{stage:'death',source:'Фонарь',hp:0,...patch})
 return finish(v,r)
}
test('Данные начисляются с первой схватки. Сдача до боя не даёт ни валюты, ни достижений',()=>{
 const v=fresh()
 const no=settle(v,{source:'Прервано вручную'})
 assert.equal(no.gain,0)
 const hit=settle(v,{kills:1})
 assert.equal(hit.training.attempt,1)
 assert.equal(hit.gain,1)
 assert.deepEqual(hit.receipt7.opened,['hull'])
 assert.match(payBar(hit),/0 → 1/)
 assert.ok(learn(v,'hull'))
 assert.match(payBar(hit),/0 → 1/)
 assert.ok(refund(v))
 const restored=parse(JSON.stringify(v))
 assert.deepEqual(restored.history[0].receipt7,hit.receipt7)
})
test('Отчёт хранит только новые допуски, медали и связи. Сумма источников совпадает с выплатой',()=>{
 const v=fresh(),r=v.run=start('СЛЕД')
 assert.ok(embark(v,r))
 enter(r,options(r)[0].id)
 r.stats.links.trip=2;r.medals=[3];r.stage='death';r.kills=6;r.research=11;r.xp=6;r.inventory.push('bio')
 const d=finish(v,r)
 assert.equal(d.gain,14)
 assert.deepEqual(d.receipt7.guns,['bio'])
 assert.deepEqual(d.receipt7.links,['trip'])
 assert.deepEqual(d.receipt7.medals,[3])
 assert.match(payoff(d),/Исследования/)
 const older=settle(v,{inventory:['blade','bio'],medals:[3]})
 assert.deepEqual(older.receipt7.guns,[])
 assert.deepEqual(older.receipt7.medals,[])
 const file=JSON.stringify(v)
 assert.equal(parse(file).data,v.data)
 for(const change of [x=>x.before=-1,x=>x.owned=26,x=>x.links.push('unknown'),x=>x.guns.push('???'),x=>x.medals.push(7),x=>x.focus='latch',x=>x.experience++]){
  const copy=JSON.parse(file);change(copy.history[1].receipt7)
  assert.throws(()=>parse(JSON.stringify(copy)))
 }
 for(const rec of v.history)delete rec.receipt7
 assert.equal(payBar(parse(JSON.stringify(v)).history[0]),'')
})
test('Отчёт полностью развитого профиля сохраняет награду без фиктивной цели',()=>{
 const v=fresh()
 v.training.owned=nodes.map(n=>n.id)
 const d=settle(v,{kills:3})
 assert.equal(d.receipt7.focus,'');assert.match(payBar(d),/25 \/ 25/)
 assert.equal(parse(JSON.stringify(v)).history.length,1)
})
function specimen(e,mode){
 const r=start('ОТКЛИК','vanguard','gravity')
 r.node={kind:e.kind,depth:2,id:'2-1'}
 Object.assign(r,{event:e.id,sector:e.sector??2,stage:'event',gunFind:'disc',find:'rapid',depth:2,visited:true})
 if(mode==='broke'){
  Object.assign(r,{hp:1,parts:0,credits:0});r.contour.cells=0
 }else if(mode==='max'){
  Object.assign(r,{inventory:weapons.map(w=>w.id),tech:true,charge:100,credits:200,parts:19})
  Object.assign(r.contour,{spores:0,grid:2,shelter:1,cells:5,keys:3})
 }else{
  Object.assign(r,{hp:52,credits:200,parts:13,mods:['drone','plate']})
  Object.assign(r.stats,{quick:3,perfect:2})
  Object.assign(r.contour,{flags:['filter','lamps','memory'],shelter:1,chain:{tone:1,at:1,from:'test'},keys:1})
  if(mode==='packed'){
   const ids=modules.map(m=>m.id).filter(k=>!['rapid','drone','plate'].includes(k))
   r.mods.push(...ids.splice(0,10));r.cargo=ids.slice(0,6)
  }
 }
 return r
}
for(const e of events)test('Терминал · '+e.name+' · каждый ответ и крайние запасы',()=>{
 const seen=new Set()
 for(const mode of ['broke','ready','max','packed']){
  const base=specimen(e,mode)
  let safe=false
  for(const [i,[name,z]]of replies(base,e).entries()){
   const r=structuredClone(base),o=outcome(r,z)
   const ok=allowed(r,o)
   assert.equal(chooseEvent(r,i,r.cargo[0]),ok,e.id+' '+mode+' '+name)
   if(!ok){assert.deepEqual(r,base);continue}
   safe=true;seen.add(i)
   const flow=o.flow?.delta||{}
   assert.equal(r.credits,base.credits+o.credits+(flow.credits||0))
   assert.equal(r.hp,base.hp+o.hp)
   assert.ok(r.hp>0&&r.hp<=maxHP(r)&&r.credits>=0&&r.parts>=0&&r.charge<=100)
   assert.ok(!o.gun||r.inventory.includes(o.gun))
   assert.ok(!o.mod||allMods(r).includes(o.mod))
   assert.equal(new Set(allMods(r)).size,allMods(r).length)
   if(flow.ship)assert.equal(r.contour.deliveries.at(-1).type,flow.ship)
   assert.equal(r.events.at(-1),e.id)
   assert.equal(r.log.at(-1)[1],name)
  }
  assert.ok(safe,'Нет доступного действия '+mode)
 }
 assert.equal(seen.size,e.reply?3:2)
})

import {supplyMenu,provision} from '../src/provisions.js'
import {advance} from '../src/run.js'
test('Дополнительный пакет только перед последней дуэлью. Перезагрузка не даёт отправить дважды',()=>{
 const r=start('АРХИВ')
 r.credits=2500;r.parts=24
 for(let j=0;j<39;j++){
  assert.ok(!provision(r,'archive'));enter(r,options(r)[0].id);advance(r)
 }
 assert.equal(provision(r,'archive'),false)
 assert.ok(provision(r,'report'))
 const preview=supplyMenu(r).find(a=>a.id==='archive'),a=r.research,price=r.credits,parts=r.parts
 for(let i=1;i<=6;i++){
  const q=structuredClone(r)
  q.credits=i*200+5;q.parts=8
  assert.ok(provision(q,'archive'));assert.equal(q.credits,5)
  assert.equal(q.research,a+i);assert.equal(q.parts,8-i)
 }
 assert.equal(preview.price,1200);assert.ok(provision(r,'archive'))
 assert.equal(r.credits,price-1200);assert.equal(r.parts,parts-6)
 assert.equal(r.research,a+6)
 const loaded=parse(JSON.stringify({...fresh(),run:r})).run
 assert.ok(!provision(loaded,'archive'));assert.equal(loaded.packet7,6)
})
