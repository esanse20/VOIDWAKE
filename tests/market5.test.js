import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,route,enter,take,buy,service,choices,chooseEvent,advance} from '../src/run.js'
import {supplyMenu,reclaim,provision,recycle} from '../src/provisions.js'
import {by,modules} from '../data/gear.js'
import {packed,stash,decline,allMods,pack} from '../src/salvage.js'
import {order,plan,hasRoom} from '../src/workshop.js'
import {encounter,tick} from '../src/sim.js'
import {fresh,parse} from '../src/save.js'
import {events} from '../data/events.js'
const restore=r=>parse(JSON.stringify({...fresh(),run:r})).run
const grant=()=>{
 const r=start('ЗАКАЗ')
 r.credits=1550;r.parts=25
 return r
}
function full(r=grant()){
 for(let j=0;j<18;j++)assert.ok(stash(r,modules[j].id))
 assert.equal(packed(r),true)
 return r
}
function at(r,d,kind){
 const a=route(r);let target=a[d].find(x=>x.kind===kind)
 const id=target.id
 r.depth=r.cleared=d;r.path=[]
 for(let j=d-1;j>=0;j--){target=a[j].find(x=>x.next.includes(target.id)&&!x.closed);r.path.unshift(target.id)}
 return id
}
test('Запас · заполнение не уничтожает предмет и не подтверждает сделку вместо игрока',()=>{
 for(const mode of ['reward','shop','event','order']){
  const r=full(),id='tuner'
  let accept
  if(mode==='reward'){
   enter(r,at(r,0,'battle'));r.stage='reward';r.last={kills:0,seconds:0};r.prize=5;r.offers=[id]
   accept=alt=>take(r,id,alt)
  }else if(mode==='shop'){
   enter(r,at(r,3,'shop'));r.visited=true;r.goods=[{id,cost:135}];accept=alt=>buy(r,0,alt)
  }else if(mode==='order'){
   enter(r,at(r,3,'shop'));r.visited=true;r.goods=[];r.mods[0]='clock'
   accept=alt=>order(r,'pendulum',alt)
  }else{
   enter(r,at(r,2,'signal'));r.visited=true;r.event='memo1';r.find=id
   accept=alt=>chooseEvent(r,0,alt)
  }
  const old=structuredClone(r),sold=r.cargo[1]
  assert.equal(accept(),false);assert.equal(accept('not-an-id'),false)
  assert.deepEqual(r,old)
  assert.ok(accept(sold))
  assert.ok(r.cargo.includes(id)&&!allMods(r).includes(sold))
  assert.deepEqual(r.mods,old.mods)
  assert.equal(r.accounts.scrapped,1)
  assert.equal(r.cargo.length,6)
  assert.equal(restore(r).accounts.scrapped,1)
 }
})
test('Переплавка и разбор · добровольный обмен на ключ или детали. Пределы и нет повторного возврата',()=>{
 const r=full(),[one,two,three]=r.cargo
 r.contour.keys=3
 assert.ok(!reclaim(r,one));r.contour.keys=2
 const before=structuredClone(r)
 assert.ok(reclaim(r,one));assert.ok(!reclaim(r,one))
 assert.equal(r.contour.keys,3);assert.equal(r.credits,before.credits-112)
 assert.ok(recycle(r,two));assert.ok(!recycle(r,two))
 assert.equal(r.parts,before.parts-1+by(modules,two).rarity+2)
 assert.equal(r.accounts.repurpose,112)
 assert.ok(!recycle(r,r.mods[0]))
 r.stage='battle';assert.equal(recycle(r,three),false)
})
test('Печатный цех · два заказа и скидка подъёмника действуют одновременно с перебоями',()=>{
 const r=grant()
 enter(r,at(r,3,'shop'));r.visited=true;r.goods=[];r.mods=['tuner','moor','notch']
 const normal=plan(r,'pendulum').price
 r.contour.flags.push('print','hoist')
 assert.equal(plan(r,'pendulum').price,normal-45)
 r.contour.grid=-2
 const spend=plan(r,'pendulum').price+plan(r,'port').price
 assert.ok(order(r,'pendulum'));assert.equal(hasRoom(r),true)
 assert.ok(order(r,'port'));assert.equal(hasRoom(r),false)
 assert.ok(!order(r,'snare'))
 assert.equal(restore(r).accounts.workbench,spend)
 assert.equal(r.credits,1550-spend)
})
test('Снабжение · настройка закреплена на оружии, ввод и передача доступны раз за сектор',()=>{
 const r=grant();r.hp=30
 let total=0
 const original=supplyMenu(r).find(q=>q.id==='report').price
 for(const id of ['tune','aid','grid','report']){
  const price=supplyMenu(r).find(q=>q.id===id).price
  if(id==='report')assert.ok(price<original)
  total+=price;assert.ok(provision(r,id))
 }
 assert.equal(r.honing.blade,'rip')
 assert.equal(r.credits,1550-total);assert.equal(r.accounts.spent,total)
 for(const id of ['tune','guard','grid','report','raid'])assert.equal(provision(r,id),false,id)
 assert.deepEqual(restore(r).accounts,r.accounts)
 assert.equal(r.research,6);assert.equal(r.hp,78)
 enter(r,at(r,7,'boss'));advance(r)
 assert.equal(r.sent||r.feed,false);assert.equal(provision(r,'tune'),false)
})
test('Дуэль · защита, прорыв и стандартный вход дают три разных ситуации. Цены видны, повтор невозможен',()=>{
 const robots=[]
 for(const k of ['','guard','raid']){
  const r=grant(),id=at(r,7,'boss')
  if(k){
   assert.ok(provision(r,k))
   assert.ok(!provision(r,k==='guard'?'raid':'guard'))
  }
  enter(r,id)
  const s=encounter(restore(r))
  robots.push(s.spawns.length)
  assert.equal(s.p.charge,k==='raid'?100:0)
  s.hurt({name:'Дуга',x:0,z:0},52,'cone')
  assert.equal(s.p.shield,k==='guard'?18:0)
  assert.equal(s.rig.screens.length,k==='guard'?1:0)
  if(k==='guard'){
   s.p.iframes=0;s.hurt({name:'Дуга',x:0,z:0},27,'cone')
   assert.equal(s.p.shield,0)
  }
 }
 assert.deepEqual(robots,[1,1,3])
})
test('Учитывать сам отказ при тех же кодах · 5000 выборок и доступ к остальным наградам',()=>{
 let full=0,after=0,tech=0,risk=0
 for(let j=0;j<5000;j++){
  const r=start('ОТКАЗ-'+j);r.node={id:'2-1',kind:'battle'};r.depth=2
  const older=choices(r,'reward',4)
  if(older.includes('plate'))full++
  for(let n=0;n<3;n++)decline(r,['plate','tech','gun-arc','pact-haste','tools'],null)
  const next=choices(r,'reward',4)
  if(next.includes('plate'))after++
  const cards=pack(r,next)
  assert.equal(new Set(cards).size,3);tech+=Number(cards.includes('tech'))
  risk+=Number(cards.includes('pact-haste'))
 }
 assert.ok(full>140&&after>0&&after<full*.4,JSON.stringify({full,after}))
 assert.ok(tech>0&&risk>0&&tech<900&&risk<900)
 console.log(JSON.stringify({full,after,tech,risk}))
})
