import {test} from 'node:test'
import assert from 'node:assert/strict'
import {room,dist} from '../src/room.js'
import {start} from '../src/run.js'
import {partition} from '../src/compartments.js'
import {walking} from '../src/walking.js'
const setup=(seed,sector,depth,kind,task,edition=8)=>{
 const r=start(seed,'sniper','rifle')
 return Object.assign(r,{sector,depth,edition,node:{id:depth+'-1',kind,task,depth}})
}
const core=s=>s.world.complex.rooms.find(c=>c.k==='core')
function area(s){
 let n=0
 for(const t of core(s).tiles)for(let i=-30;i<30;i++)for(let j=-30;j<30;j++){
   const q={x:t.x+(i+.5)*.1,z:t.z+(j+.5)*.1}
   if(!s.blocked(q,.42))n++
 }
 return n/100
}
test('Пилот · приёмные балконы и проход в крыло архива',()=>{
 const seeds=['ПЕРВЫЙ','ШЛЮЗ','ПЛАТФОРМА','ПРИЁМ','КАРАНТИН','ЭОС']
 for(const seed of seeds){
  const r=setup(seed,0,0,'battle','clear')
  const s=room(r),old=room({...r,edition:7}),w=s.world
  assert.ok(s.arena8)
  assert.equal(core(s).tiles.length,13)
  assert.equal(core(old).tiles.length,9)
  const before=area(old),after=area(s)
  assert.ok(after>before*1.35&&after<before*1.6)
  assert.deepEqual(s.start,old.start)
  assert.deepEqual(s.door,old.door)
  for(const d of w.complex.doors)assert.ok(!s.blocked(d,.51))
  const cache=w.sites.find(q=>q.kind==='cache')
  w.thread=0;w.deploy()
  const h=partition(w,r)
  assert.ok(h.at(w.echo)&&h.at(w.depot.panels[0]))
  const q=w.tileAt(cache.x,cache.z)
  assert.ok(w.adjacent(q,w.tileAt(q.x,q.z+6)))
  const walk=walking(w,s.obstacles),p={...s.start,r:.42}
  for(const goal of [w.echo,s.door]){
    for(let i=0;i<2000&&dist(p,goal)>1.5;i++){
      const v=walk.toward(p,goal)
      walk.move(p,v.x*.13,v.z*.13)
    }
    assert.ok(dist(p,goal)<1.5)
  }
  console.log({seed,before,after})
 }
})
import {encounter} from '../src/sim.js'
import {localize,other} from '../src/compartments.js'
import {chartLeg,lights} from '../src/navigator.js'
import {missions} from '../data/world.js'

test('Переходы, разметка и укрытия всех боевых задач на пяти палубах',()=>{
 const shapes=new Set(),crossings=new Set(),kinds=new Set()
 let passages=0,steps=0,landings=0,spawns=0,checks=0
 for(const task of Object.keys(missions)){
  const kind=task==='boss'?'boss':task==='hunt'?'mini':['grid','seal','evac','echoes','collect','escape','lasers','destroy'].includes(task)?'station':['escort','defend'].includes(task)?'rescue':'battle'
  for(let sector=0;sector<5;sector++)for(let j=0;j<7;j++){
   const r=setup('КОНТУР-'+task+'-'+j,sector,kind==='boss'?7:j,kind,task)
   const s=encounter(r),old=room({...r,edition:7})
   assert.ok(s.arena8&&!old.arena8)
   checks++
   if(kind==='boss'){
    assert.ok(s.w>old.w&&s.h>old.h&&s.guardHall)
    assert.ok(!s.blocked(s.start,.42)&&!s.blocked(s.door,.42))
    const path=chartLeg(s,s.door).path
    assert.ok(path.length&&dist(path.at(-1),s.door)<.01)
    continue
   }
   const w=s.world,h=w.complex,c=core(s)
   assert.equal(h.rooms.filter(v=>v.k==='core').length,1)
   assert.ok(c.tiles.length-core(old).tiles.length>=3)
   const topology=a=>a.world.tiles.filter(t=>t.cell.k!=='core').map(t=>t.cell.k+'-'+t.style).sort()
   assert.deepEqual(topology(s),topology(old))
   shapes.add(w.expansion.name);crossings.add(w.id);kinds.add(c.style)
   assert.equal(new Set(w.tiles.map(t=>t.key)).size,w.tiles.length)
   const connected=new Set([c])
   for(const room of connected)for(const d of room.ports)connected.add(other(d,room))
   assert.equal(connected.size,h.rooms.length)
   for(const q of [...w.sites,s.door,...s.items])assert.ok(connected.has(h.at(q)))
   for(const q of [...s.spawns,...h.rooms.flatMap(c=>c.parked.spawns||[])]){
    assert.ok(connected.has(h.at(q))&&!s.blocked(q,q.r))
    spawns++
   }
   for(const d of h.doors){
    assert.ok(!s.blocked(d,.42))
    const a={x:d.x-d.di*.05,z:d.z-d.dj*.05},b={x:d.x+d.di*.05,z:d.z+d.dj*.05}
    assert.ok(h.at(a)===d.a&&h.at(b)===d.b&&!s.lineOfSight(a,b,.01))
    assert.ok(Math.abs(w.floor(a.x,a.z)-w.floor(b.x,b.z))<.051)
    passages++
   }
   for(const a of s.obstacles.filter(o=>!o.wall&&!o.fixture)){
    assert.equal(h.at(a),c)
    for(const b of s.obstacles)if(a!==b)assert.ok(dist(a,b)>a.r+b.r-.001)
   }
   const tiles=c.tiles.filter(t=>!s.blocked(t,.42))
   const root=tiles[0]
   Object.assign(s.p,{x:root.x,z:root.z});localize(s)
   const goals=[...tiles,...c.ports.map(d=>{
    const f=d.a===c?-.08:.08
    return {x:d.x+f*d.di,z:d.z+f*d.dj}
   })]
   for(const q of goals){
    if(dist(s.p,q)<1.55)continue
    const leg=chartLeg(s,q)
    assert.ok(leg.path.length,[r.seed,sector,w.id,w.expansion.name,c.plan,q.x,q.z])
    assert.ok(dist(leg.path.at(-1),q)<.01)
    let prev=s.p
    for(const t of leg.path){
      assert.ok(h.at(t)===c&&!s.blocked(t,.42)&&s.lineOfSight(prev,t,.42))
      prev=t;steps++
    }
    for(const mark of lights(s,leg))assert.ok(!s.blocked(mark,.42)&&h.at(mark)===c)
   }
   if(w.expansion.tier){
    assert.equal(c.tiles.filter(t=>t.coreRamp).length,2)
    assert.equal(c.tiles.filter(t=>Math.abs(t.y)===2).length,3)
    landings++
   }
  }
 }
 assert.equal(crossings.size,11);assert.equal(shapes.size,9);assert.equal(kinds.size,14)
 console.log('ARENAS',JSON.stringify({checks,passages,steps,landings,spawns}))
})
test('Мирные остановки, примерка и полигон не получают боевые вставки',()=>{
 for(let sector=0;sector<5;sector++)for(const type of ['shop','repair','signal','anomaly','cache','ruin','vault']){
  const r=setup('ДОМ',sector,3,type)
  const s=room(r),old=room({...r,edition:7})
  assert.ok(!s.arena8)
  assert.deepEqual(s.start,old.start)
  assert.deepEqual(s.door,old.door)
  assert.deepEqual(s.obstacles,old.obstacles)
  assert.deepEqual(s.world?.tiles.map(t=>t.key),old.world?.tiles.map(t=>t.key))
 }
 const r=setup('ТЕСТ',1,2,'battle','clear')
 for(const mode of ['trySuit','practice','roam','legacyRoute','openSeams'])assert.ok(!room({...r,[mode]:true}).arena8)
})
