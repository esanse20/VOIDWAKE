import {duties} from '../data/expedition.js'
import {fulfilled,note} from './contour.js'

// Room stats and discoveries only count once the room has been banked.
// A restored checkpoint retains both the new balance and its receipt.
const eligible=r=>r.edition>=8&&r.voyage>0&&!r.daily&&!r.roam&&!r.testing&&!r.sandbox&&!r.practice&&!r.trySuit
const due=r=>eligible(r)&&r.contract&&!duties[r.contract].requiresWin&&fulfilled(r)
export function payDuty8(r){
 if(r.dutyPaid8||!due(r))return 0
 const q=duties[r.contract]
 r.dutyPaid8=q.credits
 r.credits+=q.credits
 r.accounts.earned+=q.credits
 note(r,q.name,'Контракт выполнен · +'+q.credits+' кредитов')
 return q.credits
}

// Called inside the same settlement that grants data and retires the run.
export function settleDuty8(v,r,d){
 if(!eligible(r))return
 if(r.dutyStart8)d.dutyStart8=r.dutyStart8
 if(r.dutyPaid8)d.dutyPaid8=r.dutyPaid8
 if(d.win&&d.fulfilled&&duties[r.contract]?.requiresWin){
  d.dutyNext8=v.dutyNext8=duties[r.contract].credits
 }
}

export function checkDutyReceipt8(d,ok){
 if(d.dutyPaid8!==undefined||d.dutyNext8!==undefined){
  const q=duties[d.contract]
  ok(q&&d.fulfilled&&d.training&&!d.daily)
  if(q.requiresWin)ok(d.win&&d.protocols.length&&d.dutyNext8===q.credits&&d.dutyPaid8===undefined)
  else ok(d.dutyPaid8===q.credits&&d.dutyNext8===undefined)
 }
 if(d.dutyStart8!==undefined)ok(d.training&&!d.daily&&d.dutyStart8===duties.abyss.credits)
}

// The reserve survives fixed-loadout daily runs, even if they eventually
// displace the winning receipt from the bounded history.
export function checkDuty8(v,ok){
 const r=v.run,amount=duties.abyss.credits
 if(r){
  ok(r.dutyPaid8===(due(r)?duties[r.contract].credits:undefined))
  if(r.dutyStart8!==undefined)ok(eligible(r)&&r.dutyStart8===amount)
 }
 if(v.dutyNext8!==undefined)ok(v.dutyNext8===amount&&(!r||r.daily))
 if(v.dutyNext8!==undefined||r?.dutyStart8!==undefined){
  const latest=v.history.find(d=>!d.daily)
  ok(v.wins&&v.catalog.done.includes('abyss')&&(latest?latest.dutyNext8===amount:v.history.length===60))
 }
}
