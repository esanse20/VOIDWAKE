import {roles,weapons,modules} from '../data/gear.js'
import {beasts,bosses} from '../data/beasts.js'
import {sectors,medals} from '../data/world.js'
import {art,clean,specimenArt} from '../src/components.js'
import {ico,paths} from '../src/icons.js'
import {seal} from '../src/seals.js'
import {decks,effects} from './field.js'

const labels={floe:'Кристалл',valve:'Клапан',
 lab:'Полигон',shelf:'Склад',aperture:'Диафрагма',capsule:'Капсула',hunt:'Охота',hangar:'Ангар',
 flightLog:'Бортжурнал',archive:'Архив',staff:'Экипаж',energy:'Энергия',cross:'Встреча',elite:'Мутация',
 grid:'Лаборатория',plus:'Лазарет',shop:'Обменник',ruin:'Руины',orbit:'Разлом',shield:'Защита',
 target:'Мишень',box:'Тайник',radio:'Сигнал',boss:'Страж',ghost:'Призрак',dash:'Рывок',
 arrow:'Дальше',lock:'Закрыто',check:'Готово',sound:'Звук',mute:'Тишина',full:'Во весь экран',
 data:'Данные',credits:'Кредиты',enlarge:'Увеличить',back:'Вернуться',x:'Закрыть',
 crown:'Победа',settings:'Настройки',map:'Карта',clock:'Время'
}
const symbols=[
 ...Object.keys(paths).map(id=>{
  const w=weapons.find(w=>w.id===id),b=bosses.find(b=>'boss'+b.sector===id)
  return {id,name:w?.name||b?.name||labels[id]||id,group:w?'Оружие':b?'Страж':'Приборы',mark:()=>ico(id)}
 }),
 ...medals.map((name,i)=>({id:'m'+i,name,group:'Отличие',mark:on=>seal(i,on)}))
]
export const groups=[
 ['crew','Экипаж',roles],['arms','Оружие',weapons],['beasts','Противники',beasts],
 ['boss','Стражи',bosses],['parts','Модули',modules],['signs','Знаки',symbols],
 ['fx','Эффекты',effects],['decks','Сектора',decks]
].map(([id,name,items])=>({id,name,items}))

export const indexOf=(list,item)=>String(list.indexOf(item)+1).padStart(2,'0')
function thumb(group,item){
 const badge=x=>'<i aria-hidden="true" class="badge">'+x+'</i>'
 switch(group.id){
  case 'crew':return `<img alt="" src="../assets/catalog/h-${item.id}.png">`
  case 'arms':return `<img alt="" src="../assets/catalog/w-${item.id}.png">`
  case 'parts':return art(item)
  case 'beasts':return specimenArt(group.items.indexOf(item))
  case 'signs':return badge(item.mark(true))
  case 'decks':return `<img alt="" class="region" src="../assets/art/orbit${item.sector}.webp">`
  case 'boss':return badge(ico('boss'+item.sector,35))
  case 'fx':if(item.role)return thumb({id:'crew'},item.role)
 }
 return badge(indexOf(group.items,item))
}
export function line(group,item,active){
 const small=item.skill||item.tag||item.tags?.[0]||item.group||
   (group.id==='decks'?'Сектор '+indexOf(decks,item):sectors[item.sector]?.[0])
 return `<button type="button" aria-pressed="${active}" data-item="${item.id}">${thumb(group,item)}<span>${clean(item.name)}<small>${clean(small)}</small></span></button>`
}

// Same SVG paths as the HUD. Rendering at 768px also permits a high-DPI PNG
// export from the common WebGL viewport without external image references.
export function glyphSVG(item,on){
 const ink=on?'#73f4d9':'#91a7b3'
 return item.mark(on)
  .replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" color="'+ink+'" ')
  .replace(/width="\d+" height="\d+"/,'width="768" height="768"')
  .replaceAll('currentColor',ink)
}
