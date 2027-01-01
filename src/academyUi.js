import {node,nodes,branches,passive} from '../data/academy.js'
import {canLearn,tuition,readyNodes} from './academy.js'
import {head,btn,primary,link,foot,section,dot} from './components.js'
import {ico} from './icons.js'

export function entry(v){
 const options=canLearn(v)
 const text=options.length?'Доступно · '+options[0].title+(options.length>1?' и ещё '+(options.length-1):''):'Развитие · '+v.training.owned.length+' / '+nodes.length
 return link('academy','grid',text,'toAcademy')
}
export function payoff(d){
 const p=d.training
 if(!p)return ''
 const a=d.receipt7
 const base=a?[['Исследования и находки',a.research],['Опыт отсеков',a.experience],['Три победы над врагами',Number(d.kills>=3)],['Победа',d.win?5:0],['Контракт и протоколы',d.dutyGain]]:[['Награды рейса',p.base]]
 const rows=[
  ...base,['Первая схватка',p.attempt],['Виды заданий',p.jobs],['Стражи',p.bosses],
  ['Исследование',p.discovery],['Допуск к открытому оружию',2*p.repeats.length]
 ].filter(([,n])=>n)
 return `<div class="paidDetail"><small>Данные профиля · +${d.gain}</small>
 ${rows.map(([t,n])=>`<div class="recLine">${t}<b>+${n}</b></div>`).join('')||'<p>Победите в первой схватке или исследуйте тайник.</p>'}
 ${p.mode?'<p>Режим · '+node(p.mode).title+'</p>':''}</div>`
}
export function academy({v,c,conflict}){
 const {owned,mode}=v.training,paid=tuition(v),known=n=>owned.includes(n.id)
 const picked=node(c.lessonNode)||canLearn(v)[0]||node(mode)||readyNodes(v)[0]||nodes[0]
 const b=branches[picked.group]
 const live=!!v.run||!!conflict
 const locked=n=>n.previous&&!owned.includes(n.previous)
 const active=n=>known(n)&&(n.id===mode||passive(n.id))
 const top=head('Командный отсек &nbsp; / &nbsp; Открыто '+owned.length+' из '+nodes.length,'Развитие профиля',
  dot(ico('data',22)+v.data+' ед. данных')+btn('refund','Вернуть '+paid+' ед.','',live||!paid))
 function card(n){
  const symbol=active(n)?ico('check',22):known(n)?'Есть':(locked(n)?ico('lock',17):ico('data',17))+n.cost
  const flag=active(n)?'live':known(n)?'paid':locked(n)?'locked':n.cost<=v.data?'ready':''
  const state=known(n)?active(n)?'Действует':'Открыто':(locked(n)?'Закрыто. ':'')+n.cost+' ед. данных'
  const caption=`<span>${n.title}${n.previous?'':'<i>'+n.short+'</i>'}</span><b>${symbol}</b>`
  return btn('course:'+n.id,caption,flag+(n===picked?' selected':''),false,n.title+' · '+state+' · '+n.short)
 }
 const lanes=branches.map(({nodes:list,name,icon,color})=>`<div class="trainBranch" style="--wire:${color}">
  <div class="trainLabel">${ico(icon,33)}${name}</div>${list.map(card).join('')}
 </div>`).join('')
 function action(n){
  if(locked(n))return btn('course:'+n.previous,'Сначала · '+node(n.previous).title+ico('back'))
  if(live)return `<p>${conflict?'Обновите вкладку после экспорта.':'Изменения доступны после завершения рейса.'}</p>`
  if(!known(n))return primary('learn:'+n.id,v.data<n.cost?'Не хватает '+(n.cost-v.data)+' ед.':'Открыть за '+n.cost+' ед.',v.data<n.cost)
  if(passive(n.id))return '<strong>'+ico('check')+' Действует постоянно</strong>'
  return primary('assign:'+(mode===n.id?'':n.id),mode===n.id?'Снять режим':mode?'Сменить режим':'Включить режим')
 }
 const pool=mode?'Выбран режим «'+node(mode).title+'»':'Сменный режим свободен'
 const detail=`<aside class="trainDesk" style="--wire:${b.color}">
  <div aria-live="polite">
   <small>${ico(b.icon,23)}${b.name}</small>
   <h2>${picked.title}</h2><strong>${picked.short}</strong>
   <p>${picked.desc}</p>
   <div class="trainAction">${action(picked)}</div>
  </div>
  <div class="trainNotes"><strong>${pool}</strong>
   <p>Действуют все базовые узлы и один режим. Смена между рейсами бесплатна.</p>
   <p>В испытании дня, разведке и на тренировках усиления отключены.</p>
  </div>
 </aside>`
 const tree=`<div class="trainLayout"><div><div class="trainGuide"><small>Ветвь</small><small>Базовый узел</small><small>Сменный режим</small><small>Продолжение</small></div>${lanes}</div>${detail}</div>`
 const legend=`<span class="trainLegend">${ico('data',20)} Данные за бои, задания и тайники · общая валюта с ангаром</span>`
 return section(top,tree+foot(legend,link('hangar','hangar','Ангар')+primary(v.run?'resume':'new',v.run?'Продолжить':'В экспедицию')),'academyPanel')
}
export function payBar(d){
 const a=d.receipt7
 if(!a)return ''
 const focus=node(a.focus),after=a.before+d.gain
 const caption=focus?focus.title+' · '+(after>=focus.cost?'хватает на узел':'ещё '+(focus.cost-after)):'Все узлы изучены'
 const pct=v=>focus?Math.min(100,v*100/focus.cost):100
 const info=a.opened.length?'Стало доступно · '+a.opened.map(k=>node(k).title).join(', '):'Данные профиля в конце этого рейса'
 return `<div class="payout7" title="${info}"><div><span>Профиль · ${a.before} → ${after}</span><b>+${d.gain}</b></div>
 <div class="pathBar7"><i style="width:${pct(a.before)}%"></i><b style="width:${pct(after)-pct(a.before)}%"></b></div>
 <div>${caption}<small>${focus?focus.cost+' дан.':'25 / 25'}</small></div></div>`
}
