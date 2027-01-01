import {coating,coatings,wearable} from '../data/coatings.js'
import {feats} from '../data/perks.js'
import {by,roles,weapons} from '../data/gear.js'
import {btn,head,primary,artGun,num,section,foot} from './components.js'
import {ico} from './icons.js'
const swatch=p=>'<i class="swatch">'+p.chips.slice(0,3).map(color=>'<i style="background:#'+color.toString(16).padStart(6,'0')+'"></i>').join('')+'</i>'
export const paintLink=v=>btn('paints',swatch(coating(v.paint))+'Покрытия','paintLink')
export function paints({v,c}){
 const active=coating(v.paint),selected=coating(c.paint)
 const id=selected.id,owned=wearable(v,id)
 const feat=by(feats,id)
 const top=head('Ангар &nbsp; / &nbsp; '+by(roles,c.role).name,'Покрытия','<small>Мастерская &nbsp; / &nbsp; 07</small>')
 const rail='<div class="roleRail"><small>Палитра &nbsp; / &nbsp; '+num(v.feats.length+1)+' из 06</small>'+coatings.map(p=>btn('paint:'+p.id,swatch(p)+p.name+(!wearable(v,p.id)?ico('lock',20):p===active?ico('check',22):''),p===selected?'pick':'')).join('')+'</div>'
 const details=`<div class="roleInfo enamel">
  <small>${ico(owned?'check':'lock',20)} ${owned?active===selected?'Нанесено':'В мастерской':'Предпросмотр'}</small>
  <h2>${selected.name}</h2><p>${selected.story}</p>
  ${feat?`<div class="split"><small>${ico('target',22)} ${feat.name}</small><p>${feat.desc}</p></div>
  <div class="paintPrize">${artGun(feat.gun)}<div><small>Оружие допуска</small><strong>${by(weapons,feat.gun).name}</strong></div></div>`:''}
 </div>`
 const turn=`<div class="turn">${btn('turn:-1','‹','square',false,'Повернуть влево')}<small>ОБЗОР МОДЕЛИ</small>${btn('turn:1','›','square',false,'Повернуть вправо')}</div>`
 const actions=foot('Покрытие меняет только внешний вид всех шести костюмов.',primary('applyPaint',!owned?'Нужен допуск':active===selected?'Уже нанесено':'Нанести покрытие',!owned||active===selected))
 return section(top,rail+details+turn+actions,'hangarBay paintBay')
}

