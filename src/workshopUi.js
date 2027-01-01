import {hasFlag} from '../data/expedition.js'
import {plans,plan,hasRoom,remoteBay,shipping} from './workshop.js'
import {by,roles,weapons,modules} from '../data/gear.js'
import {inventoryFull} from './salvage.js'
import {art,connector,btn,primary,head,section,foot,cash,link} from './components.js'
import {ico} from './icons.js'
const name=id=>(by(modules,id)||by(roles,id)||by(weapons,id))?.name
const state={empty:'Нужен образец',spare:'В резерве',live:'Связь собрана',blueprint:'Нет чертежа'}
export function waypoint(r,n){
 const p=plan(r,r.wish)
 if(!p||n.kind!=='shop')return ''
 if(p.state==='match')return 'Цех связей · «'+p.m.name+'»   /   '+p.price+' кр. и '+p.parts+' дет.'
 if(p.state==='empty')return 'Схема «'+p.c.name+'» · сначала установите один компонент пары'
 return 'Схема «'+p.c.name+'» · '+state[p.state]
}
export function benchLink(r){
 const count=plans(r).filter(p=>p.state==='match').length
 return btn('forge',ico('grid',25)+'Цех связей'+(!hasRoom(r)?' ✓':count?' · '+count:''),count&&hasRoom(r)?'toForge':'')
}
export function forge({r,c}){
 const remote=remoteBay(r),ready=remote?!r.dispatch7:hasRoom(r)
 const rows=plans(r).map(q=>shipping(r,q)),p=rows.find(p=>p.c.id===c.order)||rows[0]
 const stock=p.shelf>=0?r.goods[p.shelf]:null
 const header=head(remote?'Снабжение &nbsp; / &nbsp; Доставка':'Обменник &nbsp; / &nbsp; Синтез модулей','Цех связей',cash(r))
 const list=rows.map(o=>{
   const line=o.state==='match'?(o.shelf>=0?'В обменнике':o.m.name):state[o.state]
   const image=o.m?art(o.m):connector(o.c.a,o.left)
   return btn('plan:'+o.c.id,`<i class="planGlyph">${image}</i><div><strong>${o.c.name}</strong><span>${line}</span></div>${ico(o.c.id===r.wish?'target':o.state==='live'?'check':o.state==='match'?'plus':'box',21)}`,'forgeRow '+o.state+(p===o?' pick':''))
 }).join('')
 const recipe=(half,found)=>`<div class="port ${found?'ready':''}">${connector(half,found,p.m?.id)}
   <div><small>${ico(found?'check':'plus',16)}${found?'Установлено':'Нужно'}</small>
   ${half.map(id=>'<span class="'+(found===id?'have':'')+'">'+name(id)+'</span>').join(' / ')}</div></div>`
 const reason=p.state==='match'?stock?'Этот модуль есть в обменнике. Покупка с полки дешевле и сохраняет особый заказ.':!ready&&remote?'Следующую доставку можно заказать в новом секторе.':!ready?'Вы уже забрали особый заказ. Другой модуль можно собрать в следующем цехе.':
  inventoryFull(r)?'Модуль уйдёт в резерв. На карте откройте сборку и установите его вместо другого артефакта.':'Модуль сразу займёт ячейку костюма.':
  p.state==='empty'?'Поставьте на костюм один из компонентов. Отметьте схему, чтобы узнать нужные предметы в наградах.':
  p.state==='live'?'Оба компонента на месте. Условие срабатывания указано в описании связи.':p.state==='spare'?'Второй компонент в резерве. Перейдите к карте и откройте сборку для замены.':'Откройте чертежи в ангаре.'
 const extra=p.m?`<div class="orderPart">${art(p.m)}<div><small>${stock?'В обменнике':p.state==='spare'?'В резерве':'Недостающий модуль'}</small><strong>${p.m.name}</strong><p>${p.m.desc}</p></div></div>`:''
 const focus=`<article class="forgeCard"><div class="forgeTop"><h2>${p.c.name}</h2>${btn('pin:'+p.c.id,ico('target',22)+(r.wish===p.c.id?'Снять отметку':'Отметить'),'wishLink'+(r.wish===p.c.id?' pick':''))}</div>
 <p>${p.c.desc}</p><div class="formula ${p.state}">${recipe(p.c.a,p.left)}<i class="solder">${ico('plus',18)}</i>${recipe(p.c.b,p.right)}</div>${extra}<p class="forgeNote">${reason}</p></article>`
 const action=stock?primary('shelf:'+p.c.id,'С полки · '+stock.cost+' кр.',r.credits<stock.cost):p.state!=='match'||!ready?primary('back',remote?'К снабжению':'К обменнику'):primary('order:'+p.c.id,(remote?'Заказать':'Собрать')+' · '+p.price+' кр. и '+p.parts+' дет.',!p.available)
 const msg=remote?(ready?'С пятого отсека · цена цеха +76 кр. и 6 деталей.':'Доставка принята. Канал занят до следующего сектора.'):hasFlag(r,'print')?'Заказов в этом цехе · '+r.forgeUsed+' / 2':r.forged?'Особый заказ получен · '+name(r.forged):'Один особый заказ за визит в дополнение к покупкам на полке.'
 return section(header,'<div class="forgeBay"><div class="workPlans scroll" aria-label="Схемы связей">'+list+'</div>'+focus+'</div>'+foot('<span>'+msg+'</span>',link('journal','box','Сборка')+action),'workshop')
}
