import {checkReceipt,pageList} from './receipts7.js'
import {validEarnings} from './academy.js'
import {offerID,spareSlots} from './salvage.js'
import {fits,tuneFor,threshold} from '../data/styles.js'
import {ranges,flags,duties,protocols} from '../data/expedition.js'
import {types,missions} from '../data/world.js'
import {trials,formations,mutations} from '../data/threats.js'
import {circuits} from '../data/circuits.js'
import {modules,weapons} from '../data/gear.js'
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)
const n=(x,low=0,high=1e7)=>Number.isInteger(x)&&x>=low&&x<=high
const text=x=>typeof x==='string'&&x.length<=230
const list=(a,test,size=128)=>Array.isArray(a)&&a.length<=size&&a.every(x=>test(x))
const unique=(a,test,size)=>list(a,test,size)&&new Set(a).size===a.length
const linkId=x=>circuits.some(c=>c.id===x)
const one=(dict,x)=>typeof x==='string'&&Object.hasOwn(dict,x)
const checkTune=h=>obj(h)&&Object.entries(h).every(([gun,id])=>weapons.some(w=>w.id===gun)&&tuneFor(gun)?.id===id)
const evolution=(entries,test)=>obj(entries)&&Object.entries(entries).every(([id,x])=>linkId(id)&&test(id)&&['pulse','guard'].includes(x))
const accounts=a=>obj(a)&&['earned','spent','market','medical','repurpose','workbench','grid','stocks','scrapped'].every(k=>n(a[k]))&&
 a.spent===a.market+a.medical+a.repurpose+a.workbench+a.grid+a.stocks
const validProtocol=x=>typeof x==='string'&&Object.hasOwn(protocols,x)
const checkList=x=>unique(x,validProtocol,4)
function checkLine(c){
 return obj(c)&&Object.entries(ranges).every(([k,[a,b]])=>n(c[k],a,b))&&
  unique(c.flags,v=>flags.includes(v),flags.length)&&typeof c.arm==='boolean'
}
function stop(q){
 if(!obj(q)||!one(types,q.kind)||!n(q.sector,0,4)||!n(q.depth,0,7))return false
 return (q.task===''||one(missions,q.task))&&new RegExp('^'+q.depth+'-[012]$').test(q.id)&&
  typeof q.id==='string'&&text(q.label)&&text(q.reason)&&typeof q.failed==='boolean'&&['','safe','bold','shortcut'].includes(q.branch)&&
  (q.trial===''||one(trials,q.trial))&&n(q.credits)&&n(q.hp,0,10000)
}
function inspectLine(c,ok){
 ok(checkLine(c))
 ok(c.ticket===null||checkLine(c.ticket)&&checkList(c.ticket.protocols))
 ok(list(c.changes,v=>Array.isArray(v)&&v.length===3&&n(v[0],0,40)&&text(v[1])&&text(v[2]),180))
 ok(list(c.track,stop,40))
 ok(c.track.every((step,j,rows)=>!j||step.sector*8+step.depth>rows[j-1].sector*8+rows[j-1].depth))
 ok(list(c.deliveries,d=>obj(d)&&n(d.at,1,4)&&['crew','coil','crate'].includes(d.type),20))
 ok(obj(c.jobs)&&Object.entries(c.jobs).every(([k,v])=>['evac','seal','grid','echoes'].includes(k)&&n(v?.won,0,40)&&n(v?.lost,0,40)))
 ok(['fails','found','crossed','bold','breaches'].every(k=>n(c[k],0,255)))
 ok(unique(c.vaults,k=>n(k,0,4),5)&&c.vaults.length===c.found)
 if(c.trail!==undefined)ok(obj(c.trail)&&['medic','coil'].includes(c.trail.id)&&n(c.trail.at,0,39)&&n(c.trail.stage,1,3))
 ok(c.chain===null||obj(c.chain)&&n(c.chain.at,0,40)&&n(c.chain.tone,0,2)&&text(c.chain.from))
}
export function checkCatalog(m,ok){
 ok(obj(m)&&unique(m.links,linkId)&&unique(m.discoveries,id=>flags.includes(id))&&unique(m.done,id=>one(duties,id)))
 ok(unique(m.research,id=>['solar','tide'].includes(id),2)&&n(m.dives)&&n(m.depths,0,m.dives)&&obj(m.records))
 for(const [key,x]of Object.entries(m.records)){
  const ids=key.split('+')
  ok(checkList(ids)&&key===ids.sort().join('+')&&n(x?.attempts)&&n(x?.wins,0,x.attempts)&&n(x?.best,0,40))
  ok(x.attempts>=1&&(!x.wins||x.best===40))
 }
}
export function checkHistory(q,ok){
 ok(validEarnings(q))
 checkReceipt(q,ok)
 ok(typeof q.win==='boolean'&&n(q.cleared,0,40)&&text(q.date)&&text(q.source))
 if(q.contour===undefined){
  ok(q.endState===undefined&&q.mode===undefined&&q.training===undefined)
  return
 }
 inspectLine(q.contour,ok)
 ok(q.contract===''||one(duties,q.contract))
 ok(checkList(q.protocols)&&n(q.progress)&&typeof q.fulfilled==='boolean'&&n(q.credits)&&n(q.dutyGain))
 ok(q.mode===(q.protocols.length?'abyss':q.daily?'daily':'normal')&&!(q.daily&&q.protocols.length))
 ok(fits(q.role,q.specialty)&&accounts(q.accounts)&&checkTune(q.honing)&&evolution(q.evolutions,()=>true))
 ok(q.fulfilled===(!!q.contract&&q.progress>=duties[q.contract].target))
 ok(q.dutyGain===(q.fulfilled?duties[q.contract].gain:0)+(q.win?q.protocols.reduce((sum,k)=>sum+protocols[k].cost,0):0))
 if(q.endState!==undefined){
  const k=q.endState
  ok(!q.win&&obj(k)&&typeof k.risk==='boolean'&&['','guard','raid'].includes(k.support)&&one(types,k.kind))
  ok((k.formation===''||one(formations,k.formation))&&(k.mutation===''||one(mutations,k.mutation))&&(k.trial===''||one(trials,k.trial)))
  ok(n(k.charge,0,100)&&n(k.energy,0,160)&&n(k.dashWait,0,200)&&n(k.skillWait,0,300)&&n(k.time)&&n(k.wave)&&n(k.perfect))
 }
}
export function checkExpedition(r,ok){
 ok(obj(r)&&!r.practice&&!r.roam&&!r.testing&&!r.sandbox&&!r.trySuit)
 ok(r.edition===undefined||[7,8,9].includes(r.edition)&&!r.legacyRoute)
 if(!(r.edition>=9)){
  const foreign=k=>modules.some(m=>m.nine&&m.id===k),bond=k=>circuits.some(c=>c.nine&&c.id===k)
  ok(![...r.mods,...r.cargo||[],...r.offers||[],r.find,...(r.goods||[]).map(g=>g.id)].some(foreign))
  ok(!bond(r.wish)&&!Object.keys(r.uses||{}).some(bond)&&!Object.keys(r.declined||{}).some(foreign))
 }
 ok(r.fresh7===undefined||r.edition>=7&&r.voyage&&pageList(r.fresh7))
 ok(r.daily===undefined||typeof r.daily==='boolean')
 if(r.legacyRoute===true){
  ok(!r.contour&&!r.protocols&&!r.evolutions&&!r.uses&&!r.honing&&!r.specialty&&!r.contract&&!r.support)
  ok(Array.isArray(r.mods)&&Array.isArray(r.cargo)&&[...r.mods,...r.cargo].every(id=>modules.some(m=>!m.five&&m.id===id)))
  return
 }
 ok(r.legacyRoute===undefined&&obj(r.contour))
 inspectLine(r.contour,ok)
 ok(checkList(r.protocols)&&(!r.protocols.length||!r.daily))
 ok(r.legacySlots===undefined&&!r.classicDecks)
 ok((r.contour.ticket===null)===['map','victory'].includes(r.stage))
 if(r.contour.ticket)ok(r.protocols.join(' ')===r.contour.ticket.protocols.join(' '))
 ok(r.contract===''||typeof r.contract==='string'&&Object.hasOwn(duties,r.contract))
 ok(r.packet7===undefined||r.edition>=7&&r.sector===4&&n(r.packet7,1,6)&&(r.stage==='victory'||r.sent&&r.depth===7))
 for(const k of ['aid7','dispatch7'])ok(r[k]===undefined||r.edition>=7&&r[k]===true)
 ok(typeof r.sent==='boolean'&&typeof r.feed==='boolean'&&['','guard','raid'].includes(r.support)&&(!r.support||r.depth===7))
 ok(n(r.forgeUsed,0,2)&&Array.isArray(r.cargo)&&r.cargo.length<=spareSlots&&n(r.accounts?.scrapped))
 ok(fits(r.role,r.specialty)&&accounts(r.accounts))
 ok(unique(r.anomalies,x=>['solar','tide'].includes(x),2))
 ok(obj(r.uses)&&Object.entries(r.uses).every(([id,x])=>linkId(id)&&n(x)))
 ok(evolution(r.evolutions,id=>r.uses[id]>=threshold))
 ok(checkTune(r.honing)&&Object.keys(r.honing).every(id=>r.inventory.includes(id)))
 ok(obj(r.declined)&&Object.entries(r.declined).every(([id,x])=>Boolean(offerID(id))&&n(x,0,100)))
}
