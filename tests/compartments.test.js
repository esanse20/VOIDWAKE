import {test} from 'node:test'
import assert from 'node:assert/strict'
import {encounter,tick} from '../src/sim.js'
import {start,route} from '../src/run.js'
import {makeEnemy,updateEnemy} from '../src/ai.js'
import {localize,other,tickDoors,doorInfo,nextDoor} from '../src/compartments.js'
import {slots} from '../src/density.js'
import {largeMap} from '../src/navigator.js'
import {dist} from '../src/room.js'
const build=(seed='A',depth=0,sector=0,kind='battle',task='clear')=>{
 const r=start(seed,'sniper','rifle')
 Object.assign(r,{depth,sector,node:{id:depth+'-1',kind,task,depth}})
 return encounter(r)
}
function position(s,x,z){Object.assign(s.p,{x,z,vx:0,vz:0});localize(s)}
test('320 полных карт маршрута • по 35 посещений, граф, бюджеты и комплектность укрытий',()=>{
 let total=0,before=0,after=0,events=0,secret=0,credits=0,parts=0
 const sectors=new Set(),styles=new Set(),doors=new Set()
 for(let n=0;n<320;n++){
  const r=start('ОБЪЁМ-'+n)
  for(let sector=0;sector<5;sector++){
   Object.assign(r,{sector,path:[],depth:0})
   const graph=route(r)
   let prev,amount=0
   for(let depth=0;depth<7;depth++){
    const choices=graph[depth].filter(o=>!o.closed&&(!prev||prev.next.includes(o.id)))
    assert.ok(choices.length,'unreachable '+[n,sector,depth])
    prev=choices[(n+depth)%choices.length]
    Object.assign(r,{depth,node:prev})
    const s=encounter(r),w=s.world,h=w.complex
    assert.ok(h.current&&h.rooms.length>=4)
    const group=new Set([h.current])
    for(const c of group){
     assert.ok(c.tiles.length)
     for(const a of c.tiles){
      assert.equal(a.cell,c);assert.equal(h.at(a),c)
      for(const b of c.tiles)if(a!==b)assert.ok(dist(a,b)>=6)
     }
     for(const d of c.ports){
      const o=other(d,c)
      assert.ok(o.ports.includes(d));group.add(o);doors.add(d.kind)
      const l={x:d.x-d.di*.05,z:d.z-d.dj*.05},u={x:d.x+d.di*.05,z:d.z+d.dj*.05}
      assert.equal(h.at(l),d.a);assert.equal(h.at(u),d.b)
      assert.equal(s.lineOfSight(l,u),false)
      assert.ok(Math.abs(w.floor(l.x,l.z)-w.floor(u.x,u.z))<=.051)
     }
     styles.add(c.style)
    }
    assert.equal(group.size,h.rooms.length)
    for(const a of [s.door,...s.items,...w.sites])assert.ok(group.has(h.at(a)))
    const count=k=>w.sites.filter(q=>q.kind===k).length
    assert.equal(count('relay'),Number(!!w.sites.find(q=>q.kind==='cache')?.locked))
    assert.ok(count('lift')===0||count('lift')===2)
    assert.ok(w.supply.count<=slots[depth])
    for(const c of h.rooms)assert.ok(w.sites.filter(q=>q.kind!=='lift'&&h.at(q)===c).length<=1)
    if(s.secret)secret++
    if(s.peaceful)events++
    amount+=w.supply.count;total++;before+=w.supply.old;after+=w.sites.length
    if(!s.peaceful){credits+=w.supply.credits;parts+=w.supply.parts}
    sectors.add(sector)
   }
   assert.ok(amount<=21)
  }
 }
 assert.equal(sectors.size,5);assert.equal(styles.size,14);assert.equal(doors.size,6)
 console.log('SAMPLE',JSON.stringify({total,before,after,secret,events,credits,parts}))
})
test('Шлюз • цель, движение, створки, выстрел на пороге, возврат, идемпотентность',()=>{
 for(let j=0;j<90;j++){
  const s=build('ШЛЮЗ-'+j),h=s.world.complex,a=h.current,d=a.ports[0],b=other(d,a)
  const k=a===d.a?1:-1,x=k*d.di,z=k*d.dj
  const p=s.p
  position(s,d.x-.75*x,d.z-.75*z)
  const enemy=makeEnemy('hound',p.x-x,p.z-z);enemy.hp=17.5;s.enemies.push(enemy)
  const loot={x:p.x-1.6*x,z:p.z-1.6*z,r:.1}
  s.drops.push(loot)
  d.requires='Питание'
  tickDoors(s,.1);assert.equal(d.state,'requires');assert.match(doorInfo(s),/Питание/)
  s.move(p,x*1.6,z*1.6);assert.equal(h.at(p),a)
  d.requires=null;d.jammed='Авария';tickDoors(s,.1);assert.equal(d.state,'blocked')
  d.jammed=null
  tickDoors(s,.08);assert.equal(d.state,'opening')
  for(let t=0;t<27;t++)tickDoors(s,1/60)
  assert.equal(d.state,'open');assert.equal(nextDoor(s,b.tiles[0])?.a===a||a.ports.length>1||d.b===a,true)
  position(s,d.x-.01*x,d.z-.01*z)
  Object.assign(p,{vx:s.speed*x,vz:s.speed*z})
  tick(s,{x,z,fire:true})
  assert.equal(h.current,b);assert.equal(s.shots,1)
  assert.equal(a.parked.bullets.length,0)
  assert.ok(!s.enemies.includes(enemy));assert.ok(!s.drops.includes(loot))
  const old=JSON.stringify(a.parked)
  for(let t=0;t<85;t++)tickDoors(s,1/60)
  assert.equal(d.state,'open');assert.equal(JSON.stringify(a.parked),old)
  s.move(p,x*3.86,z*3.86)
  for(let t=0;t<75;t++)tickDoors(s,1/60)
  assert.equal(d.state,'closed')
  for(let t=0;t<3;t++){
   position(s,d.x+x,d.z+z);tickDoors(s,.127);assert.equal(d.state,'open')
   s.move(p,-1.72*x,-1.72*z);localize(s)
   assert.equal(h.current,a);assert.equal(enemy.hp,17.5)
   assert.equal(s.drops.filter(o=>o===loot).length,1)
   assert.equal(s.enemies.filter(e=>e===enemy).length,1)
   s.move(p,1.72*x,1.72*z);localize(s)
  }
 }
})
test('Охота в закрытом зале • 120 схем, атаки и запрет погони через переборку',()=>{
 for(let j=0;j<120;j++){
  const s=build('ПУТЬ-'+j,3,j%5),h=s.world.complex,c=h.rooms.find(v=>v.k==='core')
  const tiles=c.tiles.filter(t=>!s.blocked(t,.94))
  const a=tiles[0],b=tiles.at(-1)
  position(s,b.x,b.z)
  const e=makeEnemy('hound',a.x,a.z,1,true)
  for(let n=0;!e.wind&&n<1800;n++){
   s.t+=1/60;updateEnemy(s,e,1/60)
   assert.equal(h.at(e),c);assert.ok(!s.blocked(e,e.r))
  }
  assert.ok(e.wind&&dist(e,s.p)<2,'path '+j)
  const d=c.ports[0],k=d.a===c?1:-1
  Object.assign(e,{x:d.x-d.di*k,z:d.z-d.dj*k})
  d.q=1;s.move(e,d.di*k*5,d.dj*k*5)
  assert.equal(h.at(e),c)
 }
})
test('Сканер раскрывает маршруты, но не отмечает чужие механизмы. Ожидание у входа не выигрывает оборону',()=>{
 const s=build('ТИШИНА',0,0,'battle','survive')
 const h=s.world.complex
 for(const t of s.world.tiles)t.seen=true
 const html=largeMap(s)
 assert.ok(!html.includes('Реле хранилища'))
 for(let n=0;n<2400;n++)tick(s)
 assert.ok(!s.complete&&s.outside>=36)
 assert.equal(h.current.entered,1)
})
