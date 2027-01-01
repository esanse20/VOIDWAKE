import test from 'node:test'
import assert from 'node:assert/strict'
import {start,enter,options} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {room,dist} from '../src/room.js'
import {observe,bank,nearSite,prompt} from '../src/discovery.js'
import {bypass} from '../src/depots.js'
import {fresh,parse} from '../src/save.js'
import {largeMap} from '../src/navigator.js'
import {other,localize,tickDoors} from '../src/compartments.js'
import {helpFromShift,traceStatus} from '../src/traces7.js'
import {roles} from '../data/gear.js'
import {makeEnemy} from '../src/ai.js'
import {equipmentCover} from '../src/fittings7.js'
import * as T from '../vendor/three.module.min.js'
const setup=(seed,n=1,sector=0,role='vanguard',task='')=>{
 const r=start(seed,role,roles.find(o=>o.id===role).weapon)
 return Object.assign(r,{stage:'battle',sector,depth:n,cleared:sector*8+n,node:{id:n+'-0',kind:task?'battle':'shop',depth:n,task}})
}
function walk(s,to,r=1.28){
 let j=0
 for(;j<2160&&!s.done&&dist(s.p,to)>r;j++)tick(s,s.toward(s.p,to))
 for(let i=0;i<18;i++)tick(s,{})
 assert.ok(dist(s.p,to)<r+.13,s.run.seed+' '+[to.x,to.z,s.p.x,s.p.z])
 assert.ok(!s.blocked(s.p,s.p.r))
 return j
}
function visit(s,q){
 walk(s,q)
 assert.ok(nearSite(s)===q)
 tick(s,{tapUse:true,use:true})
 for(let i=0;i<45;i++)tick(s,{})
 assert.ok(q.used)
}
test('Пятнадцать схем, по три в семействе без шахты, свободная посадка и независимый повтор',()=>{
 const keys=new Set(),variants=new Map(),sample=setup('ПОСАДКА')
 const get=(r,s)=>s.world.complex.rooms.find(c=>c.k==='core')
 for(let j=0;j<1750;j++){
  const r=setup('РАЗГРУЗКА-'+j,j%6+1,j%5),a=room(r),b=room(r)
  assert.deepEqual(a.obstacles,b.obstacles)
  const c=get(r,a)
  keys.add(a.obstacles.filter(o=>!o.fixture&&!o.wall).map(o=>[Math.abs(o.x),o.z,o.r].join()).join('|'))
  if(!a.world.ring){
   if(!variants.has(c.style))variants.set(c.style,new Set())
   variants.get(c.style).add(c.plan)
  }
  for(const d of a.world.complex.doors)assert.equal(a.blocked(d,.43),false)
  for(const q of [a.start,a.door,...a.world.sites.filter(q=>q.kind==='lift')])assert.ok(!a.blocked(q,.42))
 }
 assert.ok(keys.size>=15,keys.size);assert.equal(variants.size,14)
 for(const [,names]of variants)assert.equal(names.size,3)
 delete sample.edition
 assert.ok(!room(sample).obstacles.some(o=>o.style!=null))
})
test('Каждый корпус укрытия собран в один конечный буфер с физической подошвой',()=>{
 for(let style=0;style<14;style++)for(let variant=0;variant<3;variant++){
  const holder=new T.Group()
  const H=equipmentCover(holder,{style,variant,pattern:1,r:1},0,variant)
  assert.ok(H>=1&&H<4)
  assert.equal(holder.children.length,1)
  const {geometry:g,scale,material}=holder.children[0]
  g.computeBoundingBox()
  const q=g.boundingBox
  assert.ok(q.min.y>=-.06&&q.max.y*scale.y<=H+.04,'height '+[style,variant,q.min.y,q.max.y*scale.y,H])
  assert.ok(Math.max(Math.abs(q.max.x),Math.abs(q.min.x),Math.abs(q.max.z),Math.abs(q.min.z))<1.26)
  assert.ok(g.attributes.position.array.every(Number.isFinite))
  g.dispose();material.dispose()
 }
})
test('Носилки и контур. Запись, физическая находка в другом узле, защита от дубля и проверка снимка',()=>{
 for(const id of ['medic','coil']){
  const r=setup('НАДРЕЗ',2),s=encounter(r),q=s.world.sites.find(o=>id==='medic'?o.name==='Резерв смены':o.kind==='record')
  visit(s,q)
  assert.equal(s.discovery.trace.id,id);assert.ok(!r.contour.trail)
  const saved=JSON.stringify(r)
  s.done='death';bank(s);assert.equal(JSON.stringify(r),saved)
  s.done='terminal';bank(s);assert.equal(r.contour.trail.stage,1)
  assert.ok(largeMap(s).includes(traceStatus(r)))
  const data=r.research,sec=r.secrets
  Object.assign(r,{depth:3,cleared:3,node:{depth:3,kind:'shop',id:'3-0'}})
  const log=[],b=encounter(r,(type,d)=>{if(type==='tapping')log.push(d.id)})
  const {trace:t,tiles}=b.world
  assert.ok(t.point&&t.cell.tiles.every(v=>v.hidden))
  const map=largeMap(b)
  for(const a of tiles.filter(o=>o.hidden))assert.ok(!map.includes('data-pin="'+tiles.indexOf(a)+'"'))
  walk(b,t.point,.62);assert.ok(t.found&&log.length)
  assert.equal(b.discovery.secrets,1);assert.equal(b.discovery.data,2)
  assert.equal(r.contour.trail.stage,1)
  walk(b,b.door);walk(b,t.point,.62)
  assert.equal(b.discovery.secrets,1)
  b.done='terminal';bank(b);bank(b)
  assert.equal(r.contour.trail.stage,2);assert.equal(r.research,data+2);assert.equal(r.secrets,sec+1)
  const v=fresh();v.run=start('ПРОВЕРКА')
  enter(v.run,options(v.run)[0].id);v.run.contour.trail={id,stage:1,at:0}
  assert.deepEqual(parse(JSON.stringify(v)).run.contour.trail,v.run.contour.trail)
  for(const bad of [{at:-1},{id:'false'},{stage:0},{stage:4},{stage:null}]){
   const f=structuredClone(v);Object.assign(f.run.contour.trail,bad)
   assert.throws(()=>parse(JSON.stringify(f)))
  }
 }
})
test('Контур обхода действует только на видимых врагов, носилки расходуются один раз после потери защиты',()=>{
 const r=setup('ВЫДАЧА',2,1,'vanguard','clear')
 for(const id of ['medic','coil']){
  r.contour.trail={id,stage:2,at:8}
  const s=encounter(r),p=s.p
  assert.equal(s.aid7,id)
  const gate=s.world.complex.current.ports[0],there=other(gate,s.world.complex.current).tiles[0]
  const e=makeEnemy('hound',p.x,p.z-1),away=makeEnemy('orb',there.x,there.z)
  s.enemies.push(e,away)
  p.hp-=34
  helpFromShift(s)
  if(id==='medic'){
   assert.equal(s.aid7,id)
   helpFromShift(s,true)
   assert.equal(p.hp,s.max-16)
   helpFromShift(s,true);assert.equal(p.hp,s.max-16)
  }else{
   assert.equal(e.stun,1.75);assert.ok(!away.stun)
  }
  assert.equal(s.aid7,null);s.done='reward';bank(s);assert.equal(r.contour.trail.stage,3)
 }
})
test('Ветвь остаётся необязательной на 120 планах. Стоимость крюка от старта до выхода',()=>{
 const extra=[],plans=new Set()
 for(let n=0;n<120;n++){
  const r=setup('УГЛЫ-'+n,n%6+1,n%5,roles[n%10].id)
  r.contour.trail={id:n%2?'medic':'coil',stage:1,at:r.cleared-1}
  if(n%2)r.node.kind='signal'
  const a=encounter(r),b=encounter(r)
  plans.add(b.world.id)
  const path=walk(a,a.terminal)
  assert.ok(!a.world.trace.found)
  tick(a,{use:true});for(let i=0;i<50;i++)tick(a,{})
  assert.equal(a.done,'terminal')
  let side=walk(b,b.world.trace.point,.68)
  assert.ok(b.world.trace.found)
  side+=walk(b,b.terminal)
  extra.push((side-path)/60)
 }
 extra.sort((a,b)=>a-b)
 console.log('DETOUR',JSON.stringify({n:extra.length,plans:plans.size,p50:extra[59],p95:extra[113],max:extra.at(-1)}))
 assert.ok(extra[113]<21)
})
test('Расчёт смены меняет цену обхода, снабжение и состав первой волны без дополнительного врага',()=>{
 const r=setup('КРИВАЯ',1),before=encounter(r)
 Object.assign(r.contour,{shelter:1,grid:2})
 const after=encounter(r)
 assert.ok(!before.world.sites.some(q=>q.rescued))
 const reserve=after.world.sites.find(q=>q.rescued)
 assert.ok(reserve&&prompt(after,reserve).includes('3 детали'))
 assert.match(bypass(after)[0],/бесплатно/)
 after.p.hp-=55;visit(after,reserve);assert.equal(after.p.hp,after.max-17)
 const work=setup('ПЫЛЬЦА',2,1,'vanguard','clear')
 const a=encounter(work)
 work.contour.spores=2
 const b=encounter(work),info=b.director.record
 assert.ok(info.contaminated&&['morph','leaper'].includes(info.types.at(-1)))
 assert.equal(info.types.length,a.director.record.types.length)
})
test('Шесть типов створок. Первая разблокировка, доворот фиксаторов и возврат при 60 Гц',()=>{
 const seen=new Set()
 for(let i=0;i<25;i++){
  const calls=[]
  const s=encounter(setup('КРОМКА-'+i,6,i%5),(q,d)=>{if(d?.q!==undefined)calls.push([q,d.id])})
  const h=s.world.complex
  for(const d of h.doors){
   if(seen.has(d.kind))continue
   const near=z=>{Object.assign(s.p,{x:d.x-d.di*z,z:d.z-d.dj*z});localize(s)}
   const play=()=>{let n=0;while(d.q<.98&&n<23){tickDoors(s,1/60);n++}return n}
   near(2.6);assert.ok(play()<=15)
   assert.ok(calls.some(([type,id])=>id===d.id&&type==='hatch'))
   if([2,4,5].includes(d.kind))assert.ok(calls.some(([type,id])=>id===d.id&&type==='dogs'))
   s.move(s.p,3*d.di,3*d.dj);localize(s);assert.equal(h.current.id,d.b.id)
   near(-4.22);for(let n=0;n<70;n++)tickDoors(s,1/60)
   assert.equal(d.q,0);near(-2.87);assert.ok(play()<=6)
   seen.add(d.kind)
  }
 }
 assert.equal(seen.size,6)
})
