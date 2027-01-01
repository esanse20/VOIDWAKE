import {rankFor} from '../data/matter9.js'
import {hull,carries} from './academy.js'
import {tuneFor} from '../data/styles.js'
import {modules,weapons,by} from '../data/gear.js'
import {note,adjust,tradeFactor} from './contour.js'
export function tally(r,key,value){
 const a=r.accounts
 if(!a||!value)return
 a[key]+=value;a.spent+=value
}
export function emergency(r){
 if(!(r.edition>=7)||r.stage!=='map'||!r.contour||r.aid7||!(r.hp>0&&r.hp<hull(r)*.33))return 0
 if(r.parts>=(r.difficulty>=2?3:2)||r.credits>=Math.round(148*tradeFactor(r))-(carries(r,'clinic')?10:0))return 0
 return Math.min(24,Math.ceil(hull(r)-r.hp))
}
export function supplyMenu(r){
 const c=r.contour
 if(!c||r.stage!=='map')return []
 const tune=tuneFor(r.weapon),delta=Math.min(48,Math.ceil(hull(r)-r.hp))
 const support=!!r.support,rescue=emergency(r)
 const offers=[
  ['tune','Оружие · '+tune.name,212,2,tune.desc,r.honing[r.weapon]?'Это оружие уже настроено':'','workbench'],
  rescue?['aid','Аварийная заплата',0,0,'Нет средств на ремонт. Вернуть '+rescue+' здоровья один раз за сектор.','', 'medical']:
  ['aid','Полевой ремонт',148,0,'Восстановить '+(delta||48)+' здоровья в пути. В лазарете можно найти помощь без затрат.',!delta?'Корпус цел':'','medical'],
  ['grid','Аварийный ввод',224,0,'Сеть +1 и одна ячейка. Меняет доступ к обходам, цены и типы узлов. Один ввод за сектор.',r.feed?'Питание уже подано':c.grid===2&&c.cells===5?'Достигнут предел':'','grid'],
  ['report','Пакет телеметрии',365,0,'Передать замеры в ангар. Получить 6 данных при любом исходе. Одна передача за сектор.',r.sent?'Пакет отправлен':'','stocks']
 ]
 if(r.depth===7){
  offers.push(
   ['guard','Перед стражем · укрытие',276,0,'При первом пробитии щита экран перехватит 3 пули. Щит сразу вернёт 18 единиц. Только в этой дуэли.',support?'Условия дуэли выбраны':'','stocks'],
   ['raid','Перед стражем · прорыв',96,0,'Полный резонанс на входе. Два дополнительных врага в начале боя. За победу ещё 5 данных.',support?'Условия дуэли выбраны':r.infected?'Засада уже ожидает':'','stocks'])
 }
 // Final uplink is optional and slower than the normal telemetry rate.
 // It has its own button to avoid buying it on a double click.
 if(r.edition>=7&&r.sector===4&&r.depth===7&&r.sent&&!r.packet7&&r.parts&&r.credits>=200){
  const n=Math.min(6,r.parts,Math.floor(r.credits/200))
  offers.push(['archive','Резервный архив',n*200,n,'Дополнить пакет перед последним боем. За каждые 200 кр. и 1 дет. получите 1 ед. данных при любом исходе. Один раз, до 6 единиц.','','stocks'])
 }
 return offers.map(([id,name,n,parts,text,reason,key])=>{
  let price=id==='archive'?n:n===0?0:Math.round(n*tradeFactor(r))-(id==='aid'&&carries(r,'clinic')?10:0)
  // Only for optional equipment. Keep at least ten parts after the order.
  if(r.edition>=9&&['tune','guard','grid'].includes(id)&&r.parts-parts>=16){
   price-=54;parts+=6
   text+=' Из запаса 6 деталей вместо 54 кр.'
  }
  return {id,name,text,price,parts,key,reason:reason||(r.credits<price?'Мало кредитов':r.parts<parts?'Мало деталей':'')}
 })
}
export function provision(r,id){
 const offer=supplyMenu(r).find(x=>x.id===id)
 if(!offer||offer.reason)return false
 const {price,name,parts,key}=offer
 r.credits-=price;r.parts-=parts;tally(r,key,price)
 if(id==='tune')r.honing[r.weapon]=tuneFor(r.weapon).id
 if(id==='aid'){
  if(!price)r.aid7=true
  adjust(r,name,{hp:price?48:24})
 }
 if(id==='grid'){r.feed=true;adjust(r,name,{grid:1,cells:1})}
 if(id==='report'){r.sent=true;adjust(r,name,{data:6})}
 if(id==='archive'){r.packet7=parts;adjust(r,name,{data:parts})}
 if(id==='guard'||id==='raid')r.support=id
 if(id==='raid'){r.infected=true;r.charge=100}
 if(price)note(r,name,'−'+price+' кр.'+(parts?' · −'+parts+' дет.':'')+(id==='tune'?' · '+by(weapons,r.weapon).name:id==='archive'?' · +'+parts+' дан.':''))
 return true
}
export const tradeValue=(m,r)=>rankFor(m,r)+2+Number(carries(r,'salvager'))
export function recycle(r,id){
 if(!r.contour||r.stage!=='map')return false
 const i=r.cargo.indexOf(id),m=by(modules,id)
 if(i<0||!m)return false
 r.cargo.splice(i,1)
 r.parts+=tradeValue(m,r)
 r.accounts.scrapped++
 if(r.forged===id)delete r.forged
 note(r,'Разбор · '+m.name,'+'+tradeValue(m,r)+' дет.')
 return true
}
export function reclaim(r,id){
 if(!r.contour||r.stage!=='map')return false
 const m=by(modules,id)
 if(!m||!r.cargo.includes(id)||r.parts<1||r.credits<112)return false
 // Condense a reserve item into a station resource. It cannot be bought
 // and disassembled profitably, and never swaps the equipped item.
 const ready=r.contour.keys<3
 if(!ready)return false
 r.credits-=112;r.parts--;r.cargo.splice(r.cargo.indexOf(id),1)
 if(r.forged===id)delete r.forged
 r.accounts.scrapped++;tally(r,'repurpose',112)
 adjust(r,'Переплавка · '+m.name,{keys:1})
 note(r,'За новый ключ','−112 кр. · −1 дет.')
 return true
}
