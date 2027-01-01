import {allMarks,approach} from './relocate.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {start,route,options,enter,resolve,take} from '../src/run.js'
import {armTrial} from '../src/contour.js'
import {deliberate} from './choices.js'
import {encounter,tick,inside} from '../src/sim.js'
import {makeEnemy} from '../src/ai.js'
import {dist} from '../src/room.js'
import {formations,mutations,trials} from '../data/threats.js'
import {bosses,beasts,forms} from '../data/beasts.js'
import {azimuth} from '../src/intents.js'
import {threatTarget,threatSlot,markThreat,tickThreats,threatHit,mutationWind,mutationRelease} from '../src/threats.js'
import {inOpening,acrossSeam,trialWind,trialOrder,openFan} from '../src/threatsBoss.js'
import {makeMob,animateMob,previewMobState,focusMobHero,mobBarHeight,alignMobBars} from '../src/monsters.js'
import {beginLabels,placeHit} from '../src/impactLayout.js'

const {sin,cos,hypot,PI,abs}=Math
const close=(a,b,tol=1e-6)=>assert.ok(abs(a-b)<=tol,a+' ≠ '+b)
const step=(s,k,input={})=>{for(let i=0;i<k;i++)tick(s,input)}
const waitFor=(s,fn,k=360)=>{
 for(let j=0;j<k;j++){if(fn())return;tick(s)}
 assert.ok(fn(),'истекло время ожидания')
}
const at=(g,a,r)=>({x:g.x+sin(a)*r,z:g.z+cos(a)*r})
const offset=(g,a,r,d)=>at(at(g,a,r),a+.5*PI,d)
function setup(node,sector=1,difficulty=0,seed='РЯД',weapon='rail',edition=8){
 const r=start(seed,'vanguard',weapon,difficulty)
 const depth=node.kind==='boss'?7:4
 Object.assign(r,{edition,stage:'battle',sector,depth,node:{id:depth+'-0',depth,...node}})
 return encounter(r)
}
function duel(trial,sector={petals:1,horizon:4,echo:2}[trial]){
 const s=setup({kind:'boss',task:'boss',trial},sector)
 s.rand=()=>.96
 waitFor(s,()=>s.enemies.some(e=>e.boss))
 const e=s.enemies.find(e=>e.boss)
 return [s,e,s.p]
}
function cast(s,e,distance=4){
 Object.assign(e,{x:0,z:0,a:0,cd:0,cycle:0,wind:0,recover:0,age:1})
 Object.assign(s.p,{x:0,z:distance,a:PI,vx:0,vz:0})
 tick(s)
 assert.ok(e.wind>0)
}
function match(formation,mutation){
 // The ordinary arena's centre has no walls. Keep all projectile, movement,
 // vulnerability and collision code intact and position just the two actors.
 const s=setup({kind:'boss',task:'boss',formation,mutation},1)
 s.spawns.length=0;s.rand=()=>.97
 const a=makeEnemy('orb',0,0,9,!!mutation),b=makeEnemy('spider',3.3,0,5)
 Object.assign(a,{age:1,cd:5,formation,mutation,rank:0,squad:1})
 Object.assign(b,{age:1,cd:5,formation,rank:1,squad:1})
 s.enemies.push(a,b)
 return [s,a,b,s.p]
}

test('Волна без правил и с неизвестными ключами совпадает, включая поток случайных чисел',()=>{
 const simulate=n=>{
  const s=setup({kind:'elite',task:'clear',...n},3,7)
  const incoming=structuredClone(allMarks(s))
  step(s,231)
  return [incoming,s.enemies.map(q=>[q.type,q.x,q.z,q.age,q.hp,q.variant,q.formation,q.mutation]),s.rand(),s.received]
 }
 assert.deepEqual(simulate({}),simulate({formation:'constructor',mutation:'__proto__',trial:'prototype'}))
 for(let i=0;i<5;i++){
  const [s,e]=duel(i===1?'horizon':'petals',i)
  assert.equal(e.type,bosses[i].id);assert.equal(e.trial,undefined)
  assert.ok(!s.stats.threats)
 }
})

test('Волны · замена двух слотов, один носитель, сохраняются охота и последний риск',()=>{
 for(const edition of [7,8])for(let sector=0;sector<5;sector++)for(const formation of Object.keys(formations))for(const mutation of Object.keys(mutations)){
  const s=setup({kind:'elite',task:'clear',formation,mutation},sector,10,'РЯД','rail',edition)
  const marks=allMarks(s),pair=marks.filter(q=>q.formation).sort((a,b)=>a.rank-b.rank)
  assert.deepEqual(pair.map(q=>q.rank),[0,1])
  assert.equal(pair[0].mutation,mutation)
  assert.equal(marks.filter(q=>q.mutation).length,1)
  assert.ok(pair.every(q=>forms[q.type].sector<=sector&&!s.blocked(q,q.r)))
  assert.equal(marks.length,edition===8?(sector>1?10:8):5+Number(sector>1))
  assert.ok(pair.every(q=>dist(q,s.p)>=4))
  assert.ok(dist(...pair)>=Math.max(1.9,pair[0].r+pair[1].r+.1)-1e-5)
  approach(s,pair[0]);step(s,65)
  const e=s.enemies.find(v=>v.mutation)
  assert.ok(e?.elite)
  assert.equal(e.variant,5+Object.keys(mutations).indexOf(mutation))
  s.wave=s.waves;s.run.risk=true
  assert.deepEqual(threatSlot(s,0,'hound',false,false),{type:'hound',elite:false})
  const q={};markThreat(s,q,0);assert.deepEqual(q,{})
  s.run.risk=false;s.kind='mini';s.wave=2
  const quarry=beasts.filter(q=>q.sector===sector).at(-1).id
  assert.deepEqual(threatSlot(s,0,quarry,true,true),{type:quarry,elite:true})
 }
})

test('Конвой · нить требует видимости, альтернативный огонь отключает её на 2,35 секунды',()=>{
 const [s,a,b]=match('escort')
 tick(s);assert.ok(a.guarding&&b.protected>0)
 const original=s.world,sight=s.lineOfSight
 s.world={};s.lineOfSight=()=>false
 tickThreats(s,1/60)
 assert.ok(!a.guarding)
 s.world=original;s.lineOfSight=sight
 tick(s);assert.ok(a.guarding)
 tick(s,{aim:a,alt:true})
 assert.ok(s.hits===1&&!a.guarding&&!b.protected)
 assert.ok(a.disrupted>s.t+2.3)
 step(s,120);assert.ok(!a.guarding)
 step(s,24);assert.ok(a.guarding)
 b.protected=1.46
 threatHit(s,a,'direct',true,s.shots)
 close(b.protected,1.46)
})

test('Перекрёсток · заряды не накладываются даже с Призмой, потеря спутника открывает броню один раз',()=>{
 const [s,a,b]=match('cross','prism')
 a.cd=b.cd=0
 tick(s)
 assert.ok(a.augment==='prism'&&b.cd>a.wind)
 let left=0,right=0
 for(let j=0;j<327;j++){
  tick(s)
  assert.ok(!(a.wind>0&&b.wind>0))
  if(a.wind)left++
  if(b.wind)right++
 }
 assert.ok(left&&right)
 b.death=.1;b.hp=0;tick(s)
 assert.ok(a.weak>1.3)
 step(s,92);assert.equal(a.weak,0)
 assert.equal(s.stats.threats.crossBreak,1)
})

test('Загон · преследователь идёт к старой позиции, метку можно сбить',()=>{
 const [s,a,b,p]=match('pack')
 cast(s,a)
 const mark=b.decoy
 assert.ok(mark&&dist(mark,p)<.01)
 step(s,18,{x:1})
 assert.ok(dist(p,mark)>1)
 assert.equal(threatTarget(s,b,p),mark)
 assert.equal(threatTarget(s,a,p),p)
 tick(s,{aim:a,alt:true})
 assert.equal(b.decoy,null)
 assert.equal(threatTarget(s,b,p),p)
})

test('Призма · обе полосы фиксированы, настоящий выстрел ПКМ отменяет разряд',()=>{
 const [s,a,b,p]=match('escort','prism')
 cast(s,a)
 assert.equal(a.wind,1.16)
 const lines=s.warns.filter(q=>q.mutation==='prism')
 assert.equal(lines.length,2)
 assert.ok(lines.every(q=>q.delay===1.16&&!inside(q,p)&&inside(q,{...at(q,q.a,3),r:p.r})))
 const protectedAt={...p,x:1.72}
 assert.ok(lines.some(q=>inside(q,protectedAt)))
 assert.ok(!a.salvo)
 tick(s,{aim:a,alt:true})
 assert.equal(s.stats.threats.interrupt,1)
 assert.equal(a.augment,null)
 assert.ok(!a.wind&&!s.warns.some(q=>q.owner===a)&&a.weak)
 assert.ok(lines.every(q=>q.phase<0))
 Object.assign(p,{x:1.72})
 step(s,75)
 assert.equal(s.received,0)
 assert.equal(a.cycle,1)
 assert.equal(b.protected,0)
})

test('Призма · просвет между лучами остаётся безопасным без рывка во время вспышки',()=>{
 const [s,e]=match(null,'prism')
 cast(s,e)
 step(s,72)
 assert.equal(s.received,0)
 assert.equal(s.p.dashCd,0)
 assert.equal(e.cycle,1)
 waitFor(s,()=>!!e.wind)
 assert.equal(e.augment,null)
 assert.ok(e.salvo?.length>0)
})

test('Смычка · уничтожение соседа, выход за дальность или потеря видимости снимают разряд',()=>{
 for(const option of ['kill','move','cover']){
  const [s,e,b]=match(null,'relay')
  cast(s,e)
  assert.equal(e.arcMate,b)
  assert.equal(s.warns[0].kind,'line')
  close(s.warns[0].r,dist(e,e.arcEnd))
  if(option==='move')b.x+=2.6
  else if(option==='kill')b.hp=0
  else{s.world={};s.lineOfSight=()=>false}
  tickThreats(s,1/60)
  assert.ok(!e.wind&&e.weak>0&&s.warns.length===0)
 }
 const [s,e,b]=match(null,'relay');b.hp=0;b.death=.1;cast(s,e)
 assert.equal(s.warns.length,1)
 assert.equal(s.warns[0].kind,'ring')
})

test('Скользящий · мину оставляет у старта, при занятой посадке сохраняет позицию и слабость',()=>{
 for(const block of [false,true]){
  const [s,e,b]=match(null,'drift')
  cast(s,e)
  const q=e.landing,origin={x:e.x,z:e.z},mark=s.warns[0]
  assert.ok(q&&!s.blocked(q,e.r)&&dist(q,origin)>2)
  assert.equal(mark.kind,'circle')
  close(dist(mark,origin),0)
  b.stun=1.8
  if(block)Object.assign(b,q)
  waitFor(s,()=>!e.wind)
  assert.ok(e.weak>1&&!s.blocked(e,e.r))
  close(dist(e,block?origin:q),0)
  assert.equal(e.landing,null)
 }
})

test('Особые стражи · прежние размеры и здоровье, собственный первый приём во всех трёх фазах',()=>{
 const specs={petals:[1,'openFan'],horizon:[4,'seam'],echo:[2,'memory']}
 for(const [trial,[sector,action]] of Object.entries(specs)){
  const [s,e]=duel(trial),[,normal]=duel(undefined,sector)
  assert.equal(e.type,normal.type);assert.equal(e.max,normal.max);assert.equal(e.r,normal.r)
  for(const phase of [1,2,3]){
   assert.equal(e.phase,phase)
   cast(s,e)
   assert.equal(e.action,action)
   assert.ok(e.wind>=1.15)
   if(phase===3)continue
   const warned=s.warns.filter(q=>q.owner===e)
   e.hp=e.max*(phase===1?.64:.3)
   tick(s)
   assert.ok(!e.wind&&!e.salvo&&!e.opening&&!e.seam&&!e.imprint)
   assert.ok(!s.warns.some(q=>warned.includes(q)))
   assert.ok(e.weak>1&&e.cd>1)
  }
 }
 for(const sector of [2,3,4]){
  const [s,e]=duel('echo',sector)
  assert.equal(e.name,trials.echo.name)
  assert.equal(e.type,'remnant');assert.equal(s.enemies.filter(v=>v.boss).length,1)
  assert.equal(bosses.length,5)
 }
})
test('Венчик · углы предпросмотра совпадают со снарядами, после выстрела в просвет можно войти пешком',()=>{
 for(const phase of [1,2,3]){
  const [s,e,p]=duel('petals');e.phase=phase
  cast(s,e)
  const g=e.opening,fan=e.salvo[0],goal=at(g,g.a,3.35)
  assert.equal(fan.count,9+phase)
  assert.ok(inOpening(g,goal))
  assert.ok(!inOpening(g,at(g,g.a+g.spread*.5,3.35)))
  for(let n=0;n<42&&dist(p,goal)>.11;n++)tick(s,{x:goal.x-p.x,z:goal.z-p.z})
  assert.ok(inOpening(g,p)&&!g.ready&&!e.weak)
  waitFor(s,()=>g.ready)
  const rounds=s.bullets.filter(q=>q.owner===e)
  assert.equal(rounds.length,fan.count)
  for(const [j,v] of rounds.entries()){
    const a=azimuth(fan,j),len=hypot(v.vx,v.vz)
    close(v.vx/len,sin(a));close(v.vz/len,cos(a))
  }
  assert.ok(trialOrder(s,e).includes('просвет'))
  step(s,42)
  assert.equal(s.stats.threats.petals,1)
  assert.ok(!e.opening&&e.weak>1&&!p.dashCd)
  assert.equal(s.received,0)
 }
})

test('Обратный шов · после пересечения нужен новый удар, старые пули и урон поля не открывают ядро',()=>{
 const [s,e,p]=duel('horizon')
 e.phase=3
 cast(s,e)
 const g=e.seam
 assert.ok(!acrossSeam(g,p)&&acrossSeam(g,g.goal))
 assert.equal(s.warns.length,3)
 for(let n=0;n<66&&dist(p,g.goal)>.11;n++)tick(s,{x:g.goal.x-p.x,z:g.goal.z-p.z})
 assert.ok(acrossSeam(g,p)&&!e.weak)
 waitFor(s,()=>g.ready)
 assert.match(trialOrder(s,e),/Ударьте/)
 threatHit(s,e,'direct',false,g.shot)
 threatHit(s,e,'field',false,g.shot+1)
 assert.equal(e.weak,0)
 tick(s,{aim:e,fire:true})
 assert.equal(s.stats.threats.horizon,1)
 assert.ok(!e.seam&&e.weak>2)
 assert.equal(s.received,0)
})

test('Шов · точный рывок приносит одну Трещину, ПКМ тратит её ровно один раз',()=>{
 const [s,e,p]=duel('horizon')
 cast(s,e,2.7)
 const g=e.seam
 assert.ok(inside(s.warns[0],p))
 waitFor(s,()=>s.warns[0].time<=1/60)
 tick(s,{dash:true,x:sin(g.a),z:cos(g.a)})
 assert.equal(s.received,0)
 assert.equal(s.perfect,1)
 assert.ok(e.crack>s.t)
 waitFor(s,()=>!p.dash)
 tick(s,{aim:e,alt:true})
 assert.equal(s.stats.ruptures,1)
 assert.equal(e.crack,0)
 assert.ok(e.reboot>s.t&&e.weak>1)
 step(s,77,{aim:e,alt:true})
 assert.equal(s.stats.ruptures,1)
})
test('Часовой · ловушка запоминает пересечённую метку, открывается только в момент её вспышки',()=>{
 const [s,e,p]=duel('echo')
 e.memory=[{x:0,z:1.85}]
 cast(s,e,4.7)
 const old=s.warns.find(q=>q.memory)
 assert.ok(old&&old.delay<s.warns.at(-1).delay)
 step(s,60,{x:1})
 assert.ok(old.caught&&old.time>0&&!e.weak)
 assert.ok(p.x>4&&abs(e.x)<.001)
 step(s,23)
 assert.ok(e.weak>1.8&&!e.imprint)
 assert.equal(s.stats.threats.echo,1)
 assert.equal(s.received,0)
})
test('Часовой · одиночный след в стоячей точке не даёт ложного открытия',()=>{
 const [s,e,p]=duel('echo')
 e.memory=[{x:0,z:4.7}]
 cast(s,e,4.7)
 assert.ok(!s.warns.some(q=>q.memory))
 assert.equal(s.warns.length,1)
 step(s,100,{x:-1})
 assert.equal(e.weak,0)
 assert.ok(e.z>3&&p.x<-4)
 assert.equal(s.received,0)
})
test('Шов и венчик · у всех стен остаются достижимые безопасные точки во всех фазах',()=>{
 // Both optional trials use the open arena, including after 7.0.
 const {w,h,blocked}=setup({kind:'boss',task:'boss',trial:'petals'},1)
 const s={w,h,blocked}
 let checked=0
 for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++)for(let t=0;t<32;t++){
  for(const r of [1.73,2.1,3.8,5.6,8.9])for(const phase of [1,2,3])for(const lag of [-.31,0,.31]){
   const a=t*PI/16,e={x:i*2.045,z:j*1.94,a,phase,cycle:0,action:'seam'}
   const p={...at(e,a+lag,r),r:.42}
   if(s.blocked(p,p.r))continue
   checked++
   const warnings=[]
   trialWind(s,e,p,(kind,q)=>warnings.push({kind,...q}))
   const g=e.seam,dest={...g.goal,r:.42}
   assert.ok(!s.blocked(dest,dest.r)&&acrossSeam(g,dest))
   assert.ok(!warnings.some(q=>inside(q,dest)))
   const line=warnings[0]
   for(const x of [-w,w])for(const z of [-h,h]){
    const along=(x-line.x)*sin(line.a)+(z-line.z)*cos(line.a)
    assert.ok(along>=-1e-6&&along<=line.r+1e-6)
   }
   assert.ok(dist(dest,p)<4.85*2.55)
   e.action='openFan';e.a=a
   trialWind(s,e,p,()=>{})
   const u=e.opening.a
   for(const side of [-.72,.72]){
    const q=offset(e,u,3.35,side)
    assert.ok(!s.blocked(q,p.r)&&inOpening(e.opening,q))
   }
   const f=openFan(e,forms.mother)
   const gap=2*PI-(f.count-1)*f.gap
   assert.ok(6*sin(gap*.5)-2*(p.r+f.r)>1.97)
  }
 }
 assert.equal(checked,102870)
})

test('Переходы · смена позиции на мостах, уклонах и в узких комнатах сохраняет линию атаки',()=>{
 const seen=new Set()
 let checked=0
 for(let sector=0;sector<5;sector++)for(let j=0;j<4;j++){
  const s=setup({kind:'elite',task:'clear',mutation:'drift'},sector,10,'ПУТЬ-'+j)
  s.spawns.length=0
  for(const t of s.world.tiles){
   if(!['ramp','bridge','room'].includes(t.style))continue
   const e=makeEnemy('shade',t.x,t.z,2,true)
   if(s.blocked(e,e.r))continue
   s.enemies=[e]
   Object.assign(e,{a:PI*.5*(checked%4),mutation:'drift'})
   s.warns.length=0
   mutationWind(s,e,(kind,q)=>s.warn(e,{kind,x:e.x,z:e.z,a:e.a,...q}))
   const from={x:e.x,z:e.z}
   if(!e.landing)continue
   const goal=e.landing
   assert.ok(s.lineOfSight(e,goal,e.r))
   assert.ok(!s.blocked(goal,e.r))
   mutationRelease(s,e,forms[e.type])
   assert.ok(!s.blocked(e,e.r))
   assert.ok(s.lineOfSight(e,from,.42))
   close(dist(e,goal),0,.0001)
   seen.add(t.style);checked++
  }
 }
 assert.equal(seen.size,3)
 assert.ok(checked>80)
})
test('Маркировка · три новых силуэта на каждом из шестнадцати видов, без вырожденных граней',()=>{
 const shapes=new Map()
 for(const {id,delay} of beasts){
  const m=makeMob(id)
  for(const variant of [5,6,7]){
   const e=previewMobState(id,'attack',delay*.61,{elite:true,variant})
   assert.equal(e.variant,variant)
   animateMob(m,Object.freeze(e),1/60,e.age)
   m.updateMatrixWorld(true)
   const crown=m.getObjectByName('мутация')
   assert.ok(crown.parent.visible&&crown.matrixWorld.elements.every(Number.isFinite))
   if(shapes.has(variant))assert.equal(crown.geometry,shapes.get(variant))
   shapes.set(variant,crown.geometry)
  }
 }
 assert.equal(new Set(shapes.values()).size,3)
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3()
 for(const {index,attributes:{position,normal}} of shapes.values()){
  assert.ok(position.array.every(Number.isFinite))
  for(let i=0;i<index.count;i+=3){
   a.fromBufferAttribute(position,index.getX(i))
   b.fromBufferAttribute(position,index.getX(i+1))
   c.fromBufferAttribute(position,index.getX(i+2))
   b.sub(a).cross(c.sub(a))
   assert.ok(b.lengthSq()>4e-20)
   for(let j=i;j<i+3;j++)assert.ok(b.dot(n.fromBufferAttribute(normal,index.getX(j)))>0)
  }
 }
})
test('Подписи · урон не пересекает плашку отряда или строку стража',()=>{
 for(const leader of [false,true]){
  const y=leader?153:54
  beginLabels([],1440,810,null)
  for(let j=0;j<4;j++){
   const h={crit:false,primary:true}
   const sz=placeHit(h,0,y-405,1440,810,2,leader,true,true)
   if(sz)assert.ok(abs(sz[1]+405-y)>=19+sz[3]||abs(sz[0])>=305+sz[2])
  }
 }
})
test('Подписи · полосы выделяются по обеим осям и сохраняют долю здоровья при пересечении',()=>{
 const camera=new T.PerspectiveCamera(36,16/9,.19,150),hero=new T.Group()
 camera.position.set(0,12,14);camera.lookAt(0,.64,0);camera.updateMatrixWorld(true)
 const pair=[-1,1].map(side=>{
  const e=previewMobState('orb','idle',1),m=makeMob('orb')
  animateMob(m,e,1/60,1)
  return {e,m,side}
 })
 const view=new T.Vector3()
 let shifted=false
 for(let tick=0;tick<64;tick++){
  focusMobHero(hero,camera)
  const planes=[]
  for(const {e,m,side} of pair){
   m.position.x=side*((tick<12||tick>=34)?.87:.192)
   const back=new T.Group(),front=new T.Group()
   back.position.copy(m.position);front.position.copy(m.position);front.position.x-=.37
   const h=mobBarHeight(e,m,camera,back,front)
   back.position.y=front.position.y=h
   planes.push({back,front})
  }
  const b=alignMobBars()
  assert.equal(b.length,2)
  assert.ok(abs(b[0].x-b[1].x)>=(b[0].width+b[1].width)*.5||abs(b[0].y-b[1].y)>=(b[0].height+b[1].height)*.5)
  for(const {back,front} of planes){
   close(back.position.x-front.position.x,.37)
   close(back.position.y,front.position.y)
   close(back.position.z,front.position.z)
   view.copy(back.position).project(camera)
   assert.ok(b.some(q=>abs(q.x-view.x)<1e-6&&abs(q.y-view.y)<1e-6))
  }
  if(b.some(q=>abs(q.slide)>.01))shifted=true
  if(tick===63)assert.ok(b.every(q=>abs(q.slide)<1e-7))
 }
 assert.ok(shifted)
 focusMobHero()
})

test('Архив · вход с карты, ключ, дуэль, награда, Право памяти и обязательный Последний горизонт',()=>{
 // Set up an incoming sector checkpoint. After boarding, only ordinary
 // player controls may advance either battle or collect its prize.
 const r=start('ПАМЯТЬ','titan','hammer',0)
 r.sector=4;r.depth=6
 r.mods=['edge','plate','rapid','wing','guard','claw','fang','renew','pulse','mirror','frost','shatter']
 const c=r.contour
 const map=route(r)
 let n=map[0][0]
 for(let i=0;i<6;i++){
  r.path.push(n.id)
  n=map[i+1].find(o=>n.next.includes(o.id)&&!o.closed)
 }
 assert.ok(options(r).every(q=>q.trial!=='echo'))
 c.flags.push('charted')
 assert.ok(options(r).every(q=>q.trial!=='echo'))
 c.keys=1
 const archive=options(r).find(q=>q.trial==='echo')
 assert.ok(archive&&options(r).some(q=>q!==archive&&q.kind!=='boss'))
 enter(r,archive.id,true)
 assert.equal(c.keys,0)
 assert.ok(!r.risk)
 const fight=(expected)=>{
  assert.equal(r.stage,'battle')
  const s=encounter(r),phases=new Set(),rings=new Set()
  for(let k=0;k<60*200&&!s.done;k++){
   let input=deliberate(s)
   const boss=s.enemies.find(e=>e.boss&&!e.death)
   const seam=boss?.seam
   if(seam&&!seam.ready&&s.perfect<2){
    // Reach the first stripe, wait for the flare, then dash along it.
    const dest=at(seam,seam.a,2.9)
    const line=s.warns.find(q=>q.owner===boss&&q.kind==='line'&&q.delay===1.24)
    input=dist(dest,s.p)>.12?{x:dest.x-s.p.x,z:dest.z-s.p.z}:{}
    if(line?.time<.04&&inside(line,s.p))input={dash:true,x:sin(seam.a),z:cos(seam.a)}
   }
   tick(s,input)
   for(const e of s.enemies)if(e.boss){assert.equal(e.type,expected);phases.add(e.phase)}
   for(const q of s.queue)if(q.mode==='echoHit'&&q.d===84&&q.r===3.8)rings.add(q)
  }
  assert.equal(s.done,'reward');assert.deepEqual([...phases],[1,2,3])
  resolve(s)
  return {s,rings}
 }
 const first=fight('remnant')
 assert.ok(!first.rings.size&&!first.s.memoryStrike)
 assert.equal(r.stage,'reward');assert.equal(r.bosses,0)
 assert.ok(c.flags.includes('memory'));assert.equal(r.charge,100)
 assert.ok(r.research>=8&&r.offers.length)
 assert.ok(take(r,null));assert.equal(r.depth,7)
 assert.ok(c.track.some(n=>n.trial==='echo'))
 assert.equal(options(r).length,1)
 assert.equal(options(r)[0].kind,'boss')
 assert.ok(armTrial(r));assert.equal(options(r)[0].trial,'horizon')
 enter(r,options(r)[0].id)
 const last=fight('horizon')
 assert.ok(last.s.perfect>1&&last.s.memoryStrike)
 assert.equal(last.rings.size,1)
 assert.equal(r.bosses,1);assert.equal(r.stage,'victory')
 assert.ok(c.flags.includes('horizon'))
})

test('Покровитель · обычный купол не продлевает сорванную связь со своим конвоем',()=>{
 const [s,a,b]=match('escort')
 const warden=makeEnemy('warden',0,0,9,false)
 Object.assign(a,warden,{formation:'escort',squad:1,rank:0})
 const guest=makeEnemy('hound',-3,0)
 guest.stun=2;s.enemies.push(guest)
 cast(s,a)
 tick(s,{aim:a,alt:true})
 waitFor(s,()=>!a.wind)
 assert.ok(a.disrupted>s.t)
 assert.equal(b.protected,0)
 assert.ok(guest.protected>2.5)
})
test('Смычка · уничтожение второй цели в последний такт подготовки отменяет вспышку',()=>{
 const [s,e,b]=match(null,'relay')
 b.stun=2
 cast(s,e)
 waitFor(s,()=>e.wind<=1/60)
 b.hp=1
 tick(s,{aim:b,fire:true})
 assert.ok(b.death&&!e.wind&&e.weak)
 assert.equal(s.stats.threats.interrupt,1)
 assert.equal(s.received,0)
})
test('Призма · обе боковые позиции закрыты стеной, остаётся одна предупреждённая волна',()=>{
 const [s,e]=match(null,'prism')
 // Two nearby walls leave a usable centre line.
 s.world={}
 s.lineOfSight=(a,b)=>abs(b.x)<1.02
 const warnings=[]
 mutationWind(s,e,(kind,q)=>{warnings.push(kind);s.warns.push({...q,kind})})
 assert.deepEqual(warnings,['ring'])
 assert.equal(e.wind,1.16)
})

test('Угол зала · шов достаёт до противоположного края, за границей полосы урона нет',()=>{
 for(const offsetX of [0,2]){
  const [s,e,p]=duel('horizon')
  const x=s.w-1,z=s.h-1
  Object.assign(e,{x:-s.w+e.r+.1,z:-s.h+e.r+.1,cd:0,age:1})
  const axis=Math.atan2(x-e.x,z-e.z)
  e.a=axis-.32
  Object.assign(p,at(e,e.a,3.8))
  tick(s)
  const line=s.warns[0]
  assert.equal(line.kind,'line');close(line.a,axis)
  // Probe the same late, formerly uncovered edge on and off the stripe.
  Object.assign(p,{x:x-offsetX,z})
  assert.ok(!s.blocked(p,p.r)&&dist(p,e)>20)
  assert.equal(inside(line,p),offsetX===0)
  waitFor(s,()=>!s.warns.includes(line))
  assert.equal(s.received>0,offsetX===0)
 }
})
