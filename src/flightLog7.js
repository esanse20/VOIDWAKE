import {pages} from './receipts7.js'
import {payBar,payoff} from './academyUi.js'
import {node} from '../data/academy.js'
import {duties} from '../data/expedition.js'
import {coating} from '../data/coatings.js'
import {getStyle} from '../data/styles.js'
import {technique} from '../data/perks.js'
import {medals} from '../data/world.js'
import {circuits} from '../data/circuits.js'
import {by,modules,roles,weapons} from '../data/gear.js'
import {clean,num,btn,art,artGun,helmet} from './components.js'
import {modeName,dutyResult} from './afterflight.js'

const row=(tag,name,extra='')=>`<div class="new7"><span>${clean(tag)}</span><strong>${clean(name)}</strong>${extra?'<em>'+clean(extra)+'</em>':''}</div>`
const blanks=text=>'<p class="plain7">'+clean(text)+'</p>'
function news(d,earned){
 const a=d.receipt7
 return [
  ...a.guns.map(id=>row('Оружие',by(weapons,id).name)),
  ...earned.map(f=>row('Допуск',f.name,'Эмаль «'+coating(f.id).name+'»')),
  ...a.medals.map(n=>row('Знак',medals[n])),
  ...a.links.map(k=>row('Связь',by(circuits,k).name)),
  ...(a.pages||[]).map(id=>row(...pages.get(id)))
 ]
}
const rank=d=>Object.entries(d.stats?.links||{}).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])
function configuration(d){
 const active=rank(d),role=by(roles,d.role),gun=by(weapons,d.weapon)
 // A module is never assigned speculative damage. Show equipped ingredients
 // for the most frequent triggers first, then relics in encounter order.
 const picked=new Set()
 for(const [id]of active){
  const q=by(circuits,id)
  for(const key of [...q.a,...q.b])if(d.mods.includes(key))picked.add(key)
 }
 const installed=d.mods.map(k=>by(modules,k)).sort((a,b)=>b.rarity-a.rarity)
 for(const m of installed)picked.add(m.id)
 const list=[...picked].slice(0,3).map(id=>{
  const m=by(modules,id)
  return `<span title="${clean(m.desc)}">${art(m)}${m.name}</span>`
 }).join('')
 const linked=active[0],boost=d.tech?technique(d)[0]:''
 const lead=linked?by(circuits,linked[0]).name+' ×'+linked[1]:boost||getStyle(d.specialty)?.name||modeName(d)
 return `<article class="outfit bay7">
  <small>${role.name} &nbsp; / &nbsp; ${gun.name}</small>
  <div class="pairing">${helmet(d.role)}${artGun(d.weapon)}</div>
  <strong class="best7">${lead}</strong>
  ${list?'<div class="items7">'+list+'</div>':blanks('В костюме нет модулей')}
 </article>`
}
function decisions(d){
 const c=d.contour,job=duties[d.contract]
 const branches=c.track.filter(q=>q.branch||q.trial||q.failed).reverse()
 const moves=branches.slice(0,3).map(q=>{
   const note=q.failed?'Срыв':q.trial?'Испытание':({safe:'Защита',bold:'Риск',shortcut:'Обход'})[q.branch]
   return row(num(q.sector*8+q.depth+1),q.label,note)
 })
 if(!moves.length&&c.track.length){
  const last=c.track.at(-1)
  moves.push(row(num(last.sector*8+last.depth+1),last.label,'Пройдено'))
 }
 const items=[['Стражи',d.bosses],['Тайники',d.secrets],['Спасения',d.rescued]]
 const track=items.map(([t,n])=>`<span>${t}<b>${n}</b></span>`).join('')
 if(!moves.length)moves.push(blanks('Отсеков пройдено · '+d.cleared))
 if(job)moves.push(row('Контракт',job.name+(d.dutyPaid8?' · +'+d.dutyPaid8+' кр.':d.dutyNext8?' · +'+d.dutyNext8+' кр. на старт':''),dutyResult(d.progress,job.target)))
 if(d.risk&&!branches.length)moves.push(row('Бой','Усиленная охрана','×'+d.risk))
 return `<small>Выбор пути</small><div class="travel7">${track}</div><div class="routes7">${moves.join('')}</div>`
}
export function summary7(d,earned,failure){
 const a=d.receipt7,novel=news(d,earned)
 const first=d.training.attempt?row('Профиль','Первая схватка · +1'):''
 const lines=first+novel.slice(0,first?1:2).join('')||blanks(a.opened.length?'Хватает данных для новых улучшений.':d.gain?'Данные добавлены к балансу профиля.':'За первого поверженного врага можно получить данные даже при поражении.')
 const more=btn('recTab:profile','Начисления и открытия'+(novel.length?' · '+novel.length:''),'more7')
 return `<div class="readings voyage7">
 ${configuration(d)}
 <article class="choices7">${failure||decisions(d)}</article>
 <article class="award7">${payBar(d)}<small>${novel.length&&!first?'Открыто за вылет':'Итог вылета'}</small>${lines}${more}</article></div>`
}
const panel=(title,body)=>`<article><small>${clean(title)}</small><div class="scroll details7" tabindex="0">${body}</div></article>`
export function changes7(d,earned){
 const a=d.receipt7,fresh=news(d,earned)
 const unlocked=a.opened.map(id=>row('Узел',node(id).title,node(id).cost+' дан.')).join('')
 const info=unlocked?blanks('После рейса хватало данных на каждый из этих узлов по отдельности. Покупка проходит в «Развитии».')+unlocked:
  blanks(a.focus?'Баланс не пересёк цену нового узла.':'Все узлы уже открыты.')
 const advances=rank(d).map(([id,k])=>row('×'+k,by(circuits,id).name)).join('')
 return `<div class="readings profile7">
  ${panel('Данные · '+a.before+' → '+(a.before+d.gain),payoff(d))}
  ${panel('Новые открытия · '+fresh.length,fresh.join('')||blanks('Новых открытий в этом рейсе нет.'))}
  ${panel('Развитие · изучено '+a.owned+' / 25',info+(advances?'<small>Срабатывания связей</small>'+advances:''))}
 </div>`
}
