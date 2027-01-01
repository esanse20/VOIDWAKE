// State lives in the current encounter. Only resolve(s) writes the result
// back to the expedition. Nothing here consumes a roll from the combat RNG.
import {missions,taskCost} from '../data/missions.js'
import {random} from './map.js'
import {charge,combo} from './rhythm.js'
import {dist} from './room.js'

const {min,max,ceil,round}=Math
const slots=[[0,1,2],[1,0,2],[1,2,0],[2,1,0],[2,0,1],[0,2,1]]
const deadlines={grid:[56,81],seal:[55,77],evac:[77,110],echoes:[66,84]}
const lineNames={grid:'Сеть',cells:'Резерв'}
const reach=1.85,footprint=.87
export function missionProfile(run,node=run.node){
 if(node?.kind!=='station'||!Object.hasOwn(missions,node.task))return null
 const task=node.task,job=missions[task],shift=!!run.protocols?.includes('shift')
 const variant=Math.floor(random([run.seed,run.sector,node.id,task,'stations'])()*slots.length)
 const high=run.contour?.spores>=2,low=run.contour?.grid<0
 const warning=task==='grid'&&low?'Дефицит сети. Удержание на 1 с дольше.':
  task==='seal'&&high?'Споры. Горячая фаза длится на 1 с дольше.':
  task==='evac'&&low?'Дефицит сети. Капсулы медленнее.':
  task==='echoes'&&high?'Споры. Ошибка вызывает гончаков.':''
 const extra=[shift&&job.shift,warning].filter(Boolean).join(' ')
 return {...job,task,variant,shift,high,low,limit:deadlines[task][Number(shift)],extra}
}
function notice(s,text,seconds=2.1){
 s.notice=text;s.until=s.t+seconds
}
function impulse(s,o,amount=9){
 s.fx('wave',o.x,o.z,2.1,0x71efcf)
 s.sound('active')
 charge(s,amount,'Задача')
 combo(s,'room')
}
// Pick a flat walkable socket on the real deck. Spacing from interaction
// sites prevents E aimed at a job from accidentally riding the nearby lift.
function socket(s,anchor){
 const t=s.world.tileAt(anchor.x,anchor.z)
 let best,score=-Infinity
 for(const u of [0,-1.62,1.62])for(const v of [0,-1.62,1.62]){
  const p={x:t.x+u*s.world.mirror,z:t.z+v}
  if(s.blocked(p,footprint))continue
  let value=-.04*dist(p,anchor)
  for(const a of s.world.sites)value-=max(0,3.8-dist(p,a))*6
  for(const a of s.obstacles)value-=max(0,2.1+a.r-dist(p,a))
  if(value>score){best=p;score=value}
 }
 return best||{x:anchor.x,z:anchor.z}
}
// Only the job route is charted, never hidden service wings or their prizes.
function reveal(s,o){
 const w=s.world,end=w.tileAt(o.x,o.z)
 if(!end||end.seen)return
 const queue=[w.tileAt(s.start.x,s.start.z)],prev=new Map([[queue[0],null]])
 for(let i=0;i<queue.length;i++){
  const t=queue[i]
  if(t===end){
   for(let p=t;p;p=prev.get(p))p.seen=true
   return
  }
  for(const [x,z] of [[6,0],[-6,0],[0,6],[0,-6]]){
   const b=w.tileAt(t.x+x,t.z+z)
   if(b&&!b.hidden&&!prev.has(b)&&w.adjacent(t,b)){
    prev.set(b,t);queue.push(b)
   }
  }
 }
}
function station(s,anchor,kind,name,properties={}){
 const q={...socket(s,anchor),r:footprint,kind,name,used:false,...properties}
 s.items.push(q)
 if(!q.used)reveal(s,q)
 return q
}
const packs=[
 ['hound','orb','suit'],
 ['leaper','spider','mirror'],
 ['morph','orb','warden'],
 ['cutter','mortar','coil'],
 ['shade','scribe','orb']
]
// Reinforcements follow the job milestones, never an infinite kill loop.
function guard(s,first=false){
 const m=s.mission,sector=s.sector,table=packs[sector]
 const lane=m.slots[s.wave%3],offset=(m.variant+s.wave)%3
 const n=(first?2+Number(sector>1):1+Number(sector>0))+Number(s.protocol8&&(first||sector>0||s.wave%2===0))
 const cap=(s.protocol8?6:4)+Number(s.level>=7)
 let active=s.spawns.length+s.enemies.filter(e=>!e.death&&e.hp>0).length
 if(first&&s.run.infected){
  s.spawn('hound',-4,-1,true);s.spawn('orb',4,-1)
  active=s.spawns.length
  notice(s,'Заражение   /   Пара у входа')
 }
 for(let i=0;i<n&&active<cap;i++){
  const type=i<3?table[(offset+i)%3]:['suit','hound','leaper','suit','cutter'][sector]
  const origin=first?{x:(i===0?-5:i===1?5:0),z:-5}:i===0?s.world.lanes[lane]:{x:0,z:-5}
  if(s.spawn(type,origin.x,origin.z,false))active++
 }
 s.wave++
}
export function beginMission(s){
 const info=missionProfile(s.run)
 if(!info||!s.world||s.mission)return
 const {task,variant:v,shift,low,high}=info
 const w=s.world,order=slots[v],pads=order.map(k=>w.goals[k])
 const m=s.mission={...info,slots:order,units:[],result:null,reason:'',progress:0,total:2}
 const hub={x:0,z:v%3===2?-6:6}
 s.limit=m.limit
 if(task==='grid'){
  m.total=shift?2:1;m.hold=(v%3===0?3.5:4)+(low?1:0);m.radius=2.18
  m.source=station(s,hub,'coilBank','Катушка питания')
  m.stage='charge'
  for(const line of ['grid','cells']){
   const side=(line==='grid'?0:1)^(v%2)
   const pad=w.goals[side],deck=w.floor(pad.x,pad.z)>0?'верх':'низ'
   m.units.push(station(s,pad,'coupler',lineNames[line]+' · '+deck,{line,deck,used:true}))
  }
 }else if(task==='seal'){
  m.total=shift?3:2
  m.vent=2.2+Number(high)
  m.cool=3.5+(v%3)*.35
  m.units=pads.slice(0,m.total).map((a,i)=>station(s,a,'bleed','Клапан '+(i+1),{hot:false,next:0}))
 }else if(task==='evac'){
  m.speed=low?4.25:5.15
  const types=v%2?['pulse','cover']:['cover','pulse']
  m.units=pads.slice(0,2).map((a,i)=>station(s,a,'lifeboat',types[i]==='cover'?'Капсула щита':'Капсула заряда',{aid:types[i]}))
  m.dock={...s.door,kind:'dock',name:'Стыковочный узел',used:true}
  s.items.push(m.dock);m.flying=0
 }else{
  m.total=shift?2:1;m.errors=0
  m.code=order.slice(0,m.total).map(k=>k+1)
  m.source=station(s,hub,'decoder','Считыватель')
  const wiring=Math.floor(random([s.run.seed,s.sector,s.run.node.id,'wiring'])()*6)
  m.units=w.goals.map((q,i)=>station(s,q,'antenna','Передатчик',{signal:1+slots[wiring][i],used:true,heard:false}))
 }
 guard(s,true)
 return m
}
function finish(s,secure,won,reason){
 const m=s.mission
 m.result=won?'success':'failed';m.reason=reason
 for(const o of s.items)o.used=true
 notice(s,reason+(won?'':'   /   Без награды'),3.25)
 secure(s,!won)
}
function near(s,o,r=reach){
 return dist(s.p,o)<r&&s.lineOfSight(s.p,o,.026)
}
function nearest(s,items){
 let d=Infinity,hit=null
 for(const o of items){
  const n=dist(s.p,o)
  if(n<d){hit=o;d=n}
 }
 return hit
}
function pressed(s,i,o){
 if(!o||o.used||!i.use||s.p.interact||s.p.dash||!near(s,o))return false
 s.p.interact=.32
 s.pressed=true
 return true
}
function load(s,i,dt,secure){
 const m=s.mission,a=m.source
 if(m.stage==='charge'){
  if(!pressed(s,i,a))return
  a.used=true
  m.stage='carry'
  for(const o of m.units)if(!m.line||m.line===o.line){o.used=false;reveal(s,o)}
  impulse(s,a,5)
  return
 }
 if(m.stage==='carry'){
  const q=nearest(s,m.units.filter(o=>!o.used))
  if(!pressed(s,i,q))return
  m.line=q.line;m.stage='hold';m.sink=q
  for(const o of m.units)o.used=o!==q
  guard(s)
  impulse(s,q,4)
  return
 }
 const q=m.sink
 const inside=near(s,q,m.radius)
 m.progress=inside?min(m.hold,m.progress+dt):max(0,m.progress-dt*.3)
 if(m.progress<m.hold)return
 s.steps++
 q.used=true
 impulse(s,q)
 if(s.steps===m.total)return finish(s,secure,true,m.line==='grid'?'Сеть запитана':'Резерв заряжен')
 m.progress=0;m.stage='charge';a.used=false
 notice(s,'Первая подача   /   Вернитесь к катушке')
}
function vent(s,i,dt,secure){
 const m=s.mission
 for(const q of m.units){
  if(q.used)continue
  if(q.hot){
   // The visible warning is the source of truth. A resolved or cancelled
   // blast must never be sold to the player as a shield payment.
   if(s.warns.some(w=>w.owner===q))continue
   q.hot=false;q.next=s.t+m.cool
  }else if(s.t>=q.next&&dist(s.p,q)<8.6){
   s.warn(q,{kind:'circle',x:q.x,z:q.z,r:2.6,dmg:12,delay:m.vent,color:0xff723a})
   if(!s.warns.some(w=>w.owner===q))continue
   q.hot=true;q.next=s.t+m.vent
   s.sound('warn')
  }
 }
 const q=nearest(s,m.units.filter(o=>!o.used))
 if(!q||q.hot&&(!i.tapUse||s.p.shield<taskCost)||!pressed(s,i,q))return
 if(q.hot){
  s.warns=s.warns.filter(a=>a.owner!==q)
  s.p.shield-=taskCost;s.p.wait=max(s.p.wait||0,4)
  m.paid=(m.paid||0)+taskCost
  notice(s,'Выброс погашен   /   Щит −'+taskCost,1.45)
 }
 q.used=true;q.hot=false
 s.steps++
 impulse(s,q,12)
 if(s.steps===m.total)return finish(s,secure,true,'Утечки перекрыты')
 guard(s)
}
function ferry(s,i,dt,secure){
 const m=s.mission
 const loading=m.shift&&m.flying>0
 const chosen=nearest(s,m.units.filter(o=>!o.used))
 if(!loading&&pressed(s,i,chosen)){
  const q=chosen
  q.used=true;m.flying++
  q.pod={x:q.x,z:q.z,r:.39,heading:Math.PI,slot:m.flying}
  if(m.shift)for(const o of m.units)o.used=true
  m.dock.used=false;reveal(s,m.dock)
  if(!m.first){
   m.first=q.aid
   if(m.first==='cover'){
    const gain=max(0,min(24,s.shieldMax-s.p.shield))
    s.p.shield+=gain
    notice(s,'Первая капсула   /   '+(gain>0?'Щит +'+round(gain):'Щит полон'),1.5)
   }else{
    const before=s.p.charge
    charge(s,24,'Капсула',true)
    notice(s,'Первая капсула   /   '+(before<100?'Резонанс +'+round(s.p.charge-before):'Резонанс полон'),1.5)
   }
  }
  guard(s)
  impulse(s,q,5)
 }
 const atDock=near(s,m.dock,2.95)
 const first=m.flying>1&&m.units.find(o=>o.pod?.slot===1)?.pod
 for(const o of m.units){
  const q=o.pod
  if(!q||q.docked)continue
  // Capsules have their own collision radius. They follow the ramp if
  // the pilot used the lift; reaching the exit alone never scores.
  const goal=atDock?m.dock:s.p
  const lead=dist(q,goal)
  // Keep the rear capsule out of the leader's wake when both have the
  // same path. A capsule can still pass a distant or obstructed leader.
  const tandem=first&&q.slot===2&&!first.docked
  const queue=tandem&&dist(q,first)<1.56&&dist(first,goal)<=lead&&s.lineOfSight(first,q,q.r)
  if(!queue&&lead>(atDock?.52:tandem?2.77:1.11)){
   const d=s.toward(q,goal)
   q.heading=Math.atan2(d.x,d.z)
   s.move(q,d.x*dt*m.speed,d.z*dt*m.speed)
  }
  if(dist(q,m.dock)>1.95||!s.lineOfSight(q,m.dock,.024))continue
  q.docked=true;s.steps++;m.flying--
  impulse(s,q,10)
  if(s.steps===m.total)return finish(s,secure,true,'Обе капсулы на борту')
  if(!m.flying){
   m.dock.used=true
   for(const a of m.units)if(!a.pod)a.used=false
  }
  notice(s,'Стыковка   /   Первая капсула на борту',1.55)
 }
}
function decode(s,i,dt,secure){
 const m=s.mission,a=m.source
 if(!a.used){
  if(!pressed(s,i,a))return
  a.used=true
  for(const o of m.units){o.used=false;reveal(s,o)}
  impulse(s,a,8)
  guard(s)
  return
 }
 for(const o of m.units){
  if(!o.used&&!o.heard&&near(s,o,7.3)){
   o.heard=true;o.heardAt=s.t;o.name='Передатчик · '+o.signal
   s.fx('wave',o.x,o.z,1.65,0xa9d3ff)
  }
 }
 const q=nearest(s,m.units.filter(o=>!o.used))
 if(!pressed(s,i,q))return
 if(q.signal!==m.code[s.steps]){
  if(++m.errors>=2)return finish(s,secure,false,'Сигнал зашумлён')
  s.warn({name:'Ложное эхо',x:q.x,z:q.z},{kind:'ring',x:q.x,z:q.z,r:3.5,width:1.4,dmg:10,delay:1.4})
  s.sound('warn')
  notice(s,'Ложное эхо   /   Ещё ошибка сорвёт связь')
  if(m.high){s.spawn('hound',-3,-4);s.spawn('hound',3,-4)}
  return
 }
 q.used=true;s.steps++
 impulse(s,q,13)
 if(s.steps===m.total)return finish(s,secure,true,'Подлинный сигнал принят')
 guard(s)
}
const tickByTask={grid:load,seal:vent,evac:ferry,echoes:decode}
export function missionTick(s,i,dt,secure){
 const m=s.mission
 if(!m)return false
 if(s.complete||m.result||s.p.death||s.done)return true
 if(s.t>=s.limit)finish(s,secure,false,({grid:'Питание пропало',seal:'Отсек заражён',evac:'Челнок ушёл',echoes:'Окно связи закрыто'})[m.task])
 else tickByTask[m.task](s,i,dt,secure)
 return true
}

// A route hint may point to another deck even when a rejected transmission
// is still close. Only the signal the player has heard can be ruled out.
export function missionTarget(s){
 const m=s.mission
 if(!m||m.result||s.complete)return null
 if(m.source&&!m.source.used)return m.source
 const free=m.units.filter(q=>!q.used)
 if(m.task==='echoes'){
  const ready=free.find(q=>q.heard&&q.signal===m.code[s.steps])
  return ready||nearest(s,free.filter(q=>!q.heard))
 }
 if(m.task==='evac'&&m.flying&&(!free.length||near(s,m.dock,4)))return m.dock
 return nearest(s,free)
}
function rising(o){
 return o.deck==='верх'?'наверху':'внизу'
}
// Short, current objective on the paused deck map. Unknown transmitters
// keep their neutral label until their lights have actually been seen.
export function missionPlan(s){
 const m=s.mission
 if(!m||m.result||s.complete)return ''
 if(m.task==='grid'){
  if(m.stage==='charge')return m.line?'Зарядите катушку снова':'Зарядите катушку в зале'
  if(m.stage==='hold')return 'Кольцо · '+lineNames[m.line]+' '+Math.floor(m.progress/m.hold*100)+'%'
  return m.units.filter(o=>!o.used).map(o=>lineNames[o.line]+' '+rising(o)).join(' · ')
 }
 if(m.task==='seal')return 'Перекройте клапаны · '+s.steps+' / '+m.total
 if(m.task==='evac'){
  if(m.flying)return m.flying===2?'Обе капсулы к шлюзу':'Ведите капсулу к шлюзу'
  return 'Освободите капсулу · '+s.steps+' / 2'
 }
 if(!m.source.used)return 'Считайте код в зале'
 return m.shift?'Код '+m.code.join(' → ')+' · нужен '+m.code[s.steps]:'Ищите сигнал '+m.code[0]
}
function seconds(duration){
 return (max(1,ceil(duration*10))/10).toFixed(1).replace('.',',')+' с'
}
export function missionHud(s,useKey='E'){
 const m=s.mission,dest=missionTarget(s)
 if(!dest)return null
 const use='['+useKey+'] ',at=near(s,dest)
 let title=m.name,hint='',counter=s.steps+' / '+m.total
 if(m.task==='grid'){
  if(m.stage==='charge'){
   title='Зарядите катушку'
   hint=at?use+'Взять заряд':'Найдите катушку в зале'
  }else if(m.stage==='carry'){
   title=m.line?'Вторая подача':'Выберите линию'
   const grid=dest.line==='grid',c=s.run.contour,full=grid?c?.grid>=2:c?.cells>=5
   const bonus=full?'Уже максимум':grid?'Сеть +1':'Ячейка +1'
   hint=at?use+(grid?'Подключить сеть':'Зарядить резерв')+'   /   '+bonus:missionPlan(s)
  }else{
   const inRing=near(s,dest,m.radius)
   title=(inRing?'Удержите':'Вернитесь в')+' кольцо'
   counter=lineNames[m.line]+' '+Math.floor(m.progress/m.hold*100)+'%'
   hint=inRing?'До зарядки '+seconds(m.hold-m.progress)+'   /   Можно ненадолго выйти':'Вне кольца заряд снижается'
  }
 }else if(m.task==='seal'){
  title='Перекройте утечки'
  if(dest.hot){
   const left=seconds(dest.next-s.t)
   const safe=dist(s.p,dest)>2.6+s.p.r*.56
   const move=safe?'Ждите за кругом':'Выйдите из круга'
   hint=(at&&s.p.shield>=taskCost?use+'Погасить щитом −'+taskCost:move)+'   /   Выброс через '+left
  }else{
   const timer=dest.next>s.t?'   /   До нагрева '+seconds(dest.next-s.t):''
   hint=at?use+'Перекрыть клапан'+timer:timer?'Подойдите к клапану'+timer:'Дождитесь выброса или потратьте щит'
  }
 }else if(m.task==='evac'){
  title=dest===m.dock?'Ведите к шлюзу':'Освободите капсулу'
  counter='На борту '+s.steps+' / 2'
  if(dest===m.dock){
   const behind=ceil(max(...m.units.map(q=>q.pod&&!q.pod.docked?dist(q.pod,m.dock):0)))
   const wait=m.flying>1?'Дождитесь обеих капсул':'Дождитесь капсулы у шлюза'
   hint=near(s,m.dock,2.95)?wait+'   /   '+behind+' м':'Идите к шлюзу. Капсулы движутся за вами'
  }
  else if(at){
   const bonus=dest.aid==='cover'?(s.p.shield>=s.shieldMax?'Щит полон':'До 24 щита'):(s.p.charge>=100?'Резонанс полон':'До 24 резонанса')
   hint=use+'Освободить'+(m.first?'':'   /   '+bonus)
  }
  else if(s.steps===1)hint='Вернитесь за второй капсулой'
  else if(m.shift)hint='Ведите капсулы по одной'
  else hint=m.flying?'Освободите вторую или отведите первую к шлюзу':'Первая капсула даст щит или резонанс'
 }else if(m.task==='echoes'){
  if(!m.source.used){
   title='Считайте код'
   hint=at?use+'Считать позывной':'Идите к приёмнику в зале'
  }else{
   const needed=m.code[s.steps],here=nearest(s,m.units.filter(o=>!o.used))
   title='Ищите сигнал '+needed
   counter='Ошибки '+m.errors+' / 2'+(m.shift?' · '+(s.steps+1)+'/2':'')
   const sensed=here.heard&&(near(s,here,7.3)||s.t-here.heardAt<1.6)
   const band=['','одной полосой','двумя полосами','тремя полосами'][needed]
   if(sensed&&here.signal!==needed){
    title='Здесь '+here.signal+'   /   Нужен '+needed
    hint='Ищите другую антенну с '+band
   }else if(at)hint=use+'Подтвердить ответ   /   '+needed
   else{
    if(sensed)title='Сигнал '+needed+' найден'
    hint=(m.shift?'Код '+m.code.join(' → ')+'   /   ':'')+(sensed?'Подойдите к антенне':'Найдите антенну с '+band)
   }
  }
 }
 return {title,count:counter+'   ·   '+max(0,ceil(s.limit-s.t))+' с',dest,hint}
}
