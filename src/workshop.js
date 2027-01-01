import {priceFor} from '../data/matter9.js'
import {carries} from './academy.js'
import {hasFlag} from '../data/expedition.js'
import {tally} from './provisions.js'
import {tradeFactor,note} from './contour.js'
import {availableLink,circuits,linked} from '../data/circuits.js'
import {modules,by} from '../data/gear.js'
import {research} from '../data/world.js'
import {allMods,stash} from './salvage.js'

// Independent of the random draw. A fabricator only supplies the missing half of
// an installed circuit. A gun in storage cannot stand in for one in the player's hand.
export function plan(r,id){
 const c=by(circuits,id)
 if(!availableLink(r,c)||r.legacyRoute&&by(modules,c.a[0])?.five)return
 const has=k=>r.mods.includes(k)||r.role===k||r.weapon===k
 const left=c.a.find(has),right=c.b.find(has)
 if(left&&right)return {c,state:'live',left,right}
 if(!left&&!right)return {c,state:'empty'}
 const need=left?c.b:c.a
 const spare=need.find(k=>r.cargo?.includes(k))
 if(spare)return {c,state:'spare',m:by(modules,spare),left,right}
 const m=need.map(k=>by(modules,k)).find(m=>m&&(!research.includes(m.id)||r.unlocked?.includes(m.id)))
 if(!m)return {c,state:'blueprint',left,right}
 const price=Math.round((priceFor(m,r)+80)*tradeFactor(r))-(hasFlag(r,'hoist')?45:0)-(carries(r,'tender')?12:0)
 const parts=2
 const shelf=r.stage==='shop'?r.goods?.findIndex(g=>g.id===m.id&&!g.sold&&!g.closed&&!g.gun)??-1:-1
 const available=r.credits>=price&&r.parts>=parts
 return {c,state:'match',m,left,right,price,parts,shelf,available}
}
export function plans(r){
 const rows=circuits.map(c=>plan(r,c.id)).filter(Boolean)
 const rank=p=>(p.c.id===r.wish?8:0)+(p.state==='match'?4+Number(p.available):p.state==='spare'?2:p.state==='live'?0:1)
 return rows.sort((a,b)=>rank(b)-rank(a))
}
export const hasRoom=r=>r.legacyRoute?!r.forged:(r.forgeUsed||Number(!!r.forged))<(hasFlag(r,'print')?2:1)
export function order(r,id,retire){
 if(r.stage!=='shop'||!r.visited||!hasRoom(r))return false
 const p=plan(r,id)
 if(!p?.available||p.state!=='match'||p.shelf>=0||allMods(r).includes(p.m.id))return false
 if(!stash(r,p.m.id,retire))return false
 if(r.contour)r.forgeUsed++
 tally(r,'workbench',p.price)
 r.credits-=p.price;r.parts-=p.parts;r.forged=p.m.id
 return true
}
export function pin(r,id){
 if(!['map','shop'].includes(r.stage)||!availableLink(r,by(circuits,id)))return false
 if(r.wish===id)delete r.wish
 else r.wish=id
 return true
}
export function pointsTo(r,id){
 const c=by(circuits,r.wish)
 if(!availableLink(r,c)||linked(r).includes(c))return false
 const have=k=>r.mods.includes(k)||k===r.role||k===r.weapon||r.cargo?.includes(k)
 return [c.a,c.b].some(half=>half.includes(id)&&!half.some(have))
}

// Remote fabrication trades late surplus for a specific missing half.
// Local prices and stock remain available at the cheaper workshop.
export const remoteBay=r=>r.edition>=7&&r.stage==='map'&&r.depth>=4&&!!r.contour
export function shipping(r,p){
 if(!remoteBay(r)||p?.state!=='match')return p
 const parts=8,price=p.price+76
 return {...p,parts,price,available:!r.dispatch7&&r.parts>=parts&&r.credits>=price}
}
export function dispatch(r,id,retire){
 if(!remoteBay(r)||r.dispatch7)return false
 const p=shipping(r,plan(r,id))
 if(!p?.available||!p.m||!stash(r,p.m.id,retire))return false
 tally(r,'workbench',p.price)
 r.parts-=p.parts;r.credits-=p.price;r.dispatch7=true
 note(r,'Доставка · '+p.m.name,'−'+p.price+' кр. · −'+p.parts+' дет.')
 return true
}
