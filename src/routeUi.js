import {emergency} from './provisions.js'
import {repairAmount,serviceCost} from './run.js'
import {clean,num,clock,btn,primary,link,head,cash,art,section,foot,slot,artGun,helmet,fullFrame} from './components.js'
import {roles,weapons,modules,by} from '../data/gear.js'
import {bosses} from '../data/beasts.js'
import {types,sectors,missions,rules} from '../data/world.js'
import {replies} from '../data/signals.js'
import {events} from '../data/events.js'
import {anomalies,technique} from '../data/perks.js'
import {primaries,additions} from '../data/circuits.js'
import {comparison} from './value7.js'
import {pickInfo} from './distribution.js'
import {packed} from './salvage.js'
import {hasEvolution} from './briefing.js'
import {ribbon,approach} from './flowUi.js'
import {branches,route,maxHP,outcome,allowed,clinicOffers} from './run.js'
import {forecast,canRisk,present,capacity,inventoryFull} from './salvage.js'
import {layout,drawRoute} from './blueprint.js'
import {ico} from './icons.js'
import {benchLink,waypoint} from './workshopUi.js'
import {pointsTo} from './workshop.js'
import {signals} from '../data/transmissions.js'
const hue=k=>'#'+k.toString(16).padStart(6,'0')
export function map({r,c,v}){
 const all=route(r).flat(),opts=branches(r),n=by(opts,c.node)||opts.find(m=>!m.closed)||opts[0],sector=sectors[r.sector]
 const [sketch,plan]=layout(r,n)
 const risk=!!c.risk&&canRisk(n),repairCost=r.difficulty>=2?3:2
 const tags=[n.task?'Награда · '+forecast(r,n):types[n.kind][1],r.infected?(n.task?'Засада':'Заражение'):null,r.field?anomalies[r.field][0]:null]
 const forecastText=n.task?tags.filter(Boolean).join('   /   '):n.kind==='repair'?(r.hp>=maxHP(r)?'Вернуть комплект за '+clinicOffers(r)[0][1].c+' кр.':'Лечение +'+Math.ceil(Math.min(72,maxHP(r)-r.hp)))+' или 4 детали и 30 кр.':'Мирная зона · терминал в конце перехода'
 const card=approach(r,n,plan,forecastText)
 const workshop=waypoint(r,n)
 const lastChance=r.depth===6&&!signals(r).includes(r.sector)
 const action=risk?'Охрана усилена':'Усилить охрану'
 const first=v?.settings.tutorial&&!v.total&&!r.daily&&!n.closed
 const prompt=!first?'':!r.cleared?(risk?'Вы добавили двух элитных врагов. Повторный клик отменит риск.':c.node?'Оранжевые линии показывают путь дальше. Войдите в выбранный отсек.':'Выберите узел в первой колонке. Зачистка познакомит с боем.') :r.cleared===1?'Сравните доступные пути. Вход в один отсек закроет соседние варианты.':''
 const status=canRisk(n)?btn('risk',ico('risk',29)+`<span><b>${action}</b><em>2 элитных врага в финале · +65 кр. и 3 данных</em></span>`,'riskSwitch'+(risk?' on':''),false,'В последней волне появятся два элитных противника. Вы получите редкую награду, ещё 65 кредитов и 3 единицы данных.'):`<div class="nextNote"><small>${n.kind==='boss'?'За шлюзом':'Дальше по пути'}</small><span>${n.kind==='boss'?sectors[r.sector+1]?.[0]||'Сердце разлома':[...new Set(n.next.map(id=>types[by(all,id).kind][0]))].join(' · ')}</span></div>`
 return section(head('Сектор &nbsp; '+num(r.sector+1)+' / 05 &nbsp; &nbsp; • &nbsp; &nbsp; Отсек '+num(r.depth+1)+' / 08 &nbsp; &nbsp; • &nbsp; &nbsp; '+clean(r.seed),sector[0],cash(r)+(r.contour?link('supplies','grid',emergency(r)?'Помощь +24':'Снабжение',emergency(r)||r.depth===7&&!r.support?'pick':''):'')+link('journal','module',hasEvolution(r)?'Развить связь':'Сборка'+(r.cargo?.length?' · '+r.cargo.length:''),c.newCargo||hasEvolution(r)?'pick':'')),
 `${ribbon(r)}${drawRoute(r,all,opts,n,hue(sector[2]))}
 <div class="flightPlan ${risk?'riskPlan':''}" style="--zone:${hue(sector[2])}">
  <div class="deckModel">${sketch}</div>${card?.info||`<div class="destination"><small>${types[n.kind][0]} &nbsp; / &nbsp; ${plan}</small>
  <strong>${n.kind==='repair'?'Помощь станции':missions[n.task]||types[n.kind][1]}</strong><p>${forecastText}</p></div>`}${card?.side||status}
 </div>`+
 foot(card?.side&&canRisk(n)&&!n.closed?status:`<div class="logline">${c.newCargo&&r.cargo?.includes(c.newCargo)?'В резерве «'+by(modules,c.newCargo).name+'». Откройте сборку, чтобы установить находку.':prompt?'<span class="recruit7">'+prompt+'</span>':(workshop?workshop+(r.contour?' · Цены '+card.shopRate:''):'')||card?.note|| (lastChance?'Последний отсек перед стражем. За мостом можно найти запись смены этого сектора.':r.depth===0?sector[1]:rules[r.rule]+'   /   '+by(weapons,r.weapon).name+'   /   Модули '+r.mods.length+' из '+capacity(r))}</div>`,
 btn('repair','Лечение +'+repairAmount(r)+'  /  '+repairCost+' дет.','',r.hp>=maxHP(r)||r.parts<repairCost)+primary('enter',n.closed?'Закрыто':risk?'Принять риск':'Войти в отсек',!!n.closed)),'starMap orbit'+r.sector)
}
function imageFor(r,q){
 if(q.m)return art(q.m)
 if(q.w)return artGun(q.w.id)
 if(q.type==='tech')return helmet(r.role)
 return `<div class="supplySymbol">${ico(q.icon,84)}</div>`
}
function activeKit(r){
 const mods=r.mods.slice(0,12),actor=by(roles,r.role),w=by(weapons,r.weapon)
 return `<aside class="activeKit">${helmet(r.role)}${artGun(r.weapon)}<div>
 <div class="loadHeading"><b>${actor.name} · ${w.name}</b><span>${r.mods.length} / ${capacity(r)}</span></div>
 <div class="loadMarks">${Array.from({length:Math.min(12,capacity(r))},(_,j)=>{
   const m=by(modules,mods[j])
   return m?`<span class="rank${m.rarity}" title="${m.name}">${art(m)}</span>`:'<span></span>'
 }).join('')}${r.mods.length>12?'+'+(r.mods.length-12):''}</div></div></aside>`
}
export function reward({r,v}){
 const first=v?.settings.tutorial&&!v.total&&!r.daily&&!r.cleared
 const last=r.last,rare=r.node?.kind==='boss'
 const line=[last.kills+' уничтожено',clock(last.seconds),'+'+r.prize+' кр.',last.risk?'Усиленная охрана':null,last.perfect?'Уклонения · '+last.perfect:null].filter(Boolean)
 const options=r.offers.map((id,j)=>{
   const q=present(r,id),connection=q.links?.[0]
   const {summary,more}=comparison(r,q)
   const detail=summary||(q.w?primaries[q.w.id]:connection&&!inventoryFull(r)?connection.desc:'')
   const desired=pointsTo(r,q.w?.id||id)
   const paired=connection&&[...connection.a,...connection.b].find(k=>r.mods.includes(k)||r.role===k||r.weapon===k)
   const part=(by(modules,paired)||by(roles,paired)||by(weapons,paired))?.name
   const short=q.m&&packed(r)?'Резерв полон · выбрать замену':q.m&&inventoryFull(r)?'В резерв · установка на карте':q.m&&connection&&part?'Пара · '+part:connection&&q.links.length>1?'Связь · '+connection.name+' +'+(q.links.length-1):q.note
   const tip=r.contour?('Клавиша '+(j+1)+' · '+q.name+'. '+pickInfo(r,id)+(detail?' '+detail:'')+(more?' '+more:'')):detail
   const grade=q.rarity??q.tone
   const card=btn('take:'+id,`<div class="rank"><b>${num(j+1)}</b><span>${desired?'◈ '+(q.m?q.title:'Ваша схема'):q.title}</span><i class="notches n${grade}"></i></div>
    <div class="lootImage">${imageFor(r,q)}<em>${q.tag}</em></div><h3>${q.name}</h3>
    <p>${q.desc}</p>
    <small>${short}${ico('arrow',21)}</small>`,'card '+(q.m?'rank':'tone')+grade+' lootCard '+(r.contour?' compare5 compare7 ':'')+q.type+(desired?' wanted':''))
   return tip?card.replace('<button ','<button data-tip="'+clean(tip)+'" '):card
 }).join('')
 return section(`<div class="center"><small>${first?'Один вариант · выберите мышью или клавишей 1–'+r.offers.length:sectors[r.sector][0]+' &nbsp; / &nbsp; Отсек '+num(r.depth+1)+' пройден'}</small><h1>${rare?'Наследие стража':'Выберите награду'}</h1>
   <p>${line.join(' &nbsp; • &nbsp; ')}</p></div>${activeKit(r)}`,
 `<div class="cards">${options||'<p>Отсек пуст. Заберите кредиты за оборудование.</p>'}</div>`+
 foot(cash(r)+(r.contour?btn('distribution','Правила выдачи','method',false,'Что меняют отказы, выбранная схема, охрана и уровень') :''),link('journal','module','Сборка '+r.mods.length+' / '+capacity(r))+btn('reroll','Заменить за 3 детали','',r.rolled||r.parts<3)+btn('take','Продать за 40 кр.')),'salvage orbit'+r.sector)
}
export function trade({r}){
 const linkLabel=id=>additions(r,id).map(c=>c.name).join(' · ')
 return section(head('Убежище &nbsp; / &nbsp; Терминал снабжения','Обменник',cash(r)+benchLink(r)),`<div class="store"><div><small>Один артефакт за визит ${inventoryFull(r)?'· в резерв':''}</small>${r.goods.map((a,j)=>a.gun?'':slot(by(modules,a.id),'<b>'+(a.sold?'Куплено':a.cost+' кр.')+'</b>','buy:'+j,a.closed||a.sold||a.cost>r.credits,'shopSlot'+(pointsTo(r,a.id)?' wanted':''))).join('')}</div>
 <div><small>Оружие · сразу в руки</small>${r.goods.map((a,j)=>{
 const w=by(weapons,a.id),owned=r.inventory.includes(a.id)
 return !a.gun?'':btn('buy:'+j,artGun(w.id)+'<div><strong>'+w.name+'</strong><p>'+w.desc+'</p></div><b>'+(a.sold?'Куплено':owned?'В сборке':a.cost+' кр.')+'</b>','slot shopWeapon',owned||a.sold||a.cost>r.credits)
 }).join('')||'<p>Весь арсенал уже в инвентаре.</p>'}</div></div>`+
 foot(link('journal','module','Сборка')+`<div class="shopMatch">${r.goods.filter(a=>!a.gun&&!a.sold&&!a.closed&&linkLabel(a.id)).map(a=>by(modules,a.id).name+' · '+linkLabel(a.id)).join('  /  ')}</div>`,btn('service','Лечение +45 / '+serviceCost(r)+' кр.','',r.hp>=maxHP(r)||r.credits<serviceCost(r))+primary('next','К карте')))
}
function missingPayment(r,o,z){
 if(r.hp+o.hp<=0)return 'Не хватит здоровья'
 if(r.credits+o.credits<0)return 'Не хватает кредитов'
 if(r.parts+o.parts<0)return 'Не хватает деталей'
 return z.flow?.keys<0?'Нужен ключ':'Нужна ячейка'
}
export function event({r}){
 const e=by(events,r.event)
 const clinic=r.stage==='repair'
 const rows=clinic?clinicOffers(r):replies(r,e)
 const index=clinic?27:e.plate??events.indexOf(e)
 const title=clinic?'Лазарет':e.name
 const description=clinic?'Автодок ещё тёплый. Остался один стерильный комплект.':e.desc
 const image=fullFrame(`<span class="storyLens"><img draggable="false" alt="" src="assets/art/tape${Math.floor(index/4)}.webp" class="shot${index%4}"></span>`,title,description,'memo')
 const mark=`<figcaption>${ico(types[r.node.kind][2],24)} ${sectors[r.sector][0]}<span>Отсек ${num(r.depth+1)}</span></figcaption>`
 return section(head('Терминал &nbsp; / &nbsp; '+types[r.node.kind][0],title,cash(r)),`<div class="story"><figure>${image}${mark}</figure><div class="storyPanel ${rows.length===3?'triple':''}"><p>${description}</p><div class="decisions">${rows.map(([t,z],j)=>{
 const o=outcome(r,z),labels={hp:'здоровья',credits:'кр.',parts:'дет.',research:'данных',charge:'резонанса'}
 const effects=[...Object.keys(labels).filter(k=>o[k]).map(k=>(o[k]>0?'+':'')+Math.round(o[k])+' '+labels[k]),
  o.recycle?'Отдать «'+by(modules,o.recycle).name+'»':null,
  o.mod?(packed(r)&&!o.recycle?'Заменить модуль в резерве · ':inventoryFull(r)&&!r.mods.includes(o.recycle)?'В резерв · ':'Получить · ')+by(modules,o.mod).name:null,
  o.gun?'Взять в руки «'+by(weapons,o.gun).name+'»':null,
  o.tech?technique(r).join(' · '):null,
  o.ambush?'В следующем бою ещё 2 врага':null,
  o.field?anomalies[o.field][1]:null,...(o.flow?.labels||[])].filter(Boolean)
 const unlocked=allowed(r,o)
 if(!unlocked)effects.push(missingPayment(r,o,z))
 return btn('answer:'+j,`<em>${unlocked?num(j+1):ico('lock',22)}</em><div><b>${t}</b><small>${effects.join(' • ')}</small></div>${ico('arrow',21)}`,'answer',!unlocked)
 }).join('')}</div></div></div>`+foot('Выбор сохранится в журнале',link('journal','module','Сборка')),'incident')
}
