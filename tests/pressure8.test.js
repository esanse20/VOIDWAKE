import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {encounter,tick,inside} from '../src/sim.js'
import {makeEnemy} from '../src/ai.js'
import {force8,leaveLane,sequence8} from '../src/pressure8.js'
import {arrival} from '../src/director7.js'
import {readyToCast} from '../src/formation7.js'
import {bosses,beasts} from '../data/beasts.js'
import {roles} from '../data/gear.js'
import {allMarks,isolated} from './relocate.js'
import {localize} from '../src/compartments.js'
import {rehearse} from './pursuit7.mjs'
const room=(sector,kind,edition=8,seed='ЛАБ-2',props={})=>{
 const r=start(seed,'vanguard','blade',0)
 const depth=kind==='boss'?7:4
 Object.assign(r,{stage:'battle',sector,depth,edition,node:{id:depth+'-0',kind,task:kind==='boss'?'boss':kind==='mini'?'hunt':'clear',depth}},props)
 return encounter(r)
}
for(let sector=0;sector<5;sector++){
 test('8.0 · полная волна, легальные позиции и прежний рейс · '+(sector+1),()=>{
  for(const kind of ['battle','mini','elite'])for(const edition of [7,8]){
   const s=room(sector,kind,edition)
   const n=kind==='mini'?(edition===7?3:5):edition===7?(sector>1?6:5):kind==='elite'?(sector>1?10:8):(sector>1?8:7)
   const group=allMarks(s)
   assert.equal(group.length,n)
   assert.ok(new Set(group.map(q=>q.type)).size>=2)
   assert.ok(group.filter(q=>q.type==='warden').length<=1)
   for(const q of group){
    assert.equal(s.world.complex.at(q).k,'core')
    assert.ok(!s.blocked(q,q.r))
    assert.ok(Math.hypot(s.p.x-q.x,s.p.z-q.z)>=4&&q.time>=1)
    assert.ok(group.every(b=>b===q||Math.hypot(b.x-q.x,b.z-q.z)>b.r+q.r))
   }
  }
 })
 test('8.0 · все стадии стража сохраняют предупреждение, урон и цикл без увеличения запаса здоровья · '+(sector+1),()=>{
  const a=room(sector,'boss',7),b=room(sector,'boss'),d=bosses[sector]
  for(let f=0;f<65;f++){tick(a);tick(b)}
  assert.equal(a.enemies[0].max,b.enemies[0].max)
  for(const s of [a,b]){
   const e=s.enemies[0]
   e.phase=3
   const cycle=sequence8(s,e,d)
   if(s===a)assert.deepEqual(cycle,d.patterns[2])
   else assert.notDeepEqual(cycle,d.patterns[2])
   assert.ok(cycle.length>=5)
   for(const [index,name]of cycle.entries()){
    Object.assign(e,{x:0,z:-1,a:0,hp:e.max*.26,cycle:index,wind:0,cd:0,recover:0,stun:0,leap:null,open7:null})
    Object.assign(s.p,{x:0,z:1.55})
    s.warns=[];s.bullets=[];s.spawns=[]
    tick(s)
    assert.equal(e.action,name)
    assert.ok(e.wind>.78)
    assert.ok(s.warns.every(o=>o.time>.75))
    assert.ok(s.warns.length||e.salvo?.length||['brood','summon'].includes(name))
   }
  }
  assert.ok(force8(b,b.enemies[0])>force8(a,a.enemies[0]))
 })
}
test('8.0 · ни одна волна не отправляет противника в секретный карман или тамбур',()=>{
 for(const seed of ['ПЕРЕХОД-65','ПЕРЕХОД-167','ЛАБ-2','РОЙ-12'])for(let sector=0;sector<5;sector++){
  const s=room(sector,'elite',8,seed)
  for(let wave=1;wave<=s.waves;wave++){
   const list=allMarks(s)
   assert.ok(list.length>=6)
   for(const q of list)assert.ok(['core','port','starboard','spine'].includes(s.world.complex.at(q).k))
   isolated(s);tick(s)
  }
 }
})
test('8.0 · 12 активных одновременно и безопасный вход',()=>{
 const s=room(4,'elite',8,'ЛАБ-2',{infected:true})
 assert.equal(allMarks(s).length,12)
 const h=s.world.complex
 const door=h.rooms.find(c=>c.k==='core').ports.find(d=>d.a.k==='in'||d.b.k==='in')
 Object.assign(s.p,{x:door.x,z:door.z-.6});localize(s)
 assert.equal(s.spawn('hound',0,0),undefined)
 let peak=0
 for(let f=0;f<430;f++){
  tick(s)
  const ready=s.enemies.filter(e=>!e.death&&!e.watch&&e.hp>0)
  peak=Math.max(peak,ready.length)
  assert.ok(ready.length<=12&&ready.filter(e=>e.wind).length<=3)
  if(f<80)assert.equal(s.received,0)
 }
 assert.equal(peak,12)
})
test('8.0 · даже у подкрепления и стража метка переносится при сближении',()=>{
 for(const kind of ['elite','boss']){
  const s=room(4,kind)
  const q=allMarks(s)[0]
  delete q.post
  Object.assign(s.p,{x:q.x,z:q.z});localize(s)
  assert.equal(arrival(s,q),false)
  assert.ok(Math.hypot(s.p.x-q.x,s.p.z-q.z)>4&&q.time>=1)
 }
})
test('8.0 · защита от переполнения, старый тайм-аут не разрешает третий удар',()=>{
 const s=room(0,'battle')
 const live=Array.from({length:3},(_,k)=>makeEnemy('hound',1+k,0))
 s.enemies=live
 const e=live[2]
 e.post={age:4,pace:1,deferred:1};e.age=5
 live[0].wind=live[1].wind=.26;live[0].windMax=live[1].windMax=.74
 assert.equal(readyToCast(s,e),false)
 live[1].wind=0;assert.equal(readyToCast(s,e),true)
})
test('8.0 · ещё одна полоса не накрывает последнюю доступную позицию',()=>{
 const s=room(2,'boss')
 const o={kind:'line',r:15,x:-1,z:-5,a:0,width:2.1,delay:.72}
 s.warns=[{...o,owner:{},time:.68,x:1}]
 const legal=s.blocked
 s.blocked=q=>Math.abs(q.x)>1.67
 assert.equal(leaveLane(s,o,inside),false)
 s.blocked=legal
 assert.equal(leaveLane(s,o,inside),true)
})
test('8.0 · масштаб урона всех классов, элит и стражей. Сохраняется защита от одиночного нокаута',()=>{
 for(const r of roles)for(const level of [0,3,6,10]){
  const run=start('ЗАЩИТА',r.id,r.weapon,level)
  Object.assign(run,{edition:8,stage:'battle',depth:7,node:{kind:'boss',id:'7-0',depth:7,task:'boss'}})
  const s=encounter(run)
  for(const d of [...beasts,...bosses])for(const elite of [false,true]){
   const e=makeEnemy(d.id,0,-1,1,elite)
   s.sector=d.sector
   const k=force8(s,e)
   assert.ok(k>1)
   if(!level)assert.ok(k>=1.2&&k<=1.4)
   Object.assign(s.p,{hp:s.max,shield:0,iframes:0})
   s.hurt(e,1e4,'line')
   assert.ok(s.p.hp>=s.max*.36-1e-6)
  }
 }
})
test('8.0 · выход из узкой ниши за укрытием и обход опоры у стыка',()=>{
 for(const [j,sector] of [[63,0],[66,2],[112,4],[219,0],[222,3]]){
  const cases=rehearse(j,sector)
  assert.ok(cases.length&&cases.every(t=>t.attack&&t.stuck<=90))
 }
})
