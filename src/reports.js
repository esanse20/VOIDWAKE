import {changes7,summary7} from './flightLog7.js'
import {entry,payoff,payBar} from './academyUi.js'
import {modeName,conclusion} from './afterflight.js'
import {endings} from '../data/transmissions.js'
import {clean,num,clock,btn,primary,link,head,art,section,foot,slot,artGun,helmet,fullFrame} from './components.js'
import {roles,weapons,modules,by} from '../data/gear.js'
import {circuits} from '../data/circuits.js'
import {medals,sectors} from '../data/world.js'
import {coating} from '../data/coatings.js'
import {feats,techniques,contracts} from '../data/perks.js'
import {dangerKind} from './intents.js'
import {ico} from './icons.js'

const interrupted=d=>d.source==='Прервано вручную'
const latest=d=>d.harm?.at(-1)
const number=n=>Number.isFinite(n)?Math.round(n).toLocaleString('ru-RU'):'—'
const kind=id=>Object.hasOwn(dangerKind,id)?dangerKind[id]:'Удар'
function advice(d){
 const q=latest(d)
 if(interrupted(d))return 'Связь закрыта с консоли костюма. Полученные данные переданы в ангар.'
 if(!q||q.name!==d.source)return 'В ангаре можно отработать бой со стражем на полигоне. Снаряжение там можно менять свободно.'
 if(q.name==='Сбой стабилизатора')return q.kind==='ring'?'Второй импульс бьёт по кольцу. Сделайте рывок через розовый обод в момент вспышки.':'Сбой отмечает точку впереди вас. Смените направление, когда появится розовый круг.'
 if(q.kind==='line'&&q.name==='Смотритель карантина')return 'Пройдите рывком сквозь луч в момент вспышки. Луч вернётся в реактор Смотрителя и откроет ядро.'
 if(q.name==='Фарфоровый краб')return 'Отступите перед ударом панциря. На две секунды после атаки краб открывает ядро.'
 return ({
  line:'Красная полоса отмечает весь путь луча. Шагните поперёк линии или пройдите рывком в момент вспышки.',
  ring:'Кольцо бьёт только по ободу. К его центру можно шагнуть даже без рывка.',
  cone:'Враг бьёт по сектору перед собой. Обойдите его со спины, пока он готовит удар.',
  circle:'Выйдите за отмеченный круг до вспышки. Если путь перекрыт, оставьте рывок на момент удара.',
  bullet:'Точки показывают направление залпа. Двигайтесь поперёк их линии или спрячьтесь за колонной.'
 })[q.kind]||'В момент удара рывок защищает от урона. За точное уклонение вы получите заряд резонанса.'
}
const flightMode=d=>d.mode||(d.daily?'daily':'normal')
const flightResult=d=>d.win?'win':interrupted(d)?'retired':'lost'
export function matches(d,c){
 return (!c.filter||c.filter==='all'||flightMode(d)===c.filter)&&
  (!c.logRole||d.role===c.logRole)&&(!c.logResult||flightResult(d)===c.logResult)&&
  (!c.logLevel||String(d.difficulty)===c.logLevel)
}
function narrow(v,c,total){
 const menu=(key,label,any,choices)=>`<label>${label}<select data-query="${key}"><option value="">${any}</option>${choices.map(([id,text])=>`<option value="${id}" ${String(id)===c[key]?'selected':''}>${text}</option>`).join('')}</select></label>`
 const used=(c.filter&&c.filter!=='all')||c.logRole||c.logResult||c.logLevel
 const options=roles.map(q=>[q.id,q.name])
 const results=[['win','Победа'],['lost','Поражение'],['retired','Прервано вручную']]
 const levels=Array.from({length:11},(_,i)=>[i,'Уровень '+i])
 return `<div class="history7">${menu('logRole','Класс','Все костюмы',options)}${menu('logResult','Итог','Все результаты',results)}${menu('logLevel','Сложность','Все уровни',levels)}<b role="status">${total} / ${v.history.length}</b>${btn('resetLog','Сбросить','',!used)}</div>`
}
export function history({v,c={}}){
 const selected=c.filter||'all'
 const mode=flightMode
 const filters=v.history.length?['all','normal','daily','abyss'].map((id,j)=>{
  const k=v.history.filter(d=>id==='all'||mode(d)===id).length
  return btn('results:'+id,['Все','Рейсы','День','Бездна'][j]+' · '+k,id===selected?'pick':'',!k)
 }).join(''):''
 const top=head('Экспедиции &nbsp; / &nbsp; '+v.total+' &nbsp; • &nbsp; Победы &nbsp; / &nbsp; '+v.wins,'История',filters+link('merits','target','Допуски'))
 const list=v.history.map((d,i)=>!matches(d,c)?'':`<article class="entry ${d.win?'success':''}">
  <div class="historyMask">${helmet(d.role)}</div>
  <div><small>${clean(d.date)} · Ур. ${d.difficulty}</small><strong>${by(roles,d.role).name}</strong><p>${by(weapons,d.weapon).name}</p></div>
  <div><small>${modeName(d)} · ${sectors[d.sector][0]}</small><strong>${d.win?'Победа':interrupted(d)?'Прервано вручную':'Поражение'+(d.source?' · '+clean(d.source):'')}</strong><p>${clean(d.seed)}</p></div>
  <div>${ico('clock',18)} ${clock(d.time)}<p>Путь &nbsp; ${d.cleared} / 40</p><div class="logRail" style="--pct:${(d.cleared||0)*2.5}%"></div></div>
  <b>+${d.gain} ${ico('data',21)}</b>${btn('inspect:'+i,'Разбор')}${btn('again:'+i,'Повторить')}</article>`).join('')
 if(v.history.length){
  const count=v.history.filter(d=>matches(d,c)).length
  return section(top,narrow(v,c,count)+(list?`<div class="logList scroll">${list}</div>`:
    `<div class="empty7">${ico('flightLog',48)}<h2>Нет таких вылетов</h2><p>Измените класс, итог или сложность. Поиск идёт по последним ${v.history.length} записям.</p>${primary('resetLog','Показать всё')}</div>`))
 }
 return section(top,`<div class="blankLog">${ico('clock',53)}<h2>Бортовой журнал пуст</h2><p>Здесь сохранятся последние 60 экспедиций. Вы сможете разобрать бой и повторить маршрут по коду.</p>${primary(v.run?'resume':'new',v.run?'Продолжить':'Начать экспедицию')}</div>`)
}
// The rail shows progress only. The new decisions panel uses actual visited rooms.
// A recording from 3.0 has no edge history. Do not invent branches from its seed.
function routeTrace(d){
 const passed=Math.max(0,Math.min(40,d.cleared||0))
 return `<div class="routeTrace" aria-label="Пройдено отсеков ${passed} из 40">${sectors.map(([name],i)=>{
    const score=Math.max(0,Math.min(8,passed-i*8))
    return `<div title="${name} · ${score} / 8" class="${i===d.sector?'current':''}"><span>${num(i+1)}</span>${Array.from({length:8},(_,j)=>`<i class="${j<score?'complete':!d.win&&i*8+j===passed?'stopped':''}"></i>`).join('')}</div>`
 }).join('')}</div>`
}
const meterRows=(items,unit)=>items.map(([name,value],j)=>`<div class="measure"><span>${clean(name)}</span><b>${number(value)}${unit}</b>
 <i style="--width:${100*value/(items[0][1]||1)}%"></i></div>`).join('')
function results(d){
 const s=d.stats
 if(!s)return '<p>Подробные измерения доступны начиная с версии 3.0.</p>'
 const table=[
 ['Оружие',['direct','blast']],['Навык и рывок',['skill','dash']],['Спутники и турели',['device','piercingDevice']],
 ['Ожог и яд',['poison','burn']],['Дуги и поля',['chain','field']],['Ответ стражу',['overload','breach']],
 ['Отражение и волны',['return','pulse']],['Взрывы и эхо',['echo','delay','icebreak','thermal','echoHit']]
 ]
 const src=table.map(([name,ids])=>[name,ids.reduce((sum,id)=>sum+(s.sources[id]||0),0)])
 const ranked=a=>a.filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])
 const barChart=(name,rows)=>`<article><small>${name}</small><div class="chart scroll">${meterRows(ranked(rows),'')||'<p>Нет попаданий</p>'}</div></article>`
 const lines=[
  ['Точные уклонения',s.perfect],['Рекорд серии',s.streak],['Связки приёмов',s.combo],['Точные сбросы',s.quick],
  ['Отражённые лучи',s.counters],['Разломы брони',s.ruptures],['Активации резонанса',s.resonances],['Поглощено щитом',s.blocked],['Критические попадания',s.crits],['Залпы в цель',number(s.hits)+' / '+number(s.shots)]
 ]
 if(s.absorbed)lines.splice(5,0,['Поймано снарядов',s.absorbed])
 return `<div class="readings">${barChart('Источники урона',src)}${barChart('Заряд резонанса',Object.entries(s.charge))}
 <article><small>Манёвры и защита</small>${lines.map(([k,n])=>`<div class="recLine">${k}<b>${typeof n==='number'?number(n):n}</b></div>`).join('')}</article></div>`
}
function kit(d){
 const reserve=d.cargo||[]
 const cards=ids=>ids.map(id=>slot(by(modules,id),'','',true)).join('')
 return `<div class="debriefKit scroll"><small>В костюме · ${d.mods.length}</small><div class="slots">${cards(d.mods)||'<p>Без артефактов</p>'}</div>
 ${reserve.length?`<small>Резерв · ${reserve.length}</small><div class="slots">${cards(reserve)}</div>`:''}</div>`
}
function summary(d){
 const gun=by(weapons,d.weapon),s=d.stats
 const active=Object.entries(s?.links||{}).sort((a,b)=>b[1]-a[1])
 const earned=(d.milestones||[]).map(id=>by(feats,id))
 const fail=!d.win&&!interrupted(d)
 const hints=[d.contour?modeName(d):'',d.tech?techniques[d.role][0]:'',Object.hasOwn(contracts,d.pact)?contracts[d.pact][0]:''].filter(Boolean).join(' · ')
 const detail=fail&&d.harm?.length?`<small>Последние удары · отсек ${latest(d).room}</small>
 <div class="wounds">${d.harm.map(q=>`<div><time>${clock(q.t)}</time><span>${clean(q.name)}</span><i>${kind(q.kind)}</i><b>${q.shield?'−'+q.shield:'—'}</b><em>${q.hp?'−'+q.hp:'—'}</em></div>`).join('')}</div>
 <p class="legend"><i></i>Щит &nbsp; <i></i>Здоровье</p>`:
 `<small>Отметки маршрута</small>${[['Стражи',d.bosses],['Усиленная охрана',d.risk],['Тайники',d.secrets],['Спасения',d.rescued],['Сигналы',d.records],['Записи смены',d.echoes?.length]].map(([k,v])=>`<div class="recLine">${k}<b>${number(v)}</b></div>`).join('')}`
 if(d.receipt7)return summary7(d,earned,fail&&d.harm?.length?detail:null)
 const rewards=earned.map(f=>`<div class="newLicense">${artGun(f.gun)}<div><strong>${by(weapons,f.gun).name}${d.training?.repeats.includes(f.id)?' · +2':''}</strong><p>Эмаль «${coating(f.id).name}»</p></div></div>`).join('')
 return `<div class="readings">
 <article class="outfit"><small>${by(roles,d.role).name} &nbsp; / &nbsp; ${gun.name}</small>
 <div class="pairing">${helmet(d.role)}${artGun(d.weapon)}</div>
 <p>${hints||'Артефакты · '+d.mods.length+' &nbsp; / &nbsp; Резерв · '+(d.cargo?.length||0)}</p>
 <div class="relicPreview">${d.mods.slice(0,12).map(id=>`<span title="${by(modules,id).name}">${art(by(modules,id))}</span>`).join('')}</div></article>
 <article>${detail}</article>
 <article class="award7">${payBar(d)}<small>${earned.length?'Оружейные допуски':'Связи в бою'}</small><div class="scroll finds">${rewards}
 ${active.length?(earned.length?'<small>Связи в бою</small>':'')+active.map(([id,n])=>`<div class="recLine">${by(circuits,id).name}<b>×${number(n)}</b></div>`).join(''):earned.length?'':'<p>В этом спуске связи не сработали. Сочетания для ваших модулей видны в сборке.</p>'}
 ${d.medals.length?'<small>Знаки</small><p>'+d.medals.map(k=>medals[k]).join(' · ')+'</p>':''}${payoff(d)}</div></article>
 </div>`
}
export function report({page,result,c,v}){
 const archive=page==='archive'
 const d=archive?v.history[c.logIndex]:result
 const [title,desc]=d.win?(endings[d.ending]||endings[0]):[interrupted(d)?'Спуск прерван':'Сигнал потерян',advice(d)]
 const tab=c.recTab||'summary'
 const chosen=(id,label,off=false)=>btn('recTab:'+id,label,tab===id?'pick':'',off)
 const readout=[['Отсеки',d.cleared+' / 40'],['Время',clock(d.time)],['Уничтожено',number(d.kills)],['Урон',number(d.damage)],['Данные','+'+number(d.gain)]]
 const source=d.win?'ending'+(d.ending||0):interrupted(d)?'orbit'+d.sector:'silence'
 const face=fullFrame(`<img draggable="false" alt="" src="assets/art/${source}.webp">`,title,desc)
 const cause=!d.win&&!interrupted(d)?d.source||'Источник неизвестен':''
 const line=['Сектор '+num(d.sector+1)+' · '+sectors[d.sector][0],'Ур. '+d.difficulty,d.win?'Победа':clean(cause)].filter(Boolean).join(' &nbsp; / &nbsp; ')
 return section(`<header><div class="lastLog"><small>${line}</small><h1>${title}</h1>
   <p>${clean(desc)}</p><span>${ico('orbit',19)}<b title="${clean(d.seed)}">${clean(d.seed)}</b></span></div>
   <div class="lastView">${face}</div></header>`,
 `<div class="recStrip">${readout.map(([k,n])=>`<div><small>${k}</small><h3>${n}</h3></div>`).join('')}</div>
 <div class="recTabs">${routeTrace(d)}<div class="row">${chosen('summary','Сводка')}${chosen('combat','Показатели',!d.stats)}${chosen('gear','Сборка')}${d.contour?chosen('path',d.endState?'Гибель':'Решения'):''}${d.receipt7?chosen('profile','Открытия'):''}</div></div>
 <div class="readoutBody">${tab==='profile'&&d.receipt7?changes7(d,(d.milestones||[]).map(id=>by(feats,id))):tab==='path'&&d.contour?conclusion(d,v):tab==='gear'?kit(d):tab==='combat'?results(d):summary(d)}</div>`+
 foot(archive?link('back','back','К истории'):btn('home','В главное меню')+link('merits','target','Допуски')+entry(v),
 archive?primary('again:'+c.logIndex,'Повторить маршрут'):btn('new','Сменить костюм')+primary('retry',d.daily?'Повторить испытание':'Снова в бой')),
 'debrief '+(d.win?'success':''))
}
