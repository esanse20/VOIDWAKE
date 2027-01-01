import {darkIcon} from './darkIcons9.js'
import {beasts as specimens9} from '../data/beasts.js'
import {ranks9} from '../data/matter9.js'
import {roles,modules,weapons,by} from '../data/gear.js'
import {maxHP} from './run.js'
import {ico} from './icons.js'
export const clean=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=k=>String(k).padStart(2,'0'),clock=t=>num(Math.floor(t/60))+':'+num(Math.floor(t%60))
const btn=(a,t,c='',off=false,tip='')=>`<button data-a="${a}" class="${c}" ${off?'disabled':''} ${tip?'aria-label="'+clean(tip)+'" title="'+clean(tip)+'"':''}>${t}</button>`
const primary=(a,t,off=false)=>btn(a,t+ico('arrow'),'primary',off)
const link=(a,ic,t,c='',off=false)=>btn(a,ico(ic)+t,c,off)
const head=(tag,title,extra='')=>`<header><div><small>${tag}</small><h1>${title}</h1></div><div class="row">${extra}${link('back','back','Назад','back')}</div></header>`
const cash=r=>`<div class="money">${ico('plus')}${Math.ceil(r.hp)} / ${maxHP(r)} ${ico('credits')}${r.credits} ${ico('parts')}${r.parts}</div>`
const labCost=id=>({cryo:0,marrow:4,diver:5,beacon:6})[id]??(roles.findIndex(x=>x.id===id)+1)
const rare=ranks9,quality=['Производительность','Сбалансированный','Высокий','Максимальный']
const atlas=new Map(modules.map((m,i)=>[m.id,m.nine?((i-66)%8*100/7)+'% '+(Math.floor((i-66)/8)*25)+'%':m.five?((i-50)%4*100/3)+'% '+(Math.floor((i-50)/4)*100/3)+'%':(i%5*25)+'% '+(Math.floor(i/5)*100/9)+'%']))
const art=m=>`<i aria-hidden="true" class="art a${m.rarity}${m.nine?' matter9':m.five?' newItem':''}" data-module="${m.id}" title="${m.name} · ${rare[m.rarity]}" style="background-position:${atlas.get(m.id)}"></i>`
const section=(s,content,c='')=>`<section class="${c}">${s}${content}</section>`
const foot=(left,right)=>`<footer><div class="row">${left}</div><div class="row">${right}</div></footer>`
const meter=(v,cap,color='var(--mint)')=>`<div class="meter"><div style="width:${Math.min(100,v/cap*100)}%;background:${color}"></div></div>`
const stat=(name,v,max)=>`<div class="stat">${name}<b>${v}</b>${meter(parseFloat(v),max)}</div>`
const dot=(n,c='')=>`<span class="tag ${c}">${n}</span>`
const known=(v,id)=>v.codex.includes(id)
const specimen=(v,id)=>by(modules,id)
const slot=(m,suffix='',action='',off=false,c='')=>btn(action,`${art(m)}<div><small>${rare[m.rarity]} &nbsp; / &nbsp; ${m.tags[0]}</small><strong>${m.name}</strong><p>${m.desc}</p></div>${suffix}`,'slot rank'+m.rarity+' '+c,off)
export {num,clock,btn,primary,link,head,cash,labCost,rare,quality,art,section,foot,meter,stat,dot,known,specimen,slot}
export const artGun=id=>`<img draggable="false" class="gunView" src="assets/catalog/w-${id}.png" alt="">`
export const specimenArt=i=>specimens9[i]?.dark?darkIcon(specimens9[i].id,42):`<i aria-hidden="true" class="specimenArt" style="background-position:${(i%4)*100/3}% ${Math.floor(i/4)*100/3}%"></i>`
export const helmet=id=>`<img draggable="false" class="helmView" src="assets/catalog/h-${id}.png" alt="">`
// The art on a connector is always a component that can fulfil that half.
// If several qualify, show the one on the suit before the recipe's default.
export function connector(ids,found,requested){
 const id=found||(ids.includes(requested)?requested:ids[0])
 const item=by(modules,id)||by(roles,id)||by(weapons,id)
 const picture=by(modules,id)?art(item):by(roles,id)?helmet(id):artGun(id)
 return `<i title="${item.name}" class="socket${found?' supplied':''}">${picture}</i>`
}
// The art is part of the current UI only. This dialog never touches gameplay.
export function fullFrame(image,title,body,layout='panorama'){
 const alt=clean(title)
 return `<button type="button" class="viewFrame" aria-label="Рассмотреть иллюстрацию «${alt}»" aria-haspopup="dialog">
  ${image}<i>${ico('enlarge',23)}</i></button>
  <dialog class="stationStill ${layout}" aria-label="${alt}"><div class="stillArt">${image}</div>
   <div class="stillCaption"><strong>${alt}</strong><p>${clean(body)}</p><form method="dialog"><button aria-label="Закрыть иллюстрацию" autofocus>${ico('x',26)}</button></form></div>
  </dialog>`
}
