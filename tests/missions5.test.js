import {allMarks,approach} from './relocate.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {roles} from '../data/gear.js'
import {missions} from '../data/missions.js'
import {start,resolve} from '../src/run.js'
import {dist} from '../src/room.js'
import {encounter,tick} from '../src/sim.js'
import {missionProfile,beginMission,missionTick,missionTarget,missionHud,missionPlan} from '../src/missions.js'
import {largeMap} from '../src/navigator.js'
import {scenario,beginRecord,record,playback,inputCopy,trace} from '../src/labScenario.js'
import {goals,localGoals} from '../src/stationGoals.js'
import {pilot} from './pilot.js'

const names=Object.keys(missions)
function setup(task,{seed='ЛИНИЯ-5',sector=0,shift=false,grid=0,spores=1,role=roles[0],level=0}={}){
 const run=start(seed,role.id,role.weapon,level,{protocols:shift?['shift']:[]})
 Object.assign(run,{sector,depth:2,stage:'battle',node:{kind:'station',task,id:'2-1',depth:2}})
 Object.assign(run.contour,{grid,spores})
 return encounter(run)
}
// Unit fixtures isolate a single interaction. The traversal and replay
// tests below only use ordinary control packets after encounter creation.
function beside(s,o){
 Object.assign(s.p,{x:o.x,z:o.z,dash:0,vx:0,vz:0,interact:0})
 s.pressed=false
}
function tap(s,o){
 beside(s,o)
 tick(s,{tapUse:true})
}
function advance(s,seconds){
 for(let j=0;j<Math.ceil(seconds*60);j++)tick(s)
}
function isolate(s){
 for(const c of s.world.complex?.rooms||[])if(c.parked.spawns)c.parked.spawns.length=0
 s.spawns.length=0
 s.hazard=Infinity
}
function leave(s){
 assert.ok(s.complete&&!s.p.death)
 for(let n=0;n<3600&&!s.done;n++)tick(s,pilot(s))
 assert.ok(['reward','failed'].includes(s.done))
 resolve(s)
 return s.run
}

test('Прогноз и расстановка зависят от seed. Узлы других типов остаются прежними',()=>{
 assert.deepEqual(names,['grid','seal','evac','echoes'])
 const regular=setup('collect')
 assert.equal(missionProfile(regular.run),null)
 assert.equal(missionProfile(regular.run,{kind:'rescue',task:'evac'}),null)
 assert.equal(missionTick(regular,{},1/60),false)
 assert.equal(missionTarget(regular),null)
 for(const task of names){
  const variants=new Set()
  for(let n=0;n<64;n++){
   const options={seed:'ПАЛУБА-'+n,sector:n%5,shift:!!(n%2),grid:n%5-2,spores:n%4}
   const s=setup(task,options),m=s.mission,profile=missionProfile(s.run)
   variants.add(profile.variant)
   const count=s.items.length
   beginMission(s)
   assert.equal(s.items.length,count)
   assert.equal(m.name,profile.name)
   assert.equal(s.limit,profile.limit)
   assert.equal(m.shift,options.shift)
   assert.equal(m.variant,profile.variant)
   assert.equal(m.shift||((task==='grid'||task==='evac')?m.low:m.high),!!m.extra)
   assert.ok(missionHud(s).hint)
   for(const q of s.items){
    assert.ok(!s.blocked(q,.42)&&!s.world.tileAt(q.x,q.z).hidden)
    assert.ok(s.world.sites.every(a=>dist(a,q)>1.9))
   }
   assert.deepEqual(setup(task,options).items,s.items)
  }
  assert.equal(variants.size,6)
 }
})

test('Катушка тратится на одну линию. Заряд падает вне кольца, выход до завершения закрыт',()=>{
 for(const line of ['grid','cells']){
  const s=setup('grid'),m=s.mission
  isolate(s)
  assert.equal(missionTarget(s),m.source)
  tap(s,m.source)
  assert.equal(m.stage,'carry')
  assert.equal(new Set(m.units.map(q=>q.deck)).size,2)
  const socket=m.units.find(q=>q.line===line)
  beside(s,socket)
  assert.ok(missionHud(s,'Ж').hint.includes('[Ж]'))
  tap(s,socket);isolate(s)
  assert.equal(m.stage,'hold')
  assert.equal(m.line,line)
  advance(s,1.3)
  const gain=m.progress
  beside(s,m.source)
  advance(s,1)
  assert.ok(m.progress>0&&m.progress<gain)
  assert.match(missionHud(s).title,/Вернитесь/)
  assert.ok(!s.complete)
  beside(s,socket);advance(s,m.hold+.2)
  assert.ok(s.complete&&!s.failed&&!s.kills)
  const r=leave(s)
  assert.equal(r.contour.grid,line==='grid'?1:0)
  assert.equal(r.contour.cells,line==='grid'?1:2)
  assert.equal(r.contour.jobs.grid.won,1)
 }
})

test('Карта следует за этапом задачи. Она не выдаёт код раньше приёмника и не открывает тайники',()=>{
 assert.equal(missionPlan(setup('collect')),'')
 for(const task of names){
  const s=setup(task,{shift:true}),m=s.mission
  const check=()=>{
   const hidden=s.world.tiles.filter(t=>t.hidden)
   assert.ok(hidden.length>0&&hidden.every(t=>!t.seen))
   const q=missionPlan(s)
   assert.ok(q&&q.length<=34)
   assert.ok(largeMap(s).includes(q))
   assert.ok(hidden.every(t=>!t.seen))
  }
  check()
  if(m.source){
   if(task==='echoes')assert.ok(!/\d/.test(missionPlan(s)))
   tap(s,m.source)
   check()
   if(task==='echoes'){
    assert.ok(missionPlan(s).includes(m.code.join(' → ')))
    assert.ok(m.units.every(o=>!o.heard&&!/\d/.test(o.name)))
   }else{
    assert.match(missionPlan(s),/наверху/)
    assert.match(missionPlan(s),/внизу/)
    tap(s,m.units[0])
    assert.match(missionPlan(s),/Кольцо/)
   }
  }else if(task==='seal'){
   tap(s,m.units[0])
   assert.match(missionPlan(s),/1 \/ 3/)
  }else{
   tap(s,m.units[1])
   assert.match(missionPlan(s),/к шлюзу/)
  }
  check()
 }
})

test('Обратная смена запоминает выбранную линию. Дефицит добавляет одну секунду',()=>{
 const s=setup('grid',{shift:true,grid:-1}),m=s.mission
 assert.equal(m.hold,setup('grid',{shift:true}).mission.hold+1)
 const [q,other]=m.units
 for(let j=0;j<2;j++){
  tap(s,m.source)
  if(j===1){
   assert.ok(!q.used&&other.used)
   tap(s,other)
   assert.equal(m.stage,'carry')
  }
  tap(s,q);isolate(s);advance(s,m.hold+.2)
  assert.equal(s.steps,j+1)
  assert.equal(!!s.complete,j===1)
 }
})

test('Максимальный резерв обозначен до выбора и не мешает подключению или выходу',()=>{
 const s=setup('grid',{grid:2}),m=s.mission
 s.run.contour.cells=5
 tap(s,m.source)
 for(const q of m.units){
  beside(s,q)
  assert.match(missionHud(s).hint,/максимум/)
 }
 tap(s,m.units[1]);isolate(s);advance(s,m.hold+.2)
 const r=leave(s)
 assert.equal(r.contour.grid,2)
 assert.equal(r.contour.cells,5)
})

test('Клапан гасится явным нажатием. За удержание клавиши и недостаток щита плата не списывается',()=>{
 const s=setup('seal'),m=s.mission,[q,next]=m.units
 isolate(s)
 beside(s,q);tick(s,{use:true})
 assert.ok(q.hot&&s.warns.some(w=>w.owner===q))
 assert.equal(s.steps,0)
 const shield=s.p.shield
 tick(s,{tapUse:true})
 assert.equal(shield-s.p.shield,12)
 assert.equal(m.paid,12)
 assert.ok(!s.warns.some(w=>w.owner===q))
 s.p.shield=11
 tap(s,next)
 assert.equal(s.steps,1)
 assert.equal(s.p.shield,11)
 assert.ok(next.hot)
 assert.ok(!missionHud(s).hint.includes('−12'))
})

test('Утечки можно полностью перекрыть без оплаты в холодную фазу. Споры продлевают выброс',()=>{
 const s=setup('seal',{shift:true,spores:3}),m=s.mission
 assert.equal(m.vent,setup('seal').mission.vent+1)
 assert.equal(m.units.length,3)
 for(const q of m.units){
  isolate(s)
  beside(s,q);tick(s)
  assert.ok(q.hot)
  beside(s,s.start);advance(s,m.vent+.1)
  assert.equal(q.hot,false)
  beside(s,q)
  assert.match(missionHud(s).hint,/До нагрева/)
  tap(s,q)
 }
 assert.equal(m.paid,undefined)
 assert.equal(leave(s).contour.spores,2)
})

test('После снятого предупреждения клапан не тратит щит. Издали подсказка отличает край от центра',()=>{
 const s=setup('seal'),m=s.mission,q=m.units[0]
 beside(s,q)
 tick(s)
 assert.ok(q.hot&&s.warns.some(w=>w.owner===q))
 s.p.x=q.x+3.1
 assert.match(missionHud(s).hint,/Ждите за кругом/)
 s.p.x=q.x+2.2
 assert.match(missionHud(s).hint,/Выйдите из круга/)
 s.warns=s.warns.filter(w=>w.owner!==q)
 const before=s.p.shield
 tap(s,q)
 assert.ok(q.used&&!m.paid)
 assert.equal(s.p.shield,before)
})

test('Первый пассажир даёт либо щит, либо резонанс. Пилот у шлюза сам по себе не засчитывается',()=>{
 for(const aid of ['cover','pulse']){
  const s=setup('evac'),m=s.mission
  s.p.shield=0;s.p.wait=4
  const q=m.units.find(a=>a.aid===aid)
  const next=m.units.find(a=>a!==q)
  tap(s,q)
  assert.equal(m.first,aid)
  assert.equal(s.p.shield,aid==='cover'?Math.min(24,s.shieldMax):0)
  assert.equal(s.stats.charge['Капсула']||0,aid==='pulse'?24:0)
  tap(s,next);isolate(s)
  assert.equal(m.flying,2)
  assert.equal(missionTarget(s),m.dock)
  beside(s,s.door)
  const before=m.units.map(o=>({...o.pod}))
  tick(s)
  for(const [j,o] of m.units.entries())assert.ok(dist(o.pod,before[j])<=m.speed/60+1e-5)
  assert.equal(s.steps,0)
  assert.match(missionHud(s).hint,/Дождитесь обеих/)
  advance(s,38)
  assert.ok(m.units.every(o=>o.pod.docked))
  assert.equal(s.steps,2)
  const r=leave(s)
  assert.equal(r.rescued,1)
  assert.equal(r.contour.cells,2)
  assert.equal(r.contour.shelter,1)
 }
})

test('Обратная смена требует двух самостоятельных рейсов даже при обходе по боковой палубе',()=>{
 const s=setup('evac',{grid:-1,shift:true}),m=s.mission,[a,b]=m.units
 assert.ok(m.speed<setup('evac').mission.speed)
 tap(s,a)
 tap(s,b);isolate(s)
 assert.equal(m.flying,1)
 assert.ok(!b.pod)
 assert.equal(missionTarget(s),m.dock)
 beside(s,m.dock);advance(s,36)
 assert.equal(s.steps,1)
 assert.equal(missionTarget(s),b)
 assert.match(missionHud(s).hint,/за второй/)
 tap(s,b);isolate(s)
 beside(s,m.dock);advance(s,36)
 assert.ok(s.complete&&!s.failed)
})

test('Обычная смена допускает два рейса и не обещает бонус за вторую капсулу',()=>{
 const s=setup('evac'),m=s.mission,[a,b]=m.units
 tap(s,a);isolate(s)
 assert.equal(missionTarget(s),b)
 beside(s,m.dock);advance(s,34)
 assert.equal(s.steps,1)
 assert.match(missionHud(s).hint,/за второй/)
 beside(s,b)
 assert.doesNotMatch(missionHud(s).hint,/24|полон/)
 tap(s,b);isolate(s)
 beside(s,m.dock);advance(s,34)
 assert.equal(m.first,a.aid)
 assert.ok(s.complete&&!s.failed)
})

test('Порядок двух ответов задаёт приёмник. Рано введённый второй ответ можно повторить',()=>{
 const s=setup('echoes',{shift:true}),m=s.mission
 assert.equal(m.code.length,2)
 assert.equal(new Set(m.units.map(q=>q.signal)).size,3)
 const answers=m.code.map(signal=>m.units.find(q=>q.signal===signal))
 tap(s,answers[0])
 assert.ok(!m.source.used&&s.steps===0)
 tap(s,m.source)
 const [a,b]=answers
 assert.ok(!a.heard&&!b.heard)
 tap(s,b)
 assert.ok(b.heard&&!b.used)
 assert.notEqual(missionTarget(s),b)
 assert.equal(missionHud(s).title,'Здесь '+b.signal+'   /   Нужен '+a.signal)
 assert.equal(m.errors,1)
 assert.equal(s.steps,0)
 assert.ok(s.warns.some(w=>w.kind==='ring'))
 tap(s,a)
 assert.equal(missionTarget(s),b)
 beside(s,b)
 assert.match(missionHud(s,'Ц').hint,/\[Ц\]/)
 tap(s,b)
 const r=leave(s)
 assert.equal(s.steps,2)
 assert.equal(r.research,1)
 assert.equal(r.contour.keys,1)
})

test('Удержание E не тратит вторую попытку. Две явные ошибки открывают выход без ключа',()=>{
 const s=setup('echoes',{spores:2}),m=s.mission
 tap(s,m.source);isolate(s)
 const bad=m.units.find(q=>q.signal!==m.code[0])
 tap(s,bad)
 assert.equal(m.errors,1)
 assert.equal(allMarks(s).filter(q=>q.type==='hound').length,2)
 for(let j=0;j<39;j++)tick(s,{use:true})
 assert.equal(m.errors,1)
 tick(s)
 tick(s,{tapUse:true})
 assert.ok(s.complete&&s.failed)
 assert.equal(m.errors,2)
 const r=leave(s)
 assert.equal(r.stage,'failed')
 assert.equal(r.contour.keys,0)
 assert.equal(r.contour.jobs.echoes.lost,1)
})

for(const task of names)test('Истечение срока для «'+missions[task].name+'» открывает шлюз, снимает угрозы и меняет маршрут без смерти',()=>{
 for(const shift of [false,true]){
  const s=setup(task,{shift}),r=s.run
  const credits=r.credits
  s.t=s.limit-1/120
  tick(s)
  assert.ok(s.complete&&s.failed&&s.mission.reason)
  assert.ok(!s.warns.length&&!s.spawns.length&&!s.bullets.length)
  assert.ok(s.items.every(o=>o.used))
  assert.equal(missionHud(s),null)
  assert.equal(missionTarget(s),null)
  assert.equal(r.contour.fails,0)
  assert.equal(r.stage,'battle')
  leave(s)
  assert.equal(r.stage,'failed')
  assert.equal(r.credits,credits)
  assert.equal(r.contour.fails,1)
  assert.equal(r.contour.jobs[task].lost,1)
  assert.equal(r.contour.grid,task==='grid'?-1:0)
  assert.equal(r.contour.spores,task==='seal'?2:1)
  assert.equal(r.contour.shelter,task==='evac'?-1:0)
  assert.equal(r.contour.keys,0)
  assert.ok(r.hp>0)
 }
})

test('Смерть завершает экспедицию и не засчитывается как сдача задания',()=>{
 const s=setup('evac')
 s.p.hp=0;s.p.death=.1
 advance(s,4)
 assert.equal(s.done,'death')
 resolve(s)
 assert.equal(s.run.stage,'death')
 assert.deepEqual(s.run.contour.jobs,{})
 assert.equal(s.run.contour.fails,0)
})

test('Четыре комплекта оборудования показывают реальные состояния и не двигают симуляцию',()=>{
 for(const task of names)for(let sector=0;sector<5;sector++){
  const s=setup(task,{sector,shift:true}),m=s.mission
  const stat=new T.Group(),animated=[]
  goals({s,i:sector,stat,animated})
  assert.equal(localGoals(s).length,s.items.length-Number(task==='evac'))
  assert.ok(stat.children.length>=4&&stat.children.length<=6)
  function draw(){
   const snap=()=>JSON.stringify([s.p,s.items,s.steps,m])
   const before=snap()
   for(const low of [false,true]){
    for(const fn of animated)fn(s.t,s.p,.05,low,low?0:2,low?1:0)
    stat.updateMatrixWorld(true)
    for(const mesh of stat.children){
     assert.ok(mesh.matrix.elements.every(Number.isFinite))
     assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
     if(mesh.isInstancedMesh)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    }
   }
   assert.equal(snap(),before)
  }
  draw()
  const by=name=>stat.getObjectByName(name)
  // Every initially visible piece must fit the matching instrument's
  // footprint below the hovering goal diamond, on the fixture's deck.
  const point=new T.Vector3(),pose=new T.Matrix4()
  for(const mesh of stat.children.filter(g=>g.visible)){
   const vertices=mesh.geometry.attributes.position
   for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
    pose.identity()
    if(mesh.isInstancedMesh)mesh.getMatrixAt(j,pose)
    pose.premultiply(mesh.matrixWorld)
    point.setFromMatrixPosition(pose)
    const fixture=s.items.find(o=>dist(o,point)<=o.r)
    assert.ok(fixture,task+' '+mesh.name)
    const floor=s.world.floor(fixture.x,fixture.z)
    for(let n=0;n<vertices.count;n++){
     point.fromBufferAttribute(vertices,n).applyMatrix4(pose)
     assert.ok(dist(point,fixture)<fixture.r+.001,mesh.name+' '+dist(point,fixture))
     assert.ok(point.y>=floor-.001&&point.y<floor+1.85,mesh.name+' '+(point.y-floor))
    }
   }
  }
  const q=m.units[0]
  if(task==='grid'){
   assert.ok(!by('Контур линии').visible)
   tap(s,m.source);tap(s,q);isolate(s);advance(s,1);draw()
   assert.ok(by('Контур линии').visible&&by('Заряд линии').visible)
   assert.ok(!by('Дроссель').visible)
   assert.ok(by('Заряд линии').count>=3)
  }else if(task==='seal'){
   beside(s,q);tick(s);draw()
   assert.ok(q.hot&&by('Выброс').visible)
   tick(s,{tapUse:true});draw()
   assert.ok(!by('Выброс').visible)
  }else if(task==='evac'){
   tap(s,q);isolate(s)
   beside(s,m.dock);advance(s,.6);draw()
   const pod=by(q.name)
   assert.ok(pod.visible&&by('Створ шлюза').visible)
   assert.ok(Math.abs(pod.matrix.elements[12]-q.pod.x)<.001)
   assert.ok(Math.abs(pod.matrix.elements[14]-q.pod.z)<.001)
  }else{
   assert.ok(!by('Полоса сигнала').visible)
   tap(s,m.source);beside(s,q);tick(s);draw()
   assert.equal(by('Полоса сигнала').count,q.signal)
   assert.ok(!by('Приёмник').visible)
  }
 }
})

test('Шесть классов проходят каждую задачу с обоими условиями одними командами управления',()=>{
 for(const [j,role] of roles.entries())for(const task of names)for(const shift of [false,true]){
  const s=setup(task,{seed:'ПРОХОД-'+j,role,shift,grid:j%5-2,spores:j%4,sector:j%5})
  const m=s.mission
  for(let n=0;n<60*155&&!s.done;n++){
   if(!s.complete&&!s.p.death)assert.ok(missionTarget(s))
   tick(s,pilot(s))
  }
  assert.equal(s.done,'reward',role.id+' '+task+' '+shift+' '+s.source)
  assert.equal(m.result,'success')
  assert.equal(s.steps,m.total)
  assert.ok(s.wave<=5)
 }
})

test('Одинаковые команды с тем же seed воспроизводят цели, исход, время, столкновения и ресурсы',()=>{
 for(const task of names){
  const options={seed:'ПОВТОР-4',sector:2,shift:true}
  const a=setup(task,options),b=setup(task,options)
  for(let n=0;n<60*155&&!a.done;n++){
   const i=pilot(a)
   const packet={...i}
   if(i.aim)packet.aim={x:i.aim.x,z:i.aim.z}
   tick(a,structuredClone(packet))
   tick(b,packet)
  }
  assert.ok(a.done)
  assert.equal(a.done,b.done)
  assert.equal(a.t,b.t)
  for(const key of ['p','steps','mission','stats','dealt','hits','shots','received'])assert.deepEqual(a[key],b[key])
  resolve(a);resolve(b)
  assert.deepEqual(a.run,b.run)
 }
})

test('Стенд воспроизводит незавершённое удержание, нагрев, полёт и чтение сигнала',()=>{
 for(const task of names){
  const config={seed:'ПРОМЕЖУТОК-5',kind:'station',task,depth:2,sector:1}
  const a=encounter(scenario(config)),tape=beginRecord(config),m=a.mission
  const reached=()=>({
   grid:m.progress>.7,
   seal:m.units.some(o=>o.hot),
   evac:m.units.some(o=>o.pod&&dist(o,o.pod)>1.1),
   echoes:m.units.some(o=>o.heard)
  })[task]
  for(let n=0;n<3600&&!reached()&&!a.done;n++){
   const packet=inputCopy(pilot(a))
   assert.ok(record(tape,packet))
   tick(a,packet)
  }
  assert.ok(reached()&&!a.complete)
  tape.check=trace(a)
  const reader=playback(JSON.parse(JSON.stringify(tape)))
  const b=encounter(scenario(reader.config))
  for(let n=0;n<reader.total;n++)tick(b,reader.next())
  assert.equal(trace(b),reader.check)
  assert.deepEqual(b.mission,m)
 }
})
