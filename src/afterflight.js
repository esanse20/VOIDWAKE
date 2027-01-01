import {clean,num,clock} from './components.js'
import {dutyReport8} from './dutyUi8.js'
import {duties,protocols,gridNames,sporeNames,shelters} from '../data/expedition.js'
import {formations,mutations,trials} from '../data/threats.js'
import {getStyle,variations,tuneFor} from '../data/styles.js'
import {by,weapons} from '../data/gear.js'
import {circuits} from '../data/circuits.js'
import {missions} from '../data/missions.js'
import {types} from '../data/world.js'

// Only stable ids and rounded values leave the room. No enemy, RNG, scene or
// input state is persisted. A replay is not required for this explanation.
export function lastRoom(s){
 const {run:r,p}=s,n=r.node
 if(!r.contour||r.stage!=='death'||!n||r.source==='Прервано вручную')return
 return {risk:!!r.risk,support:r.support,kind:n.kind,formation:n.formation||'',mutation:n.mutation||'',
  trial:n.trial||'',charge:Math.floor(p.charge),dashWait:Math.ceil(p.dashCd*10),
  skillWait:Math.ceil(p.cd*10),energy:Math.floor(p.energy),time:s.harm?.at(-1)?.t??Math.floor(s.t),
  wave:s.wave||0,perfect:s.perfect||0}
}
export const modeName=d=>d.mode==='abyss'?'Бездна · '+d.protocols.length:d.daily?'Испытание дня':d.contour?'Экспедиция':'Архив'
const row=(k,x)=>'<div class="recLine">'+clean(k)+'<b>'+clean(x)+'</b></div>'
const article=(label,content)=>'<article><small>'+label+'</small><div class="scroll expeditionReport" tabindex="0">'+content+'</div></article>'
const item=(title,text,css='')=>'<div class="reportDatum '+css+'"><strong>'+clean(title)+'</strong><p>'+clean(text)+'</p></div>'
const wait=t=>t?(t/10).toFixed(1)+' с':'готов'
function aftermath(d){
 const q=d.endState
 if(!q)return ''
 const shield=q.support==='raid'?'Прорыв добавил двух врагов.':q.support==='guard'?'Куплен запасной экран на первое пробитие.':''
 const ability=q.skillWait?wait(q.skillWait):q.energy<28?'не хватало энергии':'готов'
 const status=q.charge>=100?'Заряд не израсходован. Резонанс можно было включить до опасного залпа.':q.dashWait?
  'Рывок восстанавливался. Для следующего удара оставьте путь к укрытию.':'В момент удара рывок был доступен. Тренировка «Точный рывок» есть в меню практики.'
 const extra=q.trial?trials[q.trial]:q.formation?formations[q.formation]:q.mutation?mutations[q.mutation]:null
 return item('Отсек '+num(d.cleared+1)+' · '+types[q.kind][0],clock(q.time)+' · рывок '+wait(q.dashWait)+' · навык '+ability,'failed')+
  (q.risk?item('Усиленная охрана',q.wave>0?'Вы согласились на двух элитных противников в последней волне.':'Выбран рискованный бой.'):'')+
  (shield?item('Условия дуэли',shield):'')+item('Резонанс · '+q.charge+'%',status)+(extra?item(extra.name,extra.hint):'')
}
function itinerary(d){
 const c=d.contour
 const rows=c.track.slice().reverse().map(q=>{
  const label=q.trial?trials[q.trial].name:q.label
  const notes=[q.failed?'Задача сорвана':({safe:'Защита',bold:'Риск',shortcut:'Обход'})[q.branch],q.hp+' ОЗ',q.credits+' кр.',q.reason].filter(Boolean)
  return item(num(q.sector*8+q.depth+1)+' · '+label,notes.join(' · '),q.failed?'failed':'')
 }).join('')
 return aftermath(d)+rows||'<p>Завершённых отсеков нет.</p>'
}
function figures(d){
 const a=d.accounts,c=d.contour,order=[['earned','Получено сверх старта'],['spent','Расходы'],['market','Покупки и события'],['medical','Лечение'],['workbench','Оружие и заказы'],['grid','Питание'],['repurpose','Переплавка'],['stocks','Передачи и дуэли']]
 const totals=(d.dutyStart8?row('Контракт прошлого рейса','+'+d.dutyStart8+' кр. на старт'):'')+order.map(([k,label])=>row(label,a[k]+' кр.')).join('')
 const circuitsUsed=Object.entries(d.evolutions).map(([id,path])=>item(by(circuits,id).name,variations[path][0])).join('')
 const tuned=Object.keys(d.honing).map(id=>item(by(weapons,id).name,tuneFor(id).name)).join('')
 return row('Остаток',d.credits+' кр.')+totals+row('Разобрано',a.scrapped)+row('Тайные комнаты',c.found)+row('Рискованные пути',c.bold)+row('Короткие пути',c.crossed)+row('Провалы задач',c.fails)+Object.entries(c.jobs).map(([k,v])=>row(missions[k].name,v.won+' / '+(v.won+v.lost))).join('')+circuitsUsed+tuned
}
export const dutyResult=(count,target)=>count>target?count+' · цель '+target:count+' / '+target
export function conclusion(d,v){
 const c=d.contour,goal=duties[d.contract]
 const record=d.protocols.length&&v.catalog?.records?.[d.protocols.slice().sort().join('+')]
 const data=(goal?item(goal.name+' · '+dutyResult(d.progress,goal.target),d.fulfilled?'Контракт закрыт · +'+goal.gain+' данных'+dutyReport8(d):goal.desc,d.fulfilled?'met':''):'')+
  item(getStyle(d.specialty)?.name||'Базовый стиль',d.protocols.length?d.protocols.map(id=>protocols[id].name).join(' · '):'Без дополнительных протоколов')+
  (record?row('Побед с этими условиями',record.wins+' / '+record.attempts)+row('Лучший путь',record.best+' / 40'):'')+
  item('Контур · сеть '+gridNames[c.grid+2],'Споры · '+sporeNames[c.spores]+'. Убежище · '+shelters[c.shelter+1]+'. Осталось ячеек '+c.cells+', ключей '+c.keys+'.')+
  c.changes.slice().reverse().map(([at,title,details])=>item(num(Math.min(40,at+1))+' · '+title,details)).join('')
 return '<div class="readings causal">'+article(d.endState?'Последний бой и путь':'Маршрут от конца к началу',itinerary(d))+article(modeName(d)+' / решения',data)+article('Экономика и результат',figures(d))+'</div>'
}
