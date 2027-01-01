import {queueActions} from './handling.js'
import {onLink} from './systems.js'
import {linked} from '../data/circuits.js'
const {min,max}=Math
export function prepare(s){
 s.links=linked(s.run)
 s.linked=new Set(s.links.map(c=>c.id))
 s.stats={crits:0,quick:0,resonances:0,streak:0,links:{},sources:{},blocked:0,reflected:0,
          directKills:0,combo:0,charge:{},spent:0}
 s.buffer={}
 s.popups=[]
 s.kindTimes={}
 s.kit={used:0,loading:0,cooling:0,boost:false,attempt:false}
 s.ready=s.p.charge>=100
}
export function cue(s,name,details='',color='#7fffe2',life=1.35,priority=0){
 if(s.cue?.until>s.t&&s.cue.priority>priority)return
 s.cue={name,details,color,until:s.t+life,priority}
}
export function trigger(s,id){
 if(s.rig)onLink(s,id)
 const n=s.stats.links[id]=(s.stats.links[id]||0)+1
 if(n===1){
  const c=s.links.find(c=>c.id===id)
  if(c)cue(s,c.name,'Связь активна','#e1b4ff',1.64)
  s.sound('pair')
 }
}
export function charge(s,v,reason='Удар',site=false){
 const p=s.p
 if(p.death||p.charge>=100||v<=0||!site&&(p.res||s.peaceful))return
 const before=p.charge
 p.charge=min(100,before+v*(site?1:(s.has('capacitor')?1.35:1)*(s.role.id==='conduit'?1.25:1)))
 const q=s.stats.charge
 q[reason]=(q[reason]||0)+(p.charge-before)
 if(p.charge>=100){
  s.ready=true;s.sound('ready');cue(s,'Резонанс готов','Шкала заряжена','#ffc477',1.36,3)
  s.fx('wave',p.x,p.z,1.8,0xffcb73)
 }
}
export function combo(s,kind){
 if(s.peaceful||s.complete)return
 const marks=s.kindTimes
 marks[kind]=s.t
 if(s.t<(s.comboCd||0))return
 if(Object.values(marks).filter(t=>s.t-t<3.2).length>=3){
  s.stats.combo++;s.comboCd=s.t+3.2;s.kindTimes={}
  charge(s,12,'Связка');cue(s,'Связка · 3','Три разных приёма','#9deaff')
 }
}
export function streak(s){
 const p=s.p
 if(s.t-(s.recentKill??-100)>2.35)s.chainKills=0
 s.recentKill=s.t;s.chainKills++
 s.stats.streak=max(s.stats.streak,s.chainKills)
 charge(s,8,'Победа')
 if(s.chainKills>=2){
  charge(s,min(8,2*s.chainKills),'Серия')
  if(!p.res&&s.chainKills<=9)cue(s,'Серия ×'+s.chainKills,'Быстрые устранения','#ffd08f',.94)
 }
}
export const remember=queueActions
export function addNumber(s,e,dmg,mode,crit=false){
 if(dmg<.01)return
 if(mode==='direct'&&(!s.lastMark||s.lastMark.at!==s.t||crit))s.lastMark={crit,at:s.t}
 // Batch rapid fire on the same actor without turning ordinary hits into criticals.
 let n=s.popups.find(q=>q.owner===e&&s.t-q.start<(mode==='direct'?.19:.43)&&q.primary===(mode==='direct')&&q.crit===crit)
 if(n){
  n.amount+=dmg;n.crit ||=crit;n.until=s.t+.55
  n.x=e.x;n.z=e.z
  return
 }
 const primary=mode==='direct'
 if(s.popups.length>=10){
   const old=s.popups.findIndex(q=>!q.crit&&!q.primary)
   if(old===-1&&!primary)return
   s.popups.splice(max(0,old),1)
 }
 s.popups.push({owner:e,amount:dmg,x:e.x,z:e.z,height:e.boss?3.7:1.04+e.r*1.52,crit,mode,primary,start:s.t,until:s.t+.58})
}
export function reload(s,dt){
 const k=s.kit,w=s.weapon,b=s.buffer
 if(!w.cell||s.peaceful||s.complete)return
 const pressed=b.reload>=s.t
 if(pressed)delete b.reload
 k.cooling=max(0,k.cooling-dt)
 if(k.loading>0){
  // Judge the tap at the visible magazine position, before this tick
  // advances the needle across the end of the highlighted window.
  const shown=1-k.loading/w.reload
  k.loading=max(0,k.loading-dt)
  const progress=s.run.edition>=9?shown:1-k.loading/w.reload
  if(pressed&&!k.attempt&&progress<1){
   k.attempt=true
   if(progress>=.42&&progress<=.7){
    k.boost=true;k.loading=0;s.stats.quick++;if(s.rig)s.rig.quick=true
    k.reserve=w.id==='plasma'?min(.6,k.used/w.cell*.72):0
    s.sound('focus');cue(s,'Точный сброс',w.id==='rifle'?'До 2 целей · +35%':w.id==='plasma'?'Жар для ПКМ · +35%':'Узкая осыпь · +35%','#87ffe0',1.1,1)
    if(k.used>=w.cell*.5)charge(s,6,'Сброс')
   }else cue(s,'Сброс','Нажмите в светлой зоне','#ffc783',.65)
  }
  if(!k.loading){k.used=0;s.sound('latched')}
 }else if(k.used>0&&(pressed||k.used>=w.cell)){
  k.loading=w.reload;k.attempt=false;s.sound('load')
 }else if(w.id==='plasma'&&!k.cooling){
  k.used=max(0,k.used-dt*7.5)
 }
}
export function spend(s){
 const {kit:k,weapon:w,p}=s
 if(!w.cell)return
 p.packed=k.boost&&w.id==='scatter'
 p.piercingLoad=k.boost&&w.id==='rifle'
 p.heat=max(k.used/w.cell,w.id==='plasma'&&p.heavy&&k.boost?k.reserve||0:0)
 if(k.boost){k.boost=false;p.strength*=1.35}
 k.reserve=0
 if(w.id==='plasma'&&p.heavy)k.used=0
 else k.used=min(w.cell,k.used+(p.heavy&&w.id==='rifle'?3:1))
 k.cooling=.36
}
