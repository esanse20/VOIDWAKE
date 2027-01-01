// Changes to a node are provisional until its terminal / exit is used.
// Re-entering from an autosave never duplicates income.
import {bankTrace,clue7,findTrace} from './traces7.js'
import {payDuty8} from './duty8.js'
import {bypass,canOpen,panelPrompt,takePanel,scanThread,threadHelp,wireThread,settleThread,advancePad} from './depots.js'
import {partition,present,localize} from './compartments.js'
import {walking} from './walking.js'
import {charge,combo} from './rhythm.js'
import {dist} from './room.js'
const around=[[1,0],[0,1],[-1,0],[0,-1]]
export function observe(s){
 const w=s.world
 if(!w)return
 if(w.complex)localize(s)
 if(w.depot)advancePad(s)
 if(w.trace)findTrace(s)
 const p=s.p,t=w.tileAt(p.x,p.z)
 if(!t||s.here===t)return
 const before=s.here
 s.here=t
 if(!t.visited){
  if(t.hidden&&!w.discovered){
    w.discovered=true;s.sound('reward')
    s.notice='Обнаружена потайная зона';s.until=s.t+2
  }
  t.seen=t.visited=true
  w.visits=(w.visits||0)+1
  const queue=[[t,0]]
  const set=new Set([t])
  for(const [a,d] of queue){
   for(const [i,j] of around){
    const b=w.tileAt(a.x+i*6,a.z+j*6)
    if(!b||set.has(b)||!w.adjacent(a,b))continue
    if(b.hidden&&!t.hidden)continue
    b.seen=true;set.add(b)
    if(d<1)queue.push([b,d+1])
   }
  }
 }
 if(!before||t.cell!==before.cell||t.zone!==before.zone){s.place=t.cell?.title||t.zone;s.arrival=s.t}
}
export const radius=1.8
// The same activation distance drives the prompt and the action.
export const actionRange=(s,secret=false)=>secret?1.9:s.complete?2.38:s.kind==='vault'?2.05:s.peaceful?2.27:1.85
export function nearSite(s){
 if(!s.world||s.leaving)return
 return s.world.sites.find(q=>!q.used&&present(s,q)&&dist(q,s.p)<=radius)
}
export function prompt(s,q){
 if(q.depot)return panelPrompt(s,q)
 switch(q.kind){
  case 'echo':return 'Принять сигнал смены'
  case 'cache':{
   if(!q.locked)return 'Вскрыть тайник'
   const x=bypass(s)
   return x?(s.t<s.confirmLock?'Подтвердить · '+x[0]:'Реле бесплатно · '+x[0]):'Сейф • включите реле'
  }
  case 'med':if(q.rescued)return s.p.hp<s.max?'Помощь спасённых · до 38 зд.':'Помощь спасённых · 3 детали'
   return s.p.hp<s.max?'Применить аптечку':'Забрать аптечку на детали'
  case 'beacon':return 'Сканировать палубы'
  case 'record':return 'Прочитать запись'
  case 'relay':return 'Подать питание'+(['clear','precision'].includes(s.task)&&s.wave<s.waves&&!s.complete?' и сорвать подкрепление':'')
  case 'lift':return (q.express?'Вернуться к выходу':'Фазовый лифт')+'   /   '+s.world.tileAt(q.to.x,q.to.z).zone
  default:return 'Забрать припасы'
 }
}
export function useSite(s,input){
 const w=s.world
 if(!w)return false
 const p=s.p
 if(!input.use){s.pressed=false;return false}
 if(s.pressed)return false
 const q=nearSite(s)
 if(!q||p.interact>0||p.dash)return false
 if(s.items.some(o=>!o.used&&o!==s.target&&o.kind!=='destroy'&&dist(o,p)<1.85&&dist(o,p)<dist(q,p)))return false
 s.pressed=true
 const gain=s.discovery
 let message=''
 p.interact=.4
 if(q.kind==='lift'){
   s.lift={time:.76,to:q.to};s.sound('lift')
   s.fx('wave',q.x,q.z,3,0x68d8ff)
   return true
 }
 if(q.depot)return takePanel(s,q)
 if(q.kind==='cache'&&q.locked&&!canOpen(s,q)){
   s.notice=s.confirmLock?'Повторите действие для обхода · '+bypass(s)[0]:'Нет питания • реле в зоне «'+w.tileAt(w.lanes[0].x,w.lanes[0].z).zone+'»';s.until=s.t+3.4
   w.sites.filter(a=>a.kind==='relay').forEach(a=>w.tileAt(a.x,a.z).seen=true)
   s.sound('warn');return true
 }
 q.used=true
 if(q.kind==='beacon'){
   for(const t of w.tiles)if(!t.hidden)t.seen=true
   w.scanned=true
   message='Схема получена   /   '+(s.mapKey||'M')+' • проложить маршрут'
 }else if(q.kind==='echo'){
   gain.log.push([q.name,q.text]);gain.data+=2;gain.secrets++
   w.sites.push(w.express);w.exit.seen=true
   s.readout=q.text;s.readUntil=s.t+9
   message='Сигнал смены   /   +2 ед. данных   /   открыт обратный лифт'
 }else if(q.kind==='record'){
   gain.log.push([s.here.zone,q.text]);gain.data++
   message='Запись сохранена   /   +1 ед. данных   /   '+(s.mapKey||'M')+' • прочитать'
   s.readout=q.text;s.readUntil=s.t+6
 }else if(q.kind==='cache'){
   gain.credits+=34;gain.secrets++
   wireThread(s);w.deploy()
   if(w.depot)for(const panel of w.depot.panels)s.obstacles.push({x:panel.x,z:panel.z,r:.48,fixture:true})
   s.obstacles.push({x:w.echo.x,z:w.echo.z,r:.57,fixture:true})
   if(w.complex){partition(w,s.run);w.complex.hero=s.p}
   Object.assign(s,walking(w,s.obstacles))
   s.readout=threadHelp(s)||'Выдвинут служебный мост. За ним — «'+w.echo.name+'». Следуйте за золотыми огнями или откройте карту.'
   s.readUntil=s.t+6
   const boost=Math.min(100-p.charge,34)
   charge(s,boost,'Тайник',true)
   combo(s,'room')
   const bonus=Math.round(boost)
   message='Тайник смены   /   +34 кр.   /   '+(bonus?'+'+bonus+'% резонанса':'Шкала заполнена')
 }else if(q.kind==='relay'){
   const v=w.sites.find(a=>a.kind==='cache')
   if(!v){s.notice='Линия уже разгружена';s.until=s.t+2;return true}
   v.locked=false;v.name='Открытый сейф'
   if(!w.complex||!w.tileAt(v.x,v.z).hidden)w.tileAt(v.x,v.z).seen=true
   const cut=['clear','precision'].includes(s.task)&&s.wave<s.waves
   if(cut)s.waves--
   if(!s.complete&&!s.peaceful){charge(s,14,'Реле');combo(s,'room')}
   message='Сейф открыт'+(cut?'   /   отменена одна волна':'   /   ищите фиолетовый свет')
 }else if(q.kind==='med'&&p.hp<s.max){
   const hp=Math.min(s.max-p.hp,q.rescued?38:28)
   p.hp+=hp;message='Здоровье   +'+Math.ceil(hp)
 }else{
   gain.parts+=q.rescued?3:2;message=q.rescued?'Помощь спасённых   /   +3 детали':'Ремкомплект   /   +2 детали'
 }
 if(['record','beacon','relay','echo'].includes(q.kind)){
  const clue=scanThread(s,q)
  if(clue){
   if(q.text){message+=' · частота на карте';s.readUntil=s.t+6}
   else {s.readout=clue;s.readUntil=s.t+6}
  }
 }
 clue7(s,q)
 const circuit=['beacon','relay','med'].includes(q.kind)
 s.sound(circuit?'active':'reward',q);s.fx('wave',q.x,q.z,2.4,circuit?0x79ffcc:q.text?0x87ceff:0xffbc69)
 s.notice=message;s.until=s.t+2.7
 return true
}
export function travel(s,dt){
 const l=s.lift
 if(!l)return false
 l.time-=dt
 if(l.time<=.38&&!l.moved){
  const p=s.p
  p.x=l.to.x;p.z=l.to.z;p.vx=p.vz=0;p.iframes=Math.max(p.iframes,.72)
  l.moved=true;s.resetCamera=true;observe(s)
  s.fx('wave',p.x,p.z,2.8,0x75d4ff)
 }
 if(l.time<=0){s.lift=null;s.p.interact=.42;s.sound('active')}
 return true
}
export function bank(s){
 const d=s.discovery,r=s.run
 if(!d||d.banked||s.done==='death')return
 d.banked=true
 const fee=s.world?.supply
 if(fee&&s.done==='reward'){d.credits+=fee.credits;d.parts+=fee.parts}
 settleThread(s)
 bankTrace(s)
 r.credits+=d.credits;r.parts+=d.parts;r.research+=d.data;r.secrets+=d.secrets
 r.log.push(...d.log)
 if(s.done==='terminal')payDuty8(r)
 if(s.peaceful)r.hp=s.p.hp,r.charge=s.p.charge
}
