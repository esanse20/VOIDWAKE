import {mountMatter} from './matter9.js'
// Equipment reactions in 5.0. Only successful weapon contacts call impact.
// Secondary fields, devices, copies and delayed pulses never call it back.
// All timers are simulation time. Style state is thrown away on room exit.
import {burst,beginBurst,clinch} from './combinations7.js'
import {cue,trigger} from './rhythm.js'
import {dist,angle} from './room.js'
import {clear} from './firearms.js'
import {getStyle,threshold,variations,reactionReady} from '../data/styles.js'
import {linked} from '../data/circuits.js'
import {note} from './contour.js'
const {min,max,abs,hypot,cos,sin,PI}=Math
const active=e=>e&&e.hp>0&&!e.death
const point=q=>({x:q.x,z:q.z})
const energy=(s,n)=>s.p.energy=min(s.energyMax,max(0,s.p.energy+n))
const shield=(s,n)=>s.p.shield=min(s.shieldMax,s.p.shield+n)
const ahead=(s,x,y,r)=>dist(x,y)<=r&&clear(s,x,y)
const ready=(s,k)=>!(s.rig.cd[k]>s.t)
const once=(s,k,cd)=>{
 if(!ready(s,k))return false
 s.rig.cd[k]=s.t+cd
 return true
}
function announce(s,k,what='',color='#72efd7'){
 const a=s.rig
 a.events[k]=(a.events[k]||0)+1
 if(once(s,'tell'+k,2.1)){
  cue(s,k===a.style?getStyle(k)?.name:what,k===a.style?what:'','#'+(typeof color==='number'?color.toString(16):color.slice(1)),1.28,1)
 }
}
function addPool(s,key,q,r,color,ttl,after=0){
 const a=s.rig
 a[key]={...point(q),r,until:s.t+ttl,after:s.t+after}
 s.fx('wave',q.x,q.z,r,color,{ttl:.36})
}
function guard(s,q,r,n,t,kind=''){
 const arr=s.rig.screens
 if(arr.length>=5)arr.shift()
 arr.push({...point(q),r,n,until:s.t+t,kind})
 s.fx('wave',q.x,q.z,r,0x88ebff)
}
function clearShot(s,v){
 v.time=0
 s.fx('spark',v.x,v.z,.68,0x82e9fc)
 s.rig.erased++
}
function erase(s,p,r,count){
 let n=0
 for(const v of s.bullets)if(!v.friend&&v.time>0&&ahead(s,p,v,r)){
  clearShot(s,v)
  if(++n===count)break
 }
 return n
}
export function intercept(s,v){
 const a=s.rig
 if(!a||!v.time||v.friend)return false
 for(const q of a.screens)if(q.n&&s.t<q.until&&ahead(s,q,v,q.r)){
  clearShot(s,v);q.n--
  if(q.kind==='breakwater'){
   a.api.delayed(s,q,3.8,28,.15,'pulse')
   announce(s,'breakwater','Залп встречен')
  }
  s.fx('wave',q.x,q.z,q.r,0x66eeff)
  return true
 }
 return false
}
function freeze(s,e){
 if(e.boss)e.slow=max(e.slow||0,1.3)
 else e.stun=max(e.stun||0,.9)
 s.fx('shatter',e.x,e.z,.95,0x78edff)
}
function filament(s,p,q,width,dmg,ink,primary){
 if(!clear(s,p,q)||dist(p,q)<.12)return false
 let pierced=false
 const dx=q.x-p.x,dz=q.z-p.z,len=hypot(dx,dz)
 s.fx('beam',p.x,p.z,width*1.6,ink,{X:q.x,Z:q.z,ttl:.23})
 for(const e of s.enemies){
  if(e===primary||e===p||!active(e)||!clear(s,p,e))continue
  const x=e.x-p.x,z=e.z-p.z,t=(x*dx+z*dz)/len
  if(t>=-e.r*.5&&t<=len+e.r*.5&&abs(x*dz-z*dx)<=len*(width+e.r*.65)){
   s.rig.api.damage(s,e,dmg,'wire');pierced=true
  }
 }
 return pierced
}
export function setupRig(s,api){
 const r=s.run
 if(!r.contour||s.peaceful)return
 const style=r.specialty||'',tune=r.honing?.[r.weapon]
 s.rig={style,tune,api,cd:{},events:{},screens:[],meters:0,march:0,erased:0,paints:[],stamps:[],hits:[],pivots:new Map()}
 mountMatter(s,{once,ready,filament,energy,shield,freeze,guard,active,ahead,erase})
}
export function chooseBranch(r,id,mode){
 if(!r||!['map','shop','reward'].includes(r.stage)||!Object.hasOwn(variations,mode)||!reactionReady(r,id))return false
 const q=linked(r).find(v=>v.id===id)
 if(!q)return false
 r.evolutions[id]=mode
 note(r,'Развитие · '+q.name,variations[mode][0]+' выбран до конца экспедиции')
 return true
}
// Shared charge slots are single-use, even if a single hit triggers three
// combinations. A charge cannot feed itself or persist through a door.
export function onLink(s,id){
 const a=s.rig,r=s.run
 if(!a)return
 r.uses[id]=min(9999,(r.uses[id]||0)+1)
 if(r.uses[id]===threshold&&!r.evolutions[id])cue(s,'Связь освоена','Выберите развитие в сборке','#ffcf85',1.64,2)
 const key=r.evolutions[id]
 if(!key||a[key]||!once(s,'branch'+key,3))return
 a[key]=id
 s.fx('wave',s.p.x,s.p.z,1.33,key==='guard'?0x74e5ff:0xfcc879)
 cue(s,variations[key][0],key==='guard'?'Рывок оставит экран':'ПКМ вызовет взрыв','#f6dc9b',1.25,2)
}
export function rigSkill(s,from,native){
 const {rig:a,p,t,has}=s
 if(!a)return
 const {style:k,api}=a
 if(k==='fort'){
  addPool(s,'fort',p,1.78,0x8ffbd7,6)
  announce(s,k,'Отойдите и вернитесь к кругу')
 }else if(k==='plot'){
  a.plotUntil=t+5;a.plot=null
  announce(s,k,'Отметьте цель дальше 5 м')
 }else if(k==='breakwater'){
  p.iframes=1.7;guard(s,p,3.16,4,5,k);announce(s,k,'Четыре перехвата')
 }else if(k==='march'){
  p.iframes=1.8;a.marchUntil=t+4;a.stride=0;a.march=2;announce(s,k,'Двигайтесь для удара')
 }else if(k==='splice'){
  a.start={...from,until:t+2.4};announce(s,k,'Рывок натянет нить')
 }else if(k==='crewman'){
  api.zone(s,p,'ice',5,3.6);a.site=native;announce(s,k,'Узел снабжения')
 }else if(k==='skiff'&&native){
  native.orbit=true;native.carrier=true;native.time=9;a.carrier=native;announce(s,k,'Дрон в строю')
 }else if(k==='string'&&s.lens){
  s.lens.charges=2;announce(s,k,'Ведите луч')
 }
 a.matter?.skill()
 if(has('watch'))addPool(s,'beacon',p,1.12,0xffdc64,6)
 if(has('winch'))a.armed=t+3
 if(has('sheller')){
  if(p.shield>=s.shieldMax)guard(s,p,2.25,2,3)
  else p.wait=max(0,(p.wait||0)-2)
 }
}
export function rigDash(s){
 const {rig:a,p,has,t}=s
 if(!a||s.complete)return
 const {style:k,api}=a
 a.matter?.dash()
 a.dashed=t+1.8
 if(k==='runner'&&a.paints.some(e=>active(e)&&e.brand>t&&clear(s,p,e))&&once(s,'runner',3)){
  for(const e of a.paints)if(active(e)&&e.brand>t&&clear(s,p,e))api.delayed(s,e,2.04,37,.32,'echoHit')
  a.paints=[];announce(s,k,'Метки погашены')
 }
 if(k==='splice'&&a.start?.until>t){
  filament(s,a.start,p,.68,87,0xffaaee);a.start=null;announce(s,k,'Нить сомкнулась')
 }
 if(k==='skiff'&&a.carrier?.time>0&&once(s,'skiff',2)){
  api.delayed(s,a.carrier,2.73,44,.4,'echoHit');announce(s,k,'Заряд сброшен')
 }
 if(has('scrim')&&once(s,'scrim',3))guard(s,p,1.92,1,2.6)
 if(a.moor&&a.moor.until>t&&s.linked.has('port')&&!a.moor.frozen){
  a.moor.frozen=true;api.zone(s,a.moor,'ice',3,3.32);trigger(s,'port')
 }
 if(a.guard){guard(s,p,2.23,2,3);a.guard=null;announce(s,'guard','Заслон установлен')}
 if(has('keel')&&a.meters>=6){
  a.meters=0;erase(s,p,4.35,2);s.fx('wave',p.x,p.z,4.35,0x7afff2)
  if(s.linked.has('tack')){
   api.delayed(s,p,2.61,38,.22,'echoHit')
   a.tack=t+.3;trigger(s,'tack')
  }
 }
}
export function rigDodge(s){
 const a=s.rig
 a?.matter?.dodge()
 if(a?.style==='counter'){
  a.copy=true;announce(s,'counter','ПКМ оставит двойной след')
 }
}
export function rigBreak(s){
 const {rig:a,p}=s
 a?.matter?.broken()
 if(a&&s.run.support==='guard'&&!a.rescue){
  a.rescue=true;shield(s,18);guard(s,p,2.38,3,5);announce(s,'cover','Укрытие · щит +18')
 }
 if(!a||!s.has('cot')||!once(s,'cot',9))return
 addPool(s,'cot',p,2.22,0x66dcf1,4,1.5)
 if(s.linked.has('harbor')){guard(s,p,2.82,3,4);trigger(s,'harbor')}
 announce(s,'cot','Стапель · займите круг')
}
export function rigRes(s){
 const {rig:a,p}=s
 if(!a)return
 a.res=true
 a.matter?.resonance()
 if(s.has('dawn')){
  for(const e of s.enemies)if(active(e)&&ahead(s,p,e,5))freeze(s,e)
  s.fx('wave',p.x,p.z,5,0xa6efff)
 }
 if(s.linked.has('sun'))a.sun=3
}
export function rigFire(s){
 const {rig:a,p}=s
 if(!a)return
 a.matter?.fire()
 beginBurst(s)
 if(a.tune==='zip'&&a.quick)a.aimed=s.shots
 a.quick=false
 if(a.style==='kick'&&p.heavy&&s.enemies.some(e=>active(e)&&ahead(s,p,e,4))&&once(s,'kick',2.6)){
  a.api.zone(s,p,'ice',1.75,2.48);a.recoil=true
 }
}
export function rigAfter(s){
 const {rig:a,p}=s
 if(!a?.recoil)return
 a.recoil=false
 for(let j=0;j<13;j++)a.api.moveAngle(s,p,.2,p.a+PI)
 announce(s,'kick','Отрыв')
}

// Treat a multi-hit blast as a single attack for rhythm and payments.
// An old projectile arriving after a newer one still has its own token.
export function rigImpact(s,e,crit,heavy,shotId){
 const {rig:a,p,t,has}=s
 if(!a)return
 const {style:k,tune,api}=a
 if(k==='runner'){
  e.brand=t+2.8
  if(!a.paints.includes(e)){
   if(a.paints.length===2)a.paints.shift()
   a.paints.push(e)
  }
 }
 if(k==='plot'&&a.plotUntil>t&&dist(p,e)>5){
  a.plotUntil=0;a.plot={...point(p),e,until:t+4}
  announce(s,k,'Сместитесь на 2,5 м')
 }
 if(heavy&&e.notch>t){
  e.notch=0;freeze(s,e)
  if(s.linked.has('snare')&&once(s,'snare',3)){
   api.zone(s,e,'well',1.64,3.8);trigger(s,'snare')
  }
 }else if(!heavy&&has('notch'))e.notch=t+2
 if(has('clock')&&e.lastTick!==shotId){
  e.lastTick=shotId
  e.swings=min(3,(e.swings||0)+1)
  if(e.swings>=3&&once(s,'clock',3)){
   e.swings=0;api.zone(s,e,'ice',2,3.19)
  }
 }
 if(a.stamps.includes(shotId))return
 a.stamps.push(shotId)
 if(a.stamps.length>48)a.stamps.shift()
 const extra=s.linked.has('volley')?burst(s,e,heavy,shotId):0
 if(a.pulse&&heavy){
  a.pulse=null;api.delayed(s,e,2.4,46,.18,'echoHit')
  announce(s,'pulse','Разряд · удар')
 }
 if(k==='counter'&&a.copy&&heavy){
  a.copy=false
  for(const time of [.22,.52])api.delayed(s,e,1.92,36,time,'echoHit')
  announce(s,k,'Две копии')
 }
 if(tune==='zip'&&a.aimed===shotId){
  filament(s,e,p,.54,53,0x80e6ff,e)
  api.delayed(s,e,1.22,19,.14,'pulse');announce(s,tune,'Перемычка')
 }
 if(heavy){
  if(tune==='rip'){
   addPool(s,'rip',p,2,0xffd487,1.4)
   announce(s,tune,'Поперечина · отойдите')
  }
  if(tune==='eddy'&&once(s,'eddy',5)){guard(s,e,2.58,2,3);announce(s,tune,'Тихий берег')}
  if(tune==='turn'&&a.basic>t+.8&&once(s,'turn',3)){
   for(const time of [.16,.42,.68])api.delayed(s,a.prev,1.8,19,time,'pulse')
   announce(s,tune,'Второй виток')
  }
  if(has('moor')&&once(s,'moor',4)){
   addPool(s,'moor',e,1.81,0xa3efca,4)
   a.moor.away=dist(p,e)>1.81
   announce(s,'moor','Причал · войдите в круг')
  }
  if(has('latch')&&p.cd>0&&a.basic>t&&once(s,'latch',2)){
   p.cd=max(0,p.cd-1.2);s.fx('wave',p.x,p.z,1.39,0x85e2ff)
  }
  if(has('winch')&&a.armed>t){
   a.armed=0
   const old=s.drones.find(v=>!v.orbit&&v.time>0)
   if(old){Object.assign(old,point(e));old.cd=min(.21,old.cd)}
   const moved=old||api.device(s,e,4)
   if(moved){
    s.fx('beam',p.x,p.z,.12,0xffcc88,{X:e.x,Z:e.z,ttl:.32})
    if(s.linked.has('radio')){api.zone(s,e,'ice',2.45,3.29);energy(s,12);trigger(s,'radio')}
   }
  }
  if(has('hot')&&p.energy<=30&&once(s,'hot',2)){
   if(!api.chain(s,e,2,27))api.delayed(s,e,1.65,26,.26,'chain')
   if(s.linked.has('arrears')&&p.energy>=6&&p.shield<s.shieldMax&&once(s,'arrears',3)){
    energy(s,-6);shield(s,10);trigger(s,'arrears')
    s.fx('wave',p.x,p.z,1.3,0x81d0ff)
   }
  }
 }else{
  a.basic=t+2;a.prev=point(e)
 }
 if(has('wakepin')&&a.dashed>t&&once(s,'wakepin',2)){
  a.dashed=0;p.dashCd=max(0,p.dashCd-.7)
  s.fx('wave',p.x,p.z,1.48,0xb7d2ff)
 }
 if(has('dry')&&p.shield<=0&&once(s,'dry',3)){
  energy(s,12)
  if(!clinch(s,e))for(const other of s.enemies)if(active(other)&&!other.boss&&ahead(s,p,other,3.7)){
   api.moveAngle(s,other,1.29,angle(p,other))
  }
  s.fx('wave',p.x,p.z,3.7,0xffb875)
 }
 if(a.sun&&p.res){
  api.delayed(s,e,2.01,29,.26,'pulse')
  if(a.sun--===3)trigger(s,'sun')
 }
 if(has('watch')&&ready(s,'watch')){
  const q=s.drones.find(o=>o.time>0&&ahead(s,o,e,5.4))||
    (a.beacon?.until>t&&ahead(s,a.beacon,e,5.4)?a.beacon:null)
  if(q){
   once(s,'watch',1.6)
   s.fx('beam',q.x,q.z,.15,0x8cf5ff,{X:e.x,Z:e.z,ttl:.28})
   api.delayed(s,e,1.25,28,.12,'chain')
  }
 }
 if(has('tuner')){
  if(e.bell>t&&(heavy||crit)){
   e.bell=0;api.delayed(s,e,2.53,43,.27,'pulse')
   if(s.linked.has('pendulum')){
    api.delayed(s,p,3.75,38,.51,'rebound');trigger(s,'pendulum')
   }
  }
  a.hits=a.hits.filter(x=>x+2.6>t)
  a.hits.push(t)
  if(a.hits.length===3){
   a.hits.length=0;e.bell=t+3.6
   s.fx('wave',e.x,e.z,1.17,0xffbf4f);announce(s,'tuner','Метка · ПКМ за 3,6 с')
  }
 }
 return extra+(a.matter?.impact(e,crit,heavy)||0)
}
export function updateRig(s,walked){
 const {rig:a,p,t,has}=s
 if(!a||s.complete)return
 const {api,style:k}=a
 a.matter?.step(walked)
 if(a.screens.length)a.screens=a.screens.filter(q=>q.until>t&&q.n>0)
 if(has('keel'))a.meters=min(6,a.meters+walked)
 if(a.tack&&a.tack<=t){a.tack=0;api.delayed(s,p,2.61,38,.22,'echoHit')}
 if(a.res&&!p.res){
  a.res=false;a.sun=0
  if(has('dusk')){
   const n=erase(s,p,5,3),before=p.shield
   shield(s,max(1,n)*6)
   s.fx('wave',p.x,p.z,5,0xffb05e);announce(s,'dusk','После света · +'+Math.round(p.shield-before)+' щита')
  }
 }
 if(a.march&&a.marchUntil>t){
  a.stride+=walked
  if(a.stride>=3){
   a.stride-=3;a.march--
   api.area(s,p,3.42,57,0,PI*2,.47,'pulse')
   s.fx('wave',p.x,p.z,3.42,0xffbb60)
   announce(s,k,'Шаг · волна')
  }
 }
 if(k==='string'&&s.lens?.well?.time>0&&once(s,'string',.7)){
  filament(s,p,s.lens,.43,34,0x8aeaff);announce(s,k,'Луч натянут')
 }
 if(a.site?.time>0&&ahead(s,p,a.site,3.6)&&once(s,'crewman',2)){
  energy(s,6);s.fx('wave',a.site.x,a.site.z,1.27,0x76ffc6)
 }
 if(a.plot?.until>t&&active(a.plot.e)&&dist(p,a.plot)>=2.5&&ahead(s,p,a.plot.e,21)){
  const e=a.plot.e;a.plot=null
  api.damage(s,e,94,'wire');s.fx('beam',p.x,p.z,.3,0xa3e5ff,{X:e.x,Z:e.z,ttl:.41})
  announce(s,k,'Цель накрыта')
 }
 for(const id of ['moor','fort','cot','rip']){
  const q=a[id]
  if(!q)continue
  if(q.until<=t){a[id]=null;continue}
  const d=dist(q,p)
  if(id==='rip'){
   if(d>=2){
    a.rip=null;api.delayed(s,q,3.51,55,.15,'echoHit');announce(s,id,'Второй круг')
   }
   continue
  }
  if(d>(id==='fort'?3:q.r))q.away=true
  if(id==='moor'&&!q.away)q.stay=d<=q.r&&clear(s,p,q)?q.stay??t:null
  if(d<=q.r&&(q.away||id==='cot'||id==='moor'&&q.stay!=null&&t-q.stay>=.9)&&q.after<=t&&clear(s,p,q)){
   a[id]=null;shield(s,id==='fort'?14:id==='moor'?11:16)
   if(id==='fort')for(const e of s.enemies)if(active(e)&&ahead(s,q,e,4.1))freeze(s,e)
   s.fx('wave',q.x,q.z,id==='fort'?4.1:q.r,0x88ffe6)
   s.sound('shield');announce(s,id,'Щит восстановлен')
  }
 }
}
