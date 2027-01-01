import {doctrine,deployment} from '../data/fieldcraft.js'
import {coating} from '../data/coatings.js'
import {paintLink} from './coatingUi.js'
import {clean,num,btn,primary,link,head,cash,art,section,foot,slot,artGun,helmet,connector} from './components.js'
import {roles,weapons,modules,by} from '../data/gear.js'
import {equipmentState,equipmentNote,comparison,difference} from './value7.js'
import {availableLink,circuits,signature,linked,additions} from '../data/circuits.js'
import {skillText} from '../data/styles.js'
import {anomalies,technique,contracts,feats} from '../data/perks.js'
import {rules,sectors} from '../data/world.js'
import {tuneButtons,installed} from './briefing.js'
import {signals} from '../data/transmissions.js'
import {ico} from './icons.js'
import {build} from './sim.js'
import {capacity} from './salvage.js'
export function permitted(v,id,lab=false){
 return lab||v.weapons.includes(id)||v.roles.some(r=>by(roles,r).weapon===id)
}
const origin=(v,id)=>{
 const feat=feats.find(q=>q.gun===id),role=roles.find(q=>q.weapon===id)
 return feat?feat.desc:role?'Откройте костюм «'+role.name+'».':'Найдите оружие в экспедиции.'
}
const units=value=>String(value).replace('.',',')
const damage=w=>w.dmg+(w.id==='scatter'?' × 7':w.id==='bio'?' × 2':'')
export const gunSpecs=w=>[damage(w),units(w.rate)+' с',units(w.range)+' м']
function bench(v,w,selected,allowed,index){
 const current=w.id===selected.id,base=gunSpecs(selected)
 const matrix=gunSpecs(w).map((value,k)=>`<div><span>${['Урон','Интервал','Дальность'][k]}</span>
 <b>${value}</b>${current?'':`<em>${base[k]}</em>`}</div>`).join('')
 return `<article class="armFocus" id="compare-${w.id}" ${current?'':'hidden'} style="--metal:#${w.color.toString(16).padStart(6,'0')}">
   <div class="line"><small>${num(index+1)} &nbsp; / &nbsp; ${w.tag}</small><small>${!allowed?ico('lock',18)+'Нет допуска':current?ico('check',20)+'Установлено':'Доступно'}</small></div>
   <div class="armWindow">${artGun(w.id)}</div>
   <h2>${w.name}</h2><p>${w.desc}</p>
   <div class="armMatrix">${matrix}</div>
   ${current?'<span>Базовые значения до установки модулей</span>':`<span>Вторая строка · «${selected.name}»</span>`}
   <aside>${ico(allowed?w.id:'lock',22)}${allowed?doctrine[w.id].job+` · ${doctrine[w.id].reach} м`:origin(v,w.id)}</aside>
 </article>`
}
export function armory({v,c}){
 const count=weapons.filter(w=>permitted(v,w.id,c.range)).length
 const selected=by(weapons,c.weapon)||weapons[0]
 const entries=weapons.map((w,i)=>{
   const live=permitted(v,w.id,c.range)
   const mask=!live?ico('lock',20):w===selected?ico('check',22):''
   return `<div data-preview="${w.id}" ${!live?'tabindex="0" role="group" aria-label="'+clean(w.name+'. '+origin(v,w.id))+'"':''}>
    ${btn('chooseGun:'+w.id,`<em>${num(i+1)}</em>${mask}${artGun(w.id)}<strong>${w.name}</strong>`,'armEntry'+(w===selected?' pick':''),!live)}
    </div>`
 }).join('')
 const sheets=weapons.map((w,i)=>bench(v,w,selected,permitted(v,w.id,c.range),i)).join('')
 return section(head('Ангар &nbsp; / &nbsp; '+num(count)+' из '+weapons.length,'Арсенал',link('merits','target','Допуски')),
 `<div class="armBay"><div class="armRack">${entries}<aside><b>${c.range?'Свободный выбор':'Сменное оружие'}</b><p>${c.range?'На полигоне открыто всё. Результат боя не меняет профиль.':'Оружие, добытое в спуске, доступно в следующем вылете.'}</p></aside></div>
 <div class="armCompare" aria-live="polite">${sheets}</div></div>`,'armoryPanel')
}
// Preview never writes to the run, the current hangar choice or the saved arsenal.
export function previewArm(event){
 const target=event.target.closest('[data-preview]')
 if(!target)return
 const panel=target.closest('.armBay')
 const next=panel.querySelector('#compare-'+target.dataset.preview)
 if(!next||!next.hidden)return
 panel.querySelector('.armFocus:not([hidden])').hidden=true
 next.hidden=false
}
export function merits({v,c}){
 const cards=feats.map(f=>{
   const done=v.feats.includes(f.id),w=by(weapons,f.gun)
   return `<article class="license ${done?'earned':''}"><div>${artGun(w.id)}</div><small>${ico(done?'check':'target',20)}${w.name}</small>
   <strong>${f.name}</strong><p>${f.desc}</p><b>${(done?'✓ ':'')+'Эмаль «'+coating(f.id).name+'»'}</b></article>`
 }).join('')
 return section(head('Освоено &nbsp; / &nbsp; '+num(v.feats.length)+' из '+num(feats.length),'Оружейные допуски',c.range?'':paintLink(v)),
 `<div class="licenses">${cards}</div>`+foot('При любом исходе. Первый допуск к уже открытому оружию даёт ещё 2 ед. данных.',link('back','back','Вернуться')),'licensesPanel')
}
function stats(r,s,b){
 const pct=x=>Math.round(x*100)+'%'
 const damage=Math.round(b.weapon.dmg*b.power)
 const rows=[
 ['Урон',b.weapon.id==='scatter'?damage+' × 7':b.weapon.id==='bio'?damage+' × 2':damage],
 ['Интервал',(b.weapon.rate*(b.has('rapid')?.86:1)*(r.pact==='haste'?.8:1)).toFixed(2)+' с'],
 ['Крит. шанс',pct(b.crit)],['Энергия',b.energyMax],['Щит',b.shieldMax],
 ['Рывок',b.dashMax.toFixed(2)+' с'],['Навык',b.skillMax.toFixed(2)+' с'],['ПКМ',b.altCost+' эн.']
 ]
 return `<div class="specSheet">${rows.map(([t,v])=>`<span>${t}<b>${v}</b></span>`).join('')}</div>`
}
const association=(r,id)=>{
 const active=linked(r).filter(c=>c.a.includes(id)||c.b.includes(id))
 return active.map(c=>c.name).join(' · ')
}
function rack(r,c,canEdit){
 if(!r.cargo?.length)return '<div class="kitEmpty">'+ico('box',56)+'<p>В резерв попадают находки сверх '+capacity(r)+' активных модулей. Между отсеками их можно бесплатно менять местами.</p></div>'
 const held=r.cargo.includes(c.swap)?c.swap:r.cargo[0]
 const m=by(modules,held)
 const fits=additions(r,held).map(q=>q.name)
 return `<div class="swapHint">${canEdit?'Выберите находку слева, затем заменяемый модуль справа.':'Установку можно изменить на карте маршрута.'}</div>
 <div class="swapBay"><div class="scroll"><small>Резерв</small>
 ${r.cargo.map(id=>btn('swapSelect:'+id,art(by(modules,id))+by(modules,id).name,'swapOption '+(id===held?'pick':''))).join('')}</div>
 <div><small>На костюме</small><article class="swapFocus">${art(m)}<div><b>${m.name}</b><p>${m.desc}</p>
 <em>${fits.length?'Возможная связь · '+fits.join(', '):m.tags[0]}</em></div></article>
 <div class="swapGrid">${r.mods.map(id=>{
  const item=by(modules,id),proposed=r.mods.map(k=>k===id?held:k)
  const {lost,gained}=difference(r,proposed)
  const hint=[...lost.map(q=>'−'+q.name),...gained.map(q=>'+'+q.name)].join(' · ')||'Поменять местами'
  return btn('swap:'+id,art(item)+`<div><b>${item.name}</b><em>${hint}</em></div>`,'swapOption'+(lost.length?' lost':''),!canEdit,item.desc+' '+hint).replace('<button ','<button data-tip="'+clean(item.name+'. '+item.desc+' '+hint)+'" ')
 }).join('')}</div></div></div>`
}
const one=id=>by(modules,id)?.name||by(roles,id)?.name||by(weapons,id)?.name
function fieldcraft(r,active,canPin){
 if(r.legacyRoute)return ''
 const profile=doctrine[r.weapon]
 const list=profile.paths.map(({title,link,ids,move})=>{
  const c=by(circuits,link),live=active.includes(c)
  const detail=ids.map(id=>`<span class="${r.mods.includes(id)?'fitted':r.cargo?.includes(id)?'owned':''}">${one(id)}</span>`).join(' + ')
  const pin=canPin&&!live?btn('pin:'+link,ico('target',14)+(r.wish===link?'Снять отметку':'Искать связь'),'pathPin'+(r.wish===link?' pick':'')):''
  return `<article><div><strong>${title}</strong>${pin}</div><small>${c.name} ${live?' · работает':''}</small><div class="pathGear">${detail}</div><p>${move}</p></article>`
 }).join('')
 return `<div class="tactics7"><div class="tip7"><b>${profile.job} &nbsp;·&nbsp; ${profile.reach} м</b><span>${profile.cabin}</span></div>${list}</div>`
}
function reactions(r,s){
 const canPin=!s&&['map','shop'].includes(r.stage)
 const exists=id=>id===r.weapon||id===r.role||r.mods.includes(id)
 const active=linked(r)
 const part=id=>`<span class="${exists(id)?'has':''}">${one(id)}</span>`
 return `${fieldcraft(r,active,canPin)}<div class="linkTable">${circuits.filter(q=>availableLink(r,q)&&(!r.legacyRoute||!by(modules,q.a[0])?.five)).sort((a,b)=>+active.includes(b)-+active.includes(a)).map(q=>{
  const count=(r.stats?.links[q.id]||0)+(s?.stats.links[q.id]||0)
  return `<article class="reaction ${active.includes(q)?'live':''} ${r.wish===q.id?'tracked':''}">
   <div><strong>${q.name}</strong><b>${active.includes(q)?'Активна':r.wish===q.id?'Отмечена':count?'Ранее':'Схема'}${count?' · '+count+' сраб.':''}</b></div>
   <div class="paths"><div class="contacts" aria-hidden="true">${connector(q.a,q.a.find(exists))}<i></i>${connector(q.b,q.b.find(exists))}</div>
   <div class="reactionParts">${q.a.map(part).join(' / ')} + ${q.b.map(part).join(' / ')}</div></div>
   <p>${q.desc}</p>${tuneButtons(r,q,s,active.includes(q))}${canPin?btn('pin:'+q.id,ico('target',17)+(r.wish===q.id?'Снять отметку':'Искать в наградах'),'wishLink'):r.wish===q.id?'<small>Выбранная схема</small>':''}</article>`
 }).join('')}</div>`
}
export function journal({r,sim:s,c}){
 const b=build(r),p=s?.p,canEdit=!s&&r.stage==='map'
 const active=linked(r)
 const rank=`<div class="kitRole">${helmet(r.role)}<div><small>${b.role.name}</small><strong>${b.weapon.name}</strong></div></div>`
 const guns=`<div class="rackGuns">${r.inventory.map(id=>btn('equip:'+id,artGun(id)+by(weapons,id).name,r.weapon===id?'pick':'',!canEdit||r.weapon===id).replace('<button ','<button data-tip="'+clean(r.weapon===id?'В руках':comparison(r,{w:by(weapons,id)}).summary)+'" ')).join('')}</div>`
 const powers=[...installed(r),[b.role.skill,r.tech?technique(r)[1]:skillText(b.role,r.specialty)],r.legacyRoute&&r.role==='titan'?['Рубеж','При активном щите волна наносит 52 урона каждые 0,8 с. Щит начинает восстанавливаться сразу после удара.']:signature[r.role],r.pact&&contracts[r.pact],r.field&&anomalies[r.field]].filter(Boolean)
 const sidebar=rank+guns+`<p>${b.weapon.desc}</p>${stats(r,s,b)}<small>Позиция</small><p>${deployment[r.role][0]} ${deployment[r.role][1]}</p>${powers.map(([t,d])=>'<small>'+t+'</small><p>'+d+'</p>').join('')}<small>Маршрут</small><p>${clean(r.seed)} · ${rules[r.rule]}</p>`
 const items=r.mods.map(id=>{
  const m=by(modules,id),line=[association(r,id),equipmentState(s,id)].filter(Boolean).join(' · ')
  return slot(m,'<em>'+line+'</em>').replace('<button ','<button data-tip="'+clean(m.name+'. '+equipmentNote(r,id))+'" ')
 }).join('')
 const unbanked=s?.discovery&&!s.discovery.banked?s.discovery.log:[]
 const log=unbanked.length?[...r.log,...unbanked]:r.log
 const found=signals({log})
 const tabs=[['on','На костюме '+r.mods.length+'/'+capacity(r)],['spare','Резерв '+(r.cargo?.length||0)],['links','Связи '+active.length],['log','Журнал '+log.length]]
 const tab=tabs.some(q=>q[0]===c.kitTab)?c.kitTab:'on'
 const note=tab==='on'?`<div class="slots">${items||'<div class="kitEmpty">'+ico('box',56)+'<p>Выберите артефакт после первого боя или купите его у торговца.</p></div>'}</div>`
 :tab==='spare'?rack(r,c,canEdit)
 :tab==='links'?reactions(r,s)
 :`<div class="logPage">
   <div class="trackLog"><small>Записи смены &nbsp; / &nbsp; ${found.length} из 5</small>
    <div>${sectors.map(([name],i)=>`<span class="${found.includes(i)?'heard':r.sector===i?'live':''}" title="${name}">${ico(found.includes(i)?'check':'ruin',21)} ${num(i+1)}</span>`).join('')}</div>
    <p>${found.length===5?'Пятый сигнал принят. В Ядре вас ждёт ещё один выбор.':'Найдите по одной записи за служебным мостом каждого сектора за один спуск. Закончите отсек, чтобы сохранить сигнал.'}</p>
   </div>
   ${log.map(([x,y],j)=>'<article><small>'+num(j+1)+' · '+clean(x)+'</small><p>'+clean(y)+'</p></article>').join('')||'<p>Здесь появятся записи смены и последствия решений у терминалов.</p>'}</div>`
 return section(head('Экспедиция &nbsp; / &nbsp; '+(canEdit?'Монтаж открыт':'Осмотр'),'Сборка',cash({...r,hp:p?p.hp:r.hp})),
 `<div class="journal"><div class="kitSide scroll">${sidebar}</div><div class="kitMain">
  <div class="kitTabs">${tabs.map(([id,n])=>btn('kit:'+id,(id==='links'?ico('link',18):'')+n,tab===id?'pick':'')).join('')}</div><div class="kitContents scroll">${note}</div>
 </div></div>`,'equipmentPanel')
}
