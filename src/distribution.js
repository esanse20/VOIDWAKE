import {bonusWeight} from './academy.js'
import {head,foot,section,primary,art,artGun,clean} from './components.js'
import {appeal,present} from './salvage.js'
import {ico} from './icons.js'
export function pickInfo(r,id){
 const q=present(r,id)
 if(id==='care')return 'Отказы не снижают доступность лечения.'
 const times=r.declined?.[id]||0
 const accent=q.m?bonusWeight(r,q.m):1,weight=Math.round(100*appeal(r,id)*accent)
 const which=q.m?'Вес среди модулей':'Приоритет в свободном слоте'
 return 'Отказов · '+times+'. '+which+' · '+weight+'% от обычного.'+(accent>1?' Учтён профиль.':'')
}
export function distribution({r}){
 const top=head('Терминал выдачи &nbsp; / &nbsp; Текущая подборка','Как выбираются награды')
 const cards=r.offers.map(id=>{
  const q=present(r,id)
  const sprite=q.m?art(q.m):q.w?artGun(q.w.id):ico(q.icon||'grid',32)
  return '<article>'+sprite+'<div><strong>'+clean(q.name)+'</strong><p>'+pickInfo(r,id)+'</p></div></article>'
 }).join('')
 const restricted=r.protocols.includes('salvage')
 const slots=(r.difficulty>=8?2:3)-Number(restricted)
 return section(top,`<div class="distributionGrid"><div><small>На этой выдаче · до ${slots} карт</small>
 <p>${r.difficulty>=8?'Ступень 8 и выше оставляет две карты. ':'Обычно доступны три карты. '}${restricted?'«Недостача» убирает ещё одну. ':''}Любой выбор завершает выдачу. Продажа всего набора даёт 40 кредитов.</p>
 ${cards}</div><div class="oddsInfo">
 <small>Что меняют отказы</small><p>Продажа или замена отмечает все карты. Когда вы берёте одну, отказы от неё сбрасываются. У остальных прибавляется один отказ.</p>
 <p>После двух отказов вес падает до 36%, после трёх до 18%, после четырёх до 12%. Минимум 9%. Лечение сохраняет приоритет. Особый предмет может вернуться, если остались пустые места.</p>
 <small>Как читать проценты</small><p>Доля показывает изменение веса одной карты. Итоговый шанс зависит от остальных кандидатов. У модуля с меткой оружия вес втрое выше, у детали закреплённой схемы — в 2,6 раза. Элитная охрана повышает вес редких модулей.</p>
 </div></div>`+foot('<div class="logline">Повторная выдача стоит 3 детали. Оплата пройдёт, только если заменится весь набор.</div>',primary('back','К наградам')),'drawInfo')
}
