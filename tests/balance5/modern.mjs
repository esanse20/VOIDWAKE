// Commands only. This file handles 5.0 menus and missions not present in 4.0.
// The matched grid never buys an extra service or activates a specialty.
import assert from 'node:assert/strict'
export async function install(game){
 for(const path of ['data/styles','data/expedition','data/signals','data/transmissions','src/contour','src/provisions','src/systems','tests/fieldwork']){
  Object.assign(game,await game.lib(path))
 }
 game.actualPilot=(await game.lib('tests/pilot')).pilot
}
export function newConfig(game,trial){
 if(!game.modern)return {}
 const {job,policy,role}=trial
 let specialty='',protocols=[],contract=''
 if(job==='builds'){
  const pick=['first','second'].indexOf(policy)
  if(pick>=0)specialty=game.matching(role)[pick].id
 }
 if(job==='protocols'){
  protocols=Object.keys(game.protocols).filter((k,i)=>Number(policy)&(1<<i))
  if(protocols.length)contract='abyss'
 }
 if(job==='duties'){
  contract=policy
  if(policy==='abyss')protocols=['hounds']
 }
 return {specialty,protocols,contract}
}
export function pilotExtension(game,s,trial,control){
 if(!game.modern)return null
 const decision=s.mission?game.actualPilot:control
 if(trial.job==='duties'&&trial.policy==='bridge'&&!s.run.depth||
    trial.job==='builds'&&trial.policy==='transfer'&&s.target){
  const trip={}
  return area=>game.fieldSurvey(area,decision(area),trip)
 }
 return decision
}
// This is the only compulsory new action in the matched 5.0 grid. An
// overflow slot is retired only when a new module really enters storage.
function least(game,r){
 return [...r.cargo].sort((a,b)=>game.control.gain(r,a)-game.control.gain(r,b)||
   game.by(game.modules,a).rarity-game.by(game.modules,b).rarity)[0]
}
export function discard(game,r){
 return game.modern&&game.packed(r)?least(game,r):undefined
}
export function chooseDoor(game,r,trial,opts){
 if(!game.modern)return
 const {job,policy}=trial
 if(job==='reuse')return opts.find(n=>n.branch==='shortcut')||opts.find(n=>n.branch==='safe')
 if(job==='duties'){
  if(policy==='medic')return opts.find(n=>n.kind==='rescue'||n.task==='evac')
  if(policy==='route')return opts.find(n=>n.branch==='bold')
 }
}
export function mapAction(game,r,trial,record){
 if(!game.modern)return
 const {job,policy}=trial
 if(!['outfit','builds','duties','protocols','reuse','outfitSample'].includes(job))return
 const purchase=id=>{
  const offer=game.supplyMenu(r).find(o=>o.id===id)
  if(!offer||offer.reason)return false
  const credits=r.credits
  assert.ok(record('service:'+id,id,()=>game.provision(r,id)))
  assert.equal(credits-r.credits,offer.price)
  return true
 }
 if(job==='reuse'&&r.cargo.length&&r.depth===4&&policy!=='leave'){
  const item=least(game,r)
  if(policy==='scrap')record('scrap',item,()=>game.recycle(r,item))
  if(policy==='reclaim')record('reclaim',item,()=>game.reclaim(r,item))
 }
 // Service priorities are fixed before the first replay. The ordinary pilot
 // repairs with parts first. Leave a budget for one module if still early.
 if(game.maxHP(r)-r.hp>=30)purchase('aid')
 if(r.contour.grid<0&&r.credits>=350)purchase('grid')
 if(!r.honing[r.weapon]&&(r.credits>=308||r.depth===7&&r.sector>=2))purchase('tune')
 if(r.depth===7){
  const raid=policy==='breach'&&r.hp>=game.maxHP(r)*.70
  if(!raid||!purchase('raid'))purchase('guard')
  if(r.sector===4||r.credits>=580)purchase('report')
 }
 if(job==='builds'&&policy==='trial'&&r.depth===7&&game.trialNow(r)?.open){
  assert.ok(record('special-trial',game.trialNow(r).id,()=>game.armTrial(r)))
 }
 if(job==='builds'&&['first','second','pulse','guard'].includes(policy)||job==='duties'||job==='protocols'){
  const mode=policy==='guard'?'guard':'pulse'
  for(const {id} of game.linked(r))if(game.reactionReady(r,id)){
   assert.ok(record('branch:'+mode,id,()=>game.chooseBranch(r,id,mode)))
  }
 }
}
export function purchaseExtension(){}
export function answerOptions(game,r){
 const event=game.by(game.events,r.event)
 return game.modern?game.replies(r,event):event.options
}
export function settle(game,r,s){
 game.bank(s)
 if(s.done!=='death'&&s.found&&!r.looted){r.looted=true;r.credits+=45;r.research++;r.secrets++}
}
export function wrapUp(game,r,report,ledger,rig,duels){
 if(!game.modern)return {}
 const {jobs,flags,grid,spores,cells,keys,shelter,crossed,bold,fails}=r.contour
 assert.ok(r.cargo.length<=game.spareSlots)
 assert.equal(r.contour.track.length,r.cleared)
 assert.equal(report.fulfilled,game.fulfilled(r))
 assert.equal(report.dutyGain,game.grade(r))
 assert.equal(report.accounts.spent,ledger.reduce((a,x)=>a-Math.min(0,x[3]),0),'expense ledger mismatch: '+r.seed+' '+r.role)
 assert.equal(report.accounts.earned,ledger.reduce((a,x)=>a+Math.max(0,x[3]),0),'income ledger mismatch: '+r.seed+' '+r.role)
 return {rig,duels,accounts:report.accounts,honing:r.honing,evolutions:r.evolutions,
  signalCount:game.signals(r).length,progress:report.progress,fulfilled:report.fulfilled,
  dutyGain:report.dutyGain,gain:report.gain,mode:report.mode,uses:r.uses,
  contour:{jobs,flags,grid,spores,cells,keys,shelter,crossed,bold,fails}}
}
