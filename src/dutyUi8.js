import {duties} from '../data/expedition.js'
import {btn} from './components.js'
import {ico} from './icons.js'

function reward8(q,paid=false,compact=false){
 const when=paid?'Начислено':q.requiresWin?'Следующий обычный старт':'При выполнении'
 return `<span class="dutyReward8"><span>${ico('credit',19)}+${q.credits} кредитов${compact&&!q.requiresWin?'':'<i>'+when+'</i>'}</span><span>${ico('data',19)}+${q.gain} данных${compact?'':'<i>В профиль в конце рейса</i>'}</span></span>`
}
export function dutyTile8(id,chosen,v){
 const q=duties[id],locked=q.requiresWin&&!v.wins,active=chosen===id,done=v.catalog.done.includes(id)
 const status=locked?'Заблокирован':active?'Выбран':done?'Выполнен ранее':'Доступен'
 const type=locked?'Нужна первая победа':q.type
 const body=`<span class="dutyLine8"><strong>${q.name}</strong><span>${ico(locked?'lock':active?'check':'arrow',18)}${status}</span></span>
 <span class="dutyType8">${type}<span>Прогресс &nbsp;0 / ${q.target}</span></span>
 <span class="dutyGoal8">${q.desc}</span>${reward8(q,false,true)}`
 return btn('duty:'+id,body,'briefTile dutyTile8'+(active?' pick':''),locked)
}
export function dutySide8(id){
 const q=duties[id]
 return q?`<span class="dutySide8">${q.name}<span>${ico('credit',17)}+${q.credits} кр.${q.requiresWin?' на старт':''} &nbsp; ${ico('data',17)}+${q.gain} данных</span></span>`:'Без обязательств'
}
export function dutyLog8(r){
 const q=duties[r.contract]
 if(!q||!(r.edition>=8))return ''
 return reward8(q,!!r.dutyPaid8)
}
export function dutyReport8(d){
 if(d.dutyPaid8)return ' · +'+d.dutyPaid8+' кредитов в рейсе'
 if(d.dutyNext8)return ' · +'+d.dutyNext8+' кредитов на следующий обычный старт'
 return ''
}

// Triggered by new transactions only. Report and journal renderers stay pure.
export function dutyToast8(toast,notify,receipt,mode){
 const next=mode==='next',start=mode==='start'
 const amount=start?receipt.dutyStart8:next?receipt.dutyNext8:receipt.dutyPaid8
 if(!amount)return
 const name=duties[start?'abyss':receipt.contract].name
 const label=next?'Контракт выполнен · на следующий обычный старт':start?'Стартовая выплата':'Контракт выполнен'
 notify('',3600)
 toast.className='visible dutyToast8'
 toast.innerHTML=`${ico('credit',37)}<span><small>${label}</small>${name}</span><b>+${amount} кредитов</b>`
}
