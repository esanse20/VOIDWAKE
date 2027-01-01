import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {tick,encounter} from '../src/sim.js'
import {jobs,watches,pressure} from '../data/watch.js'
import {beasts,bosses,forms} from '../data/beasts.js'
import {opening,approachCounter} from './duels7.js'
import {remaining,localize} from '../src/compartments.js'
import {makeEnemy} from '../src/ai.js'
import {positionWave,placeMember,arrival} from '../src/director7.js'
import {channel,keepSpace,readyToCast} from '../src/formation7.js'
import {dist} from '../src/room.js'
import {clear,endpoint} from '../src/firearms.js'
import {allMarks} from './relocate.js'
const room=(sector=0,kind='battle',seed='РЕАКЦИЯ',difficulty=0,extra={})=>{
 const r=start(seed,'vanguard','rail',difficulty),boss=kind==='boss',depth=boss?7:4
 Object.assign(r,{stage:'battle',sector,depth,node:{kind,id:depth+'-0',depth,task:boss?'boss':'clear',...extra}})
 return encounter(r)
}
for(const [sector,boss] of bosses.entries()){
 test('Контратака без урона · '+boss.name,()=>{
  const s=room(sector,'boss'),e=opening(s),counter=e.action
  assert.ok(e.wind>.78&&s.warns.length&&e.open7)
  const timeline=[]
  for(let j=0;j<125;j++){
   tick(s,approachCounter(s,e,j))
   if(s.stats.outplays){timeline.push(j);break}
  }
  assert.equal(s.received,0)
  assert.ok(timeline.length&&e.weak>1.7)
  assert.deepEqual(s.stats.outplays,{[counter]:1})
  assert.ok(!e.open7&&e.recover>0)
  for(let j=0;j<25;j++)tick(s)
  assert.deepEqual(s.stats.outplays,{[counter]:1})
 })
 test('Опора закрывает обе линии огня · '+boss.name,()=>{
  const s=room(sector,'boss'),e=opening(s)
  const p=s.p,o=s.obstacles[0]
  Object.assign(p,{x:o.x,z:o.z+2.29})
  Object.assign(e,{x:o.x,z:o.z-2.84,wind:0,cd:99,speed:0,open7:null})
  s.warns.length=0
  assert.equal(clear(s,e,p),false);assert.equal(clear(s,p,e),false)
  const q=endpoint(s,e,0,9)
  assert.ok(q.z<=o.z-o.r)
  tick(s,{tapFire:true,aim:e})
  assert.equal(s.hits,0)
  s.warn(e,{kind:'line',x:e.x,z:e.z,r:15,width:1.55,delay:.52,dmg:17,a:0})
  s.bullet(e,0,5.1,14)
  assert.ok(s.warns[0].r<dist(e,p))
  for(let j=0;j<60;j++)tick(s)
  assert.equal(s.received,0)
  assert.ok(!s.bullets.length)
 })
 test('Фазы, углы, отмена старой атаки · '+boss.name,()=>{
  for(const x of [-10.7,10.7])for(const z of [-8.33,8.33]){
   const s=room(sector,'boss'),e=opening(s)
   Object.assign(s.p,{x,z})
   Object.assign(e,{x:x*.55,z:z*.55,phase:1,hp:e.max*.56})
   tick(s)
   assert.equal(e.phase,2);assert.ok(!e.wind&&!e.open7&&e.weak>1)
   assert.ok(!s.warns.some(q=>q.owner===e&&q.phase===1))
   e.hp=e.max*.31;tick(s);assert.equal(e.phase,3)
   let seen=false
   for(let j=0;j<650;j++){
    tick(s)
    if(e.wind>.1){seen=true;break}
    assert.ok(!s.blocked(e,e.r-.0001))
   }
   assert.ok(seen)
  }
 })
}
test('У испытаний собственные открытые залы. 6.0 не меняет комнату при загрузке',()=>{
 for(const [sector,trial] of [[1,'petals'],[2,'echo'],[4,'horizon']]){
  const s=room(sector,'boss','ПРОСВЕТ',0,{trial})
  assert.equal(s.obstacles.length,0);assert.ok(!s.guardHall)
 }
 for(const kind of ['battle','boss']){
  const r=room(2,kind).run;delete r.edition
  const s=encounter(r)
  assert.ok(!s.guardHall&&!s.director&&!allMarks(s).some(q=>q.post))
 }
})
test('Каждое звено использует известных врагов и отдельную роль',()=>{
 assert.deepEqual(new Set(Object.keys(jobs)),new Set(beasts.map(b=>b.id)))
 assert.equal(new Set(watches.flat().map(q=>q.name)).size,20)
 for(const [sector,groups]of watches.entries())for(const w of groups){
  assert.ok(w.roster.every(t=>forms[t].sector<=sector))
  assert.ok(new Set(w.roster.map(t=>jobs[t])).size>=3)
 }
})
test('Расстановка воспроизводима, за стеной всё спит, цель не появляется под ногами',()=>{
 for(let sector=0;sector<5;sector++)for(let n=0;n<16;n++){
  const make=()=>room(sector,'elite','ПОСТ-'+n,n%11)
  const s=make(),list=allMarks(s)
  assert.deepEqual(list,allMarks(make()))
  assert.ok(list.length>=4&&remaining(s))
  for(const q of list){
   assert.ok(!s.blocked(q,q.r))
   assert.ok(q.post&&dist(q,s.p)>=4)
   assert.equal(s.world.complex.at(q).k,'core')
  }
  for(let j=0;j<105;j++)tick(s)
  assert.equal(s.received,0);assert.ok(!s.enemies.length&&!s.warns.length&&!s.localOrder)
  const q=list[0]
  Object.assign(s.p,{x:q.x,z:q.z});localize(s)
  q.time=0
  assert.equal(arrival(s,q),false)
  assert.ok(q.time>=1&&dist(q,s.p)>4)
  assert.equal(s.world.complex.at(q),s.world.complex.current)
 }
})
test('Две свободные группы и независимые паузы на разных палубах',()=>{
 const split=new Set()
 for(let sector=0;sector<5;sector++)for(let i=0;i<15;i++){
  const s=room(sector,'battle','СТВОР-'+i)
  s.wave=2
  const wave=positionWave(s)
  if(!wave.secondary)continue
  split.add(sector)
  assert.notEqual(wave.primary,wave.secondary)
  const pack=wave.group.roster.slice(0,4).map((type,j)=>placeMember(s,wave,type,j,4,false))
  assert.equal(new Set(pack.map(q=>s.world.complex.at(q))).size,2)
  localize(s)
  Object.assign(s.p,wave.primary.tiles.map(t=>({x:t.x,z:t.z})).find(t=>!s.blocked(t,.42)))
  localize(s)
  const delay=pack[3].time
  for(let j=0;j<46;j++)tick(s)
  assert.equal(pack[3].time,delay)
  assert.ok(pack[0].time<delay)
 }
 assert.equal(split.size,5)
})
test('После двух активных узлов распределение атак шире. После отдыха нагрузка возвращается',()=>{
 const s=room(3,'battle'),r=s.run
 const before=pressure(r)
 r.contour.track=[{depth:2,task:'clear',sector:3},{depth:3,task:'clear',sector:3}]
 assert.ok(pressure(r)<before)
 delete r.contour.track[1].task
 assert.equal(pressure(r),before)
 assert.equal(pressure(r,{kind:'shop',depth:6}),0)
})
test('Защита Покровителя обрывается при потере видимости. Расчёт у ворот разделяется',()=>{
 const s=room(2),a=makeEnemy('warden',0,0),b=makeEnemy('morph',0,.86)
 s.enemies=[a,b];b.source7=a;b.protected=2.14
 b.post={pace:1};a.wind=a.windMax=.66
 s.lineOfSight=()=>false
 channel(s,b)
 assert.ok(!b.source7&&!b.protected)
 assert.equal(readyToCast(s,b),false)
 a.wind=0;assert.equal(readyToCast(s,b),true)
 const d=keepSpace(s,b,{x:1,z:0},{x:1,z:1})
 assert.ok(d.z>.15&&Math.hypot(d.x,d.z)<=1.00001)
})

import {route} from '../src/run.js'
test('В каждой линии есть короткая передышка до развилки и подготовка перед стражем',()=>{
 for(let sector=0;sector<5;sector++)for(let level=0;level<11;level++)for(let j=0;j<20;j++){
  const r=start('РАЗВИЛКА-'+j,'cryo','disc',level);r.sector=sector
  const lines=route(r)
  for(const d of [1,2,4,5])for(const n of lines[d]){
   assert.ok(n.next.some(id=>lines[d+1].some(q=>q.id===id&&!q.task&&!q.closed)))
  }
 }
})
