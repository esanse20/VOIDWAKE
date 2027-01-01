import {sequences,pitch,depositTitle,depositRows,keyCode} from '../data/depots.js'
import {hasFlag} from '../data/expedition.js'
import {adjust,note} from './contour.js'
import {random} from './map.js'

export const ready=s=>s.run.contour&&!s.run.roam&&!s.run.sandbox&&!s.run.legacyRoute&&s.world
const booked=s=>s.run.contour?.vaults?.includes(s.sector)
export function scanThread(s,q){
 if(!ready(s)||booked(s))return ''
 const d=s.discovery,r=s.run
 if(!r.contour.chain&&!d.thread){
  const tone=Math.floor(3*random([r.seed,r.sector,r.depth,'capsule'])())
  d.thread={at:r.cleared,tone,from:q.name}
  return 'Частота '+pitch(tone)+'. За мостом другого отсека есть приёмник. Наступите на две пластины по порядку.'
 }
 return threadHelp(s)
}
export function threadHelp(s){
 if(!ready(s)||booked(s))return ''
 const c=s.run.contour,room=s.world.depot
 if(room){
  if(room.taken)return 'Отсек опустел. Обратный лифт у записи смены.'
  if(room.open)return 'Узел разблокирован. Выберите один из двух терминалов в дальней комнате.'
  return 'Пластины '+keyCode(room.tone)+' в комнате за записью. Пройдите по двум знакам в этом порядке.'
 }
 if(c.chain&&!s.world.sites.some(q=>q.kind==='cache'))return 'Частота записана. Ищите приёмник в другом отсеке.'
 if(c.chain)return 'Сейф ведёт к мосту. За записью смены наступите на знаки '+keyCode(c.chain.tone)+' по порядку.'
 if(s.discovery.thread)return 'Частота '+pitch(s.discovery.thread.tone)+'. Проверьте крыло за мостом в другом отсеке.'
 return ''
}
export function wireThread(s){
 const r=s.run,w=s.world,c=r.contour
 if(!ready(s)||booked(s)||!c.chain||c.chain.at>=r.cleared)return
 w.thread=c.chain.tone
}
export function bypass(s){
 if(!ready(s))return
 const r=s.run,c=r.contour
 if(r.edition>=7&&c.grid===2)return ['Полное питание · бесплатно',{}]
 if(hasFlag(r,'sender'))return ['Почтовый допуск',{}]
 if(r.role==='engineer'&&s.p.energy>=28)return ['Устройство · −28 энергии',{energy:28}]
 if(c.cells>0)return ['Открыть за 1 ячейку',{cells:-1}]
 if(c.keys>0)return ['Открыть за 1 ключ',{keys:-1}]
}
export function canOpen(s,q){
 const pick=bypass(s)
 if(!pick)return false
 if(!s.confirmLock||s.t>s.confirmLock){
  s.confirmLock=s.t+4.5
  return false
 }
 s.discovery.unlock=pick
 if(pick[1].energy)s.p.energy-=pick[1].energy
 q.locked=false;s.confirmLock=null
 return true
}
export function extendDepot(w,sector,end,add,site){
 if(!Number.isInteger(w.thread))return
 const di=sector===3?1:0,dj=1-di
 const panel=(d,style)=>{
  const t=add(end.i*w.mirror+di*d,end.j+dj*d,end.y,style,4,true)
  Object.assign(t,{zone:depositTitle(sector),annex:true,seen:true,locker:true})
  return t
 }
 const a=panel(1,'room'),b=panel(2,'secret')
 // Rotate the service corridor in the foundry and reflect it with the deck.
 const offset=(u,v)=>[(u*dj+v*di),v*dj-u*di]
 const pads=[[-1.69,-.85],[.1,1.53],[1.69,-.85]].map(([u,v],i)=>{
  const [dx,dz]=offset(u,v)
  return {x:a.x+dx*w.mirror,z:a.z+dz,n:i+1}
 })
 const panels=depositRows(sector).map(([name,effect],j)=>{
  const q=site(b,'supply',name,...offset(j?1.82:-1.82,.57))
  return Object.assign(q,{depot:j+1,effect})
 })
 w.depot={tone:w.thread,sequence:sequences[w.thread],pads,panels,progress:0,last:0,open:false,taken:false}
}
export function advancePad(s){
 const u=s.world?.depot
 if(!u||u.open||s.lift)return
 const p=s.p
 const pad=u.pads.find(q=>(q.x-p.x)**2+(q.z-p.z)**2<=.89*.89)
 if(!pad){u.last=0;return}
 if(pad.n===u.last)return
 u.last=pad.n
 const ok=u.sequence[u.progress]===pad.n
 u.progress=ok?u.progress+1:Number(u.sequence[0]===pad.n)
 u.open=u.progress===2
 s.notice=u.open?'Обе пластины приняты · выберите один терминал':
  (ok?'Есть контакт · дальше '+u.sequence[1]:'Ответ не совпал · '+keyCode(u.tone))
 s.until=s.t+2.35;s.sound(ok?'reward':'warn')
 s.fx('wave',pad.x,pad.z,1.6,ok?0x6dffe5:0xff9a62)
}
export function panelPrompt(s,q){
 const u=s.world.depot
 if(!u.open)return 'Приёмник · пластины '+keyCode(u.tone)
 const a=q.effect,desc=[]
 if(a.flag)desc.push(a.flag==='seam'?'допуск':'второй заказ')
 for(const [k,v]of Object.entries({hp:'зд.',grid:'сеть',spores:'споры',cells:'яч.',charge:'рез.',parts:'дет.',data:'дан.'})){
  if(a[k])desc.push((a[k]>0?'+':'')+a[k]+' '+v)
 }
 if(a.shelter)desc.push('убежище')
 return q.name+' · '+desc.join(', ')+' · 1 из 2'
}
export function takePanel(s,q){
 const u=s.world.depot
 if(u.taken)return false
 s.until=s.t+3.4
 if(!u.open){
  s.notice=threadHelp(s);s.sound('warn')
  return true
 }
 u.taken=true
 for(const x of u.panels)x.used=true
 const d=s.discovery
 d.secrets++;d.depot=q
 s.notice=q.name+' · пропуск и ключ при выходе'
 s.readout='Схема готова. Обходы на развилках больше не требуют оплаты. Ключ подойдёт к архиву Часового.'
 s.readUntil=s.t+6;s.sound('reward')
 s.fx('wave',q.x,q.z,3,0xffcb71)
 return true
}
export function settleThread(s){
 const d=s.discovery,r=s.run,c=r.contour
 if(!c||r.roam)return
 if(d.unlock){
  const [why,effect]=d.unlock
  if(effect.cells||effect.keys)adjust(r,'Сейф без реле',effect)
  else note(r,'Сейф без реле',why)
  c.breaches++
 }
 if(d.thread&&!c.chain){
  c.chain=d.thread
  note(r,d.thread.from,'Частота '+pitch(c.chain.tone)+'. Нужен мост другого отсека.')
 }
 if(!d.depot||booked(s))return
 c.found++;c.chain=null;c.vaults.push(s.sector)
 adjust(r,depositTitle(s.sector),{flag:'charted',keys:1,memo:'Обходы открыты'})
 const fx={...d.depot.effect}
 // Player HP and charge are copied from the room AFTER banking.
 if(fx.hp){fx.hp=Math.min(fx.hp,s.max-s.p.hp);s.p.hp+=fx.hp;delete fx.hp}
 if(fx.charge){s.p.charge=Math.min(s.p.charge+fx.charge,100);delete fx.charge}
 adjust(r,d.depot.name,fx)
 note(r,depositTitle(s.sector),'Принято решение «'+d.depot.name+'». Вторая панель отключена.')
}
