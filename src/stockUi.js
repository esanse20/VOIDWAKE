import {rankFor} from '../data/matter9.js'
import {btn,head,primary,link,section,foot,cash,num,art,artGun} from './components.js'
import {supplyMenu,tradeValue} from './provisions.js'
import {packed,spareSlots} from './salvage.js'
import {plan,remoteBay} from './workshop.js'
import {by,modules,weapons} from '../data/gear.js'
import {additions} from '../data/circuits.js'
import {replies} from '../data/signals.js'
import {events} from '../data/events.js'
import {outcome} from './run.js'
import {ico} from './icons.js'
export function incoming(r,action,id){
 if(!r||!packed(r))return
 switch(action){
  case 'take':return by(modules,id)
  case 'buy':return !r.goods[+id]?.gun&&by(modules,r.goods[+id]?.id)
  case 'order':case 'shelf':return plan(r,id)?.m
  case 'answer':{
   if(r.stage!=='event')return
   const offered=replies(r,by(events,r.event))[+id]
   if(!offered)return
   const o=outcome(r,offered[1])
   if(!o.recycle)return by(modules,o.mod)
  }
 }
}
function item(m,extra,action,off=false,cls=''){
 return btn(action,art(m)+'<div><strong>'+m.name+'</strong><p>'+m.desc+'</p><em>'+extra+'</em></div>','cargoRow '+cls,off)
}
export function cargoChoice({r,c}){
 const m=by(modules,c.pending.item)
 const old=r.cargo.map(id=>{
  const q=by(modules,id)
  return item(q,'Разобрать · +'+(2+rankFor(q,r))+' дет.','tradeIn:'+id)
 }).join('')
 return section(head('В резерве 6 из 6 &nbsp; / &nbsp; «'+m.name+'»','Что разобрать?',cash(r)),
  '<div class="overflowItems">'+old+'</div>'+foot('<div class="logline">Замените одну вещь из резерва или вернитесь к выбору. Модули на костюме останутся на месте.</div>',link('back','back','Отмена')),'cargoChoice')
}
export function supply({r,c}){
 const mode=c.stock||'stock',menu=supplyMenu(r),archive=menu.find(q=>q.id==='archive'),rows=menu.filter(q=>q!==archive)
 const top=head('Сектор '+num(r.sector+1)+' &nbsp; / &nbsp; Отсек '+num(r.cleared+1),'Снабжение',cash(r)+
  btn('stock:stock','Покупки',mode==='stock'?'pick':'')+
  btn('stock:reserve','Резерв '+r.cargo.length+' / '+spareSlots,mode==='reserve'?'pick':''))
 const m=by(modules,r.cargo.includes(c.retire)?c.retire:r.cargo[0])
 const options=r.cargo.map(id=>{
  const q=by(modules,id),links=additions(r,id)
  return item(q,links.length?'Связь · '+links.map(k=>k.name).join(' · '):'Материалов · '+tradeValue(q,r),'reclaimPick:'+id,false,m===q?'pick':'')
 }).join('')
 const desk=mode==='stock'?'<div class="provisions '+(rows.length===4?'workday':'')+'">'+rows.map(q=>{
  const price=q.price===0?'Бесплатно':q.price+' кр.'+(q.parts?' и '+q.parts+' дет.':'')
  return btn('provision:'+q.id,`<div><small>${q.reason?price+' · '+q.reason:price}</small><strong>${q.name}</strong><p>${q.text}</p></div>${ico(q.reason?'lock':q.id==='raid'?'elite':q.id==='guard'?'shield':'arrow',24)}`,'briefTile buy-'+q.id,!!q.reason,price+' · '+q.name+' · '+q.text)
 }).join('')+'</div>':'<div class="overflowItems">'+(options||'<div class="logStart">В резерве пока пусто. Запасные модули появятся после заполнения костюма.</div>')+'</div>'
 const why=mode==='stock'?(remoteBay(r)&&!r.dispatch7?'Можно заказать недостающий модуль связи. Дороже обменника, одна доставка за сектор.':r.depth===7?'Укрытие и прорыв исключают друг друга. Выбранные условия действуют до конца дуэли.':'Покупка сразу вступает в силу. Перед стражем откроются два способа подготовиться к бою.'):
  m?'«'+m.name+'» исчезнет после обмена. Предел ключей · 3.':'В пути можно разобрать запас на детали или переплавить его в ключ.'
 const actions=mode==='stock'&&remoteBay(r)?btn('forge',ico('grid',22)+(r.dispatch7?'Доставка принята':'Заказ · 8 дет. и кредиты'),r.dispatch7?'':'toForge'):
 mode==='reserve'&&m?btn('recycle:'+m.id,'Разбор · +'+tradeValue(m,r)+' дет.')+btn('reclaim:'+m.id,'Ключ · −112 кр. и 1 дет.','',r.credits<112||!r.parts||r.contour.keys>=3):''
 const extra=mode==='stock'&&archive?btn('provision:archive',ico('radio',22)+'Архив · +'+archive.parts+' дан. за '+archive.price+' кр. и '+archive.parts+' дет.','toForge',false,archive.text):'<div class="logline">'+why+'</div>'
 return section(top,desk+foot(extra,actions+link('back','back','К карте')),'supplyScreen')
}
