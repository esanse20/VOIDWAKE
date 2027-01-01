import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {encounter,tick,inside} from '../src/sim.js'
import {makeEnemy,updateEnemy} from '../src/ai.js'
import {darkBeasts,native9} from '../data/darkBeasts9.js'
import {darkIcon} from '../src/darkIcons9.js'
import {bosses} from '../data/beasts.js'
import {sequence8,force8,leaveLane,reserve8} from '../src/pressure8.js'
import {endgame9} from '../src/patrol9.js'
import {allMarks,isolated} from './relocate.js'
import {localize} from '../src/compartments.js'
import {readyToCast} from '../src/formation7.js'
import {alertPost} from '../src/director7.js'
import {makeMob,animateMob,previewMobState} from '../src/monsters.js'
import {rehearse} from './pursuit7.mjs'
function room(sector,kind='battle',edition=9,seed='ПИК-2',props={}){
 const run=start(seed,'titan','hammer',0)
 const depth=kind==='boss'?7:3
 Object.assign(run,{stage:'battle',sector,depth,edition,node:{id:depth+'-0',kind,task:kind==='boss'?'boss':'clear',depth},...props})
 return encounter(run)
}
test('Тёмная материя · у каждого из 20 видов отдельный скелет, силуэт, значок и рисунок удара',()=>{
 assert.equal(darkBeasts.length,20)
 const meshes=new Set(),poses=new Set(),cards=new Set(),casts=new Set()
 for(const d of darkBeasts){
  assert.equal(native9[d.sector].length,4)
  const m=makeMob(d.id)
  animateMob(m,previewMobState(d.id,'attack',d.delay*.9),1/60,.8)
  m.updateMatrixWorld(true)
  const body=m.getObjectByName('покров')
  assert.ok(body.geometry.index.count<3200*3)
  meshes.add(body.geometry)
  poses.add(body.skeleton.bones.flatMap(j=>j.matrix.toArray()).join(','))
  cards.add(darkIcon(d.id))
  const s=room(d.sector),e=makeEnemy(d.id,0,-1.62)
  isolated(s);Object.assign(s.p,{x:0,z:0})
  s.world=null;s.lineOfSight=null;s.blocked=()=>false
  s.enemies=[e];e.age=1;e.cd=0
  updateEnemy(s,e,1/60)
  assert.equal(e.wind,d.delay)
  assert.ok(s.warns.length||e.salvo?.length,d.id)
  assert.equal(s.received,0)
  assert.ok(s.warns.every(o=>o.delay>=.64))
  casts.add(JSON.stringify([s.warns.map(o=>[o.kind,o.r,o.width,o.arc,o.a,o.delay-d.delay]),e.salvo.map(a=>[a.count,a.gap,a.speed])]))
 }
 for(const values of [meshes,poses,cards,casts])assert.equal(values.size,20)
})
test('Каждый сектор выпускает свой новый отряд. На перенесённом рейсе остаётся прежняя волна',()=>{
 for(let sector=0;sector<5;sector++){
  const legacy=room(sector,'elite',8)
  const old=allMarks(legacy)
  assert.ok(old.every(q=>!darkBeasts.some(d=>d.id===q.type)))
  assert.equal(old.length,sector<2?8:10)
  const s=room(sector,'elite'),group=allMarks(s)
  assert.deepEqual(group,allMarks(room(sector,'elite')))
  assert.equal(group.length,old.length+2)
  assert.ok(native9[sector].every(type=>group.some(q=>q.type===type)))
  assert.ok(group.every(q=>q.time>=1.05&&!s.blocked(q,q.r)&&Math.hypot(s.p.x-q.x,s.p.z-q.z)>=4))
  assert.equal(allMarks(room(sector)).length,sector<2?8:10)
 }
})
test('Заражённая элита · 14 реальных существ, не более трёх одновременных замахов',()=>{
 const s=room(4,'elite',9,'ПИК-2',{infected:true})
 assert.equal(allMarks(s).length,14)
 const h=s.world.complex,core=h.rooms.find(q=>q.k==='core')
 const step=h.current.ports.find(o=>o.a===core||o.b===core),sign=step.a===core?1:-1
 Object.assign(s.p,{x:step.x+step.di*sign*2.7,z:step.z+step.dj*sign*2.7})
 localize(s)
 let peak=0
 for(let f=0;f<240;f++){
  tick(s,h.current!==core?{x:-sign*step.di,z:-sign*step.dj}:{x:.22*Math.sin(s.t),z:-.15})
  const live=s.enemies.filter(e=>!e.watch&&e.hp>0&&!e.death)
  peak=Math.max(peak,live.length)
  assert.ok(live.filter(e=>e.wind>0).length<=3)
  if(peak===14)assert.equal(s.spawn('hound',0,0),undefined)
 }
 assert.equal(peak,14)
})
test('Стражи 9.0 · новый приём в последней фазе, неизменная прочность и окно предупреждения',()=>{
 const moves=['clamps','corolla','pincer','slag','syzygy']
 for(const [i,d]of bosses.entries()){
  const a=room(i,'boss',8),s=room(i,'boss')
  for(let f=0;f<65;f++){tick(a);tick(s)}
  const e=s.enemies[0]
  assert.equal(e.max,a.enemies[0].max)
  assert.ok(force8(s,e)>force8(a,a.enemies[0]))
  const cycle=endgame9[e.type],start=cycle.indexOf(moves[i])
  assert.ok(start>=0)
  Object.assign(e,{x:0,z:-1,a:0,phase:3,hp:e.max*.26,cycle:start,wind:0,cd:0,recover:0,stun:0})
  Object.assign(s.p,{x:0,z:1.55})
  assert.deepEqual(sequence8(s,e,d),cycle)
  tick(s)
  assert.equal(e.action,moves[i])
  assert.ok(s.warns.length>=2&&s.warns.every(o=>o.time>.78),e.type)
  assert.ok(s.warns.some(o=>o.time>e.wind+.45),e.type)
  assert.equal(s.received,0)
 }
})
test('Давление 9.0 · единственный сигнал тоже оставляет достижимый выход',()=>{
 const s=room(0,'boss'),o={kind:'circle',x:s.p.x,z:s.p.z,r:3,delay:.72}
 s.blocked=()=>true
 assert.equal(leaveLane(s,o,inside),false)
})
test('Погоня 9.0 · новые обитатели доходят до цели за препятствиями',()=>{
 const seen=new Set()
 for(const sector of [0,1,2,3,4])for(const j of [0,2,4,6,9,13,51,52]){
  for(const item of rehearse(j,sector,9)){
   assert.ok(item.attack&&item.stuck<=90,item.enemy+' / '+item.seed)
   seen.add(item.enemy)
  }
 }
 assert.ok(darkBeasts.every(d=>seen.has(d.id)))
})

test('9.1 · предупреждение Ската фиксируется раньше на дальнем прицеле Стрелка, луч не доворачивает',()=>{
 const cast=(role,range,edition=9)=>{
  const s=room(1,'battle',edition),e=makeEnemy('mirror',0,-range)
  isolated(s)
  s.world=null;s.lineOfSight=null;s.blocked=()=>false;s.role={id:role}
  Object.assign(s.p,{x:0,z:0});s.warns=[];s.enemies=[e]
  Object.assign(e,{age:1,cd:0,a:0})
  updateEnemy(s,e,1/60)
  const angles=s.warns.map(o=>o.a)
  assert.equal(angles.length,2)
  assert.equal(s.warns[0].delay,e.windMax)
  assert.equal(s.warns[1].delay,e.windMax+.33)
  s.p.x=2;updateEnemy(s,e,1/60)
  assert.deepEqual(s.warns.map(o=>o.a),angles)
  return e.windMax
 }
 const normal=cast('titan',7)
 assert.equal(cast('sniper',4),normal)
 assert.equal(cast('sniper',7,8),normal)
 assert.equal(cast('sniper',7),normal+.17)
})
test('9.1 · свободная конечная точка за встречной полосой ещё не гарантирует уклонение',()=>{
 const s={dark9:true,p:{x:0,z:0,r:.42},speed:6.25,blocked:q=>q.x<0||Math.abs(q.z)>.1,enemies:[],warns:[]}
 const cut={kind:'line',x:0,z:-5,r:10,width:3,a:0,delay:1.03}
 assert.equal(leaveLane(s,cut,inside),true)
 s.warns.push({...cut,x:1.65,width:1.2,time:.57,owner:{}})
 assert.equal(leaveLane(s,cut,inside),false)
 s.blocked=q=>Math.abs(q.z)>.1
 assert.equal(leaveLane(s,cut,inside),true)
})
test('9.1 · ледяные кольца и парные полосы не занимают одно окно уклонения',()=>{
 const s=room(1),e=makeEnemy('skater',5,-3)
 s.enemies=[e];s.warns=[{owner:{},kind:'ring',time:.56,slow:.8}]
 assert.equal(readyToCast(s,e),false)
 assert.equal(readyToCast(s,makeEnemy('orb',2,5)),true)
 s.warns[0].time=.25
 assert.equal(readyToCast(s,e),true)
 assert.equal(reserve8(s,{record:{types:['mirror','spider','leaper']}},5),'orb')
 const later=room(3)
 assert.equal(reserve8(later,{record:{types:['cutter','warden','suit','kiln','breaker']}},5),'mortar')
})
test('9.1 · в активной комнате последний дозорный быстрее выходит из укрытия',()=>{
 const s=room(1),e=makeEnemy('bellows',15,0),pair=makeEnemy('orb',11,0)
 Object.assign(e,{post:{role:'support',rank:4},watch:true})
 s.p.x=s.p.z=0;s.lineOfSight=()=>false;s.enemies=[e,pair];s.spawns.length=0
 assert.equal(alertPost(s,e),false)
 s.t+=.7
 assert.equal(alertPost(s,e),false)
 pair.hp=0
 assert.equal(alertPost(s,e),true)
})
