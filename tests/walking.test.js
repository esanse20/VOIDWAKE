import {test} from 'node:test'
import assert from 'node:assert/strict'
import {room,dist} from '../src/room.js'
import {random} from '../src/map.js'
import {walking} from '../src/walking.js'
import {makeEnemy,updateEnemy} from '../src/ai.js'
import {encounter} from '../src/sim.js'
import {start} from '../src/run.js'

const layout=(n,task='clear',kind='battle')=>room({
 seed:'A'+n,sector:n%5,node:{id:'3-2',task,kind,depth:3}
})
const vector=(p,x,z,k)=>({x:p.x+x*k,z:p.z+z*k})
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' / '+b)

test('Одиннадцать боевых планов • стыки, подъём и спуск, закрытые кромки, границы шахт',()=>{
 const ids=new Set()
 let ramps=0,steps=0,gaps=0
 for(let n=0;n<144;n++){
  const {world}=layout(n)
  ids.add(world.id)
  // Remove pillars in this test to isolate floor topology.
  const {lineOfSight,move}=walking({...world},[]) // bare deck, seals tested in compartments.test.js
  for(const a of world.tiles)for(const [x,z] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const b=world.tileAt(a.x+x*6,a.z+z*6)
   const start=vector(a,x,z,2),end=vector(a,x,z,4),p={...start,r:.42}
   const open=world.adjacent(a,b)
   assert.equal(lineOfSight(start,end,.12),open)
   move(p,2*x,2*z)
   if(open){
    if(a.style==='ramp'||b.style==='ramp')ramps++
    approx(dist(start,p),2)
    const seam=vector(a,x,z,3)
    const height=t=>t.y+t.gx*(seam.x-t.x)+t.gz*(seam.z-t.z)
    approx(height(a),height(b))
   }else{
    if(b)steps++;else gaps++
    approx(dist(start,p),1-p.r)
    // A long impulse cannot cross a closed seam, even when a floor lies beyond.
    move(p,12*x,12*z)
    approx(dist(start,p),1-p.r)
   }
  }
 }
 assert.equal(ids.size,11);assert.ok(ramps&&steps&&gaps)
})

test('Упор в перила сохраняет касательное движение, углы закрыты для диагонального рывка',()=>{
 const {world}=layout(9)
 const {move,blocked,lineOfSight}=walking(world,[])
 const top=world.exit
 const p={x:top.x-1,z:top.z-3+.42,r:.42}
 for(let i=0;i<60;i++)move(p,1/30,-.1)
 approx(p.x,top.x+1);approx(p.z,top.z-3+p.r)
 assert.ok(!blocked(p,p.r))
 assert.equal(lineOfSight(p,vector(p,0,-1,5)),false)
 const a=world.tiles.find(t=>t.style==='ramp'&&t.gz)
 const out={x:a.x+2.55,z:a.z-1,r:.42}
 move(out,1.8,1.8)
 assert.equal(world.tileAt(out.x,out.z),a)
 approx(out.x,a.x+3-out.r);approx(out.z,a.z+.8)
})

test('Колонна блокирует видимость и рывок. Старт за краем возвращается на настил',()=>{
 const {world}=layout(0)
 const c=world.exit
 const {move,blocked,lineOfSight}=walking(world,[{x:c.x,z:c.z,r:1}])
 const a=vector(c,-1,0,2),b=vector(c,1,0,2)
 assert.equal(lineOfSight(a,b),false)
 assert.ok(lineOfSight(vector(a,0,1,1.3),vector(b,0,1,1.3),.2))
 assert.equal(lineOfSight(vector(a,0,1,1.3),vector(b,0,1,1.3),.42),false)
 const p={...a,r:.42}
 move(p,4,0);approx(p.x,c.x-1.42)
 for(const q of [{...c,r:.42},{x:120,z:-110,r:.8},{x:-90,z:91,r:.94}]){
  move(q,0,0)
  assert.ok(world.tileAt(q.x,q.z));assert.equal(blocked(q,q.r),false)
 }
})

test('Капсула проходит до шлюза по земле в срок сопровождения на 128 конфигурациях',()=>{
 for(let n=0;n<128;n++){
  const s=layout(n,'escort','rescue'),p={x:0,z:2.4,r:.51}
  for(let k=0;k<43*60&&dist(p,s.door)>.82;k++){
   const q=s.toward(p,s.door)
   s.move(p,q.x*1.35/60,q.z*1.35/60)
   assert.ok(!s.blocked(p,p.r))
  }
  assert.ok(dist(p,s.door)<=.82,'A'+n)
 }
})

test('Преследование • Гончак доходит от дальнего шлюза до героя и замахивается',()=>{
 for(let n=0;n<64;n++){
  const run=start('A'+n);run.classicDecks=true // legacy pursuit; sealed pursuit has a room boundary
  run.node={id:'3-2',task:'clear',kind:'battle',depth:3};run.depth=3;run.sector=n%5
  const s=encounter(run),e=makeEnemy('hound',s.door.x,s.door.z,1,true)
  for(let k=0;k<60*30&&!e.wind;k++){
   s.t+=1/60;updateEnemy(s,e,1/60)
   assert.ok(!s.blocked(e,e.r))
  }
  assert.ok(e.wind&&s.warns.some(w=>w.owner===e&&w.kind==='cone'),'A'+n)
  assert.ok(dist(e,s.p)<2&&s.lineOfSight(e,s.p))
 }
})

for(const r of [.42,.59,.9,1.05])test('Навигация с инерцией • 2560 отрезков • радиус '+r,()=>{
 for(let n=0;n<128;n++){
  const s=layout(n),{world}=s,p={...s.start,r}
  const rand=random('pts'+n)
  let vx=0,vz=0
  for(let k=0;k<20;k++){
   const tile=world.tiles[Math.floor(rand()*world.tiles.length)]
   const end={x:tile.x+rand()*6-3,z:tile.z+rand()*6-3,r}
   // A pillar on an internal seam may project a sampled point to the other
   // side of that seam. Validate the projected point is on the physical deck.
   const initial={...end}
   s.move(end,0,0)
   assert.ok(world.tileAt(end.x,end.z)&&!s.blocked(end,r))
   assert.ok(dist(initial,end)<3)
   if(!s.blocked(initial,r))approx(dist(initial,end),0)
   for(let j=0;j<1200&&dist(p,end)>.26;j++){
    const q=s.toward(p,end)
    vx+=.37*(q.x*.11-vx);vz+=.37*(q.z*.11-vz)
    const height=world.floor(p.x,p.z)
    s.move(p,vx,vz)
    assert.ok(!s.blocked(p,r))
    assert.ok(Math.abs(world.floor(p.x,p.z)-height)<.12)
   }
   assert.ok(dist(p,end)<=.26,'A'+n+' / '+k+' / '+tile.key)
  }
 }
})
