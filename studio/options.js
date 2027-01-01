import {heroClips} from '../src/hero.js'
import {mobClips} from '../src/monsters.js'
import {intent,mutations} from '../src/intents.js'
import {weapons,by} from '../data/gear.js'
import {coatings} from '../data/coatings.js'
import {levels} from '../data/world.js'
import {clean} from '../src/components.js'
import {decks,samples} from './field.js'

export function heroMoves(c){
 return heroClips.filter(move=>move.id!=='reload'||by(weapons,c.weapon).cell)
}
export function normalize(kind,item,c){
 if(kind==='crew'&&!heroMoves(c).some(m=>m.id===c.clip))c.clip='idle'
 if(kind==='boss'){
   if(c.clip==='phase'&&c.phase===1)c.phase=2
   if(!item.patterns[c.phase-1].includes(c.action))c.action=''
 }
 if(kind==='beasts'&&item.id!=='morph')c.phase=1
}
const group=(label,content)=>`<fieldset><legend>${label}</legend>${content}</fieldset>`
const color=x=>'#'+x.toString(16).padStart(6,'0')
const rows=list=>list.map(([id,name])=>({id,name}))
export function options(kind,item,c,field){
 const choice=(key,label,list,current=c[key])=>`<label for="opt-${key}">${label}</label><select data-opt="${key}" id="opt-${key}">${list.map(({id,name})=>
  `<option value="${clean(id)}" ${String(current)===String(id)?'selected':''}>${clean(name)}</option>`
 ).join('')}</select>`
 const check=(key,label)=>`<label class="inline"><input id="opt-${key}" type="checkbox" data-opt="${key}" ${c[key]?'checked':''}>${label}</label>`
 const pair=(key,values)=>`<div class="switch">${values.map(([id,label])=>
   `<button type="button" id="opt-${key}-${id}" data-opt="${key}" value="${id}" aria-pressed="${c[key]===id}">${label}</button>`).join('')}</div>`
 let html=''
 if(kind==='crew'){
  const swatches=coatings.map(p=>{
   const strip=p.chips.map((value,i)=>`${color(value)} ${i*25}% ${(i+1)*25}%`).join(',')
   return `<button data-opt="paint" id="opt-paint-${p.id}" value="${p.id}" aria-label="${p.name}" title="${p.name}" aria-pressed="${c.paint===p.id}"><i style="background:linear-gradient(112deg,${strip})"></i></button>`
  }).join('')
  html+=group('Костюм',
    choice('clip','Движение',heroMoves(c))+choice('weapon','Оружие',weapons)+
    `<label>Покрытие · ${by(coatings,c.paint).name}</label><div class="swatches">${swatches}</div>`+
    check('pack','Навесные модули'))
 }
 if(kind==='beasts'||kind==='boss'){
  const boss=kind==='boss'
  const clips=boss?[...mobClips,{id:'phase',name:'Смена фазы'}]:mobClips
  let body=choice('clip','Движение',clips)
  if(boss){
    const stages=[1,2,3].filter(id=>id!==1||c.clip!=='phase').map(id=>({id,name:'Фаза '+id}))
    body+=choice('phase','Состояние',stages)
    if(c.clip==='attack')body+=choice('action','Приём',[{id:'',name:'По очереди'},...item.patterns[c.phase-1].map(id=>({id,name:intent[id]?.[0]||id}))])
  }else{
    if(item.id==='morph')body+=choice('phase','Оболочка',rows([[1,'До линьки'],[2,'После линьки']]))
    body+=check('elite','Элитная особь')
    if(c.elite)body+=choice('variant','Мутация',mutations.slice(1).map(([name],i)=>({id:i+1,name})))
  }
  html+=group(boss?'Цикл стража':'Поведение',body)
 }
 if(kind==='signs')html+=group('Гравировка',check('active','Активный знак'))
 if(kind==='decks'){
   const examples=samples(item.sector)
   const level=Array.from({length:levels.length+1},(_,id)=>({id,name:id?'Ступень '+id:'Базовая'}))
   const pick=field.s.run.roam&&examples.some(e=>e.id===c.seed)?c.seed:''
   html+=group('Генератор',
    `<label for="seed">Код мира</label><div class="split"><input id="seed" autocomplete="off" type="text" maxlength="64" value="${clean(c.seed)}"><button id="generate" title="Открыть по коду" aria-label="Открыть по коду">↵</button></div>`+
    choice('level','Сложность маршрута',level)+choice('room','Отсек',field.list)+
    choice('example','Примеры планировок',[{id:'',name:'Выбрать план…'},...examples],pick))
   html+=group('Позиция',choice('point',clean(field.title),field.marks)+(field.s.world?check('wing','Открыть секретное крыло'):''))
 }
 if(kind==='fx')html+=group('Полигон',choice('region','Палуба',decks))
 if(!field){
  const light=kind==='signs'?'':pair('light',[['studio','Обычный'],['field','Боевой']])+
    choice('material','Материал',rows([['real','Исходный'],['clay','Глина'],['wire','Каркас'],['normal','Нормали'],['form','Силуэт']]))
  const bg=choice('bg','Фон',rows([['graph','Сетка'],['night','Ночной'],['white','Светлый']]))
  html+=group(kind==='signs'?'Контраст':'Освещение',light+bg+(['crew','beasts','boss'].includes(kind)?check('base','Плоскость опоры'):''))
 }
 return html
}
