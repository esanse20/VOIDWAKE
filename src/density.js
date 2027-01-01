// Per-depth envelopes cap optional interactions across every choice of route.
// Movement (paired lifts) and mandatory objectives are accounted separately.
// A linked archive is the consequence of opening a safe, not a second roll.
export const slots=[5,2,3,4,2,3,2,0]
export function furnish(r,area){
 const {world:w}=area
 if(!w.complex||r.roam||r.practice)return
 const n=r.node,d=n.depth??r.depth??0,first=d===0&&r.sector===0
 const inventory=w.sites,find=kind=>inventory.find(q=>q.kind===kind)
 const cache=d===0||d===3||d===5&&n.kind==='cache'
 const keep=new Set(),used=new Map()
 const add=q=>{
  if(!q||keep.size>=slots[d])return
  const room=w.complex.at(q)
  if(!room||used.has(room))return
  used.set(room,q);keep.add(q)
 }
 if(first||d===2||n.kind==='signal')add(find('beacon'))
 if(cache){add(find('cache'));add(find('relay'))}
 const reserve=find('med')||inventory.find(q=>q.kind==='supply'&&q.name==='Резерв смены')
 if(first)add(find('record'))
 if(reserve&&r.edition>=7&&r.contour?.shelter>0){
  reserve.kind='med';reserve.name='Передача медиков';reserve.rescued=true
 }
 add(reserve)
 if(first||d%2===0||n.kind==='ruin'||d===3)add(find('record'))
 if(!first&&d!==3&&d!==5)area.secret=null
 if(area.secret&&used.has(w.complex.at(area.secret)))area.secret=null
 if(!keep.has(w.scan))w.scan=null
 const transit=first||cache||d===2||w.id>=9
 const before=inventory.length
 const chosen=inventory.filter(q=>keep.has(q)||transit&&q.kind==='lift')
 inventory.splice(0,before,...chosen)
 w.supply={old:before,count:keep.size,parts:d===4?1:0,credits:!cache&&d%2===1?6:0}
}
export const terminalAction={shop:'Купить или улучшить снаряжение',repair:'Восстановить корпус',cache:'Открыть контейнер',anomaly:'Изучить разлом',signal:'Ответить на сигнал',ruin:'Прочитать запись'}
export const goalAction={collect:'Забрать образец',lasers:'Отключить излучатель',escape:'Проверить ячейку'}
export function symbolFor(s,q){
 if(q){
  if(q.depot)return 'terminal'
  if(q.kind==='lift')return 'route'
  if(q.kind==='beacon'||q.kind==='relay')return 'terminal'
  if(q.kind==='med')return 'plus'
  if(q.kind==='supply'||q.kind==='cache')return 'prize'
  if(q.kind==='echo'||q.kind==='record')return 'archive'
  return 'box'
 }
 if(s.complete)return 'door'
 if(s.kind==='vault'||s.kind==='cache')return 'box'
 return !s.peaceful?'target':['ruin','signal','anomaly'].includes(s.kind)?'archive':'shop'
}
