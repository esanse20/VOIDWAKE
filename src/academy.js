import {node,nodes,passive} from '../data/academy.js'
import {roles,by} from '../data/gear.js'
import {balance} from '../data/world.js'
import {duties} from '../data/expedition.js'

// Prices are part of format 5. Refunds use the paid path, never a client-supplied amount.
export const freshTraining=()=>({owned:[],mode:''})
export const tuition=v=>v.training.owned.reduce((sum,k)=>sum+node(k).cost,0)
export function fitsProfile(p){
 if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).length!==2||
    !Array.isArray(p.owned)||p.owned.length>nodes.length||typeof p.mode!=='string')return false
 const seen=new Set()
 for(const k of p.owned){
  const n=node(k)
  if(!n||seen.has(k)||n.previous&&!seen.has(n.previous))return false
  seen.add(k)
 }
 return !p.mode||seen.has(p.mode)&&!passive(p.mode)
}
export function readyNodes(v){
 const got=v.training.owned
 return nodes.filter(n=>!got.includes(n.id)&&(!n.previous||got.includes(n.previous)))
}
export const canLearn=v=>readyNodes(v).filter(n=>n.cost<=v.data)
export function learn(v,id){
 if(v.run||!fitsProfile(v.training))return false
 const n=canLearn(v).find(n=>n.id===id)
 if(!n)return false
 v.data-=n.cost
 v.training.owned.push(id)
 return true
}
export function assign(v,id){
 if(v.run||!fitsProfile(v.training)||id===v.training.mode||
   (id!==''&&(!v.training.owned.includes(id)||passive(id))))return false
 v.training.mode=id
 return true
}
export function refund(v){
 if(v.run||!fitsProfile(v.training)||!v.training.owned.length)return false
 v.data+=tuition(v)
 v.training=freshTraining()
 return true
}
const launchCost={parts:24,tender:28,clinic:20,salvager:35,energy:30,rush:27,keycard:32}
const validMode=(r,k)=>k==='parts'?r.difficulty<9:k==='current'?!r.protocols?.includes('outage'):true
function manifest(r,p){
 if(r.daily)return []
 return p.owned.filter(k=>passive(k)||p.mode===k&&validMode(r,k))
}
export function carries(r,key){
 return !!r?.training?.includes(key)
}
export const assigned=r=>r?.training?.find(id=>!passive(id))
export function bonusWeight(r,m){
 if(r.sector!==0||!r.training?.length)return 1
 const tags=node(assigned(r))?.tags
 return tags&&m.tags.some(k=>tags.includes(k))?1.8:1
}
export function hull(r,role=by(roles,r.role)){
 const modifier=carries(r,'soft')?-4:carries(r,'rib')?4:carries(r,'hot')?-3:0
 return Math.round(role.hp*(carries(r,'hull')?1.04:1))+modifier
}
export function suitBonuses(r){
 const on=k=>Number(carries(r,k))
 const discounts=Number(r.mods?.includes('saving')||false)+Number(r.field==='tide')
 const vent=on('vent')*(2-discounts)
 return {
  shield:on('barrier')+4*(on('soft')-on('rib'))-3*on('deep'),
  strength:(on('guides')?1.025:1)*(on('hot')?1.02:on('trim')?.98:1),
  pace:on('trim')?1.02:1,
  energy:4*on('deep')-(vent?10:0),
  alt:vent
 }
}
export function initialStats(v,c,role,lab=false){
 const r={role:role.id,difficulty:c.level,daily:lab||c.daily,protocols:c.protocols}
 r.training=manifest(r,v.training)
 const b=suitBonuses(r)
 return {hp:hull(r,role),shield:role.shield+b.shield,speed:+(role.speed*b.pace).toFixed(2)}
}
export const funds=r=>balance.credits+(r.dutyStart8||0)+(carries(r,'grant')?2:0)-(launchCost[assigned(r)]||0)
export function validManifest(v,r){
 if(r.voyage===undefined&&r.training===undefined)return !v.training.owned.length
 return r.voyage===v.total+1&&Number.isSafeInteger(r.voyage)&&Array.isArray(r.training)
   &&JSON.stringify(r.training)===JSON.stringify(manifest(r,v.training))
}

// Called once on the title → map transition. Restoring from the map, opening the
// inventory or re-entering the same chamber must not apply any initial supplies.
export function embark(v,r){
 if(!r?.contour||r.voyage!==undefined||r.stage!=='map'||r.cleared||r.roam||r.practice||r.sandbox||r.testing||r.trySuit||!fitsProfile(v.training))return false
 r.voyage=v.total+1
 r.training=manifest(r,v.training)
 if(r.edition>=8&&!r.daily&&v.dutyNext8===duties.abyss.credits){
  r.dutyStart8=v.dutyNext8
  delete v.dutyNext8
  r.credits=funds(r)
  r.contour.changes.push([0,duties.abyss.name,'Выплата на старт · +'+r.dutyStart8+' кредитов'])
 }
 if(!r.training.length)return true
 r.hp=hull(r)
 r.credits=funds(r)
 const c=r.contour,k=assigned(r)
 if(carries(r,'pilot'))r.charge+=2
 if(k==='parts')r.parts++
 if(k==='energy')c.cells++
 if(k==='rush')r.charge+=18
 if(k==='keycard'){c.keys++;c.spores++}
 if(k==='current'){c.cells--;c.grid++}
 c.changes.push([0,'Подготовка',r.training.map(k=>node(k).title).join(' · ')])
 if(k)c.changes.push([0,node(k).title,node(k).desc])
 else if(v.training.mode)c.changes.push([0,node(v.training.mode).title,'Условия старта отменили сменный режим. Кредиты не списаны.'])
 return true
}

// On completion, banking and replacing the checkpoint happen in one JSON write.
// Completion serials do not depend on dates, codes, duration or history retention.
const settled=new WeakSet()
export function maySettle(v,r){
 if(!r||r.practice||r.roam||r.sandbox||r.testing||r.trySuit||settled.has(r))return false
 if(r.voyage!==undefined&&(!['death','victory'].includes(r.stage)||!validManifest(v,r)||v.run?.voyage!==r.voyage||v.run?.seed!==r.seed))return false
 settled.add(r)
 return true
}
export function earnings(v,r,milestones,base){
 // Training pilots do not receive a manifest. Historical control runs retain
 // their original payout for direct comparisons and catalogue fixtures.
 if(r.voyage===undefined)return
 const repeats=milestones.filter(f=>v.weapons.includes(f.gun)).map(f=>f.id)
 const jobs=Object.values(r.contour.jobs).filter(x=>x.won>0).length
 const discovery=Number(!!(r.secrets||r.contour.found))
 const bonus=jobs+discovery+r.bosses+2*repeats.length
 const attempt=Number(!base&&!bonus&&r.source!=='Прервано вручную'&&(r.cleared>0||r.kills>0))
 return {base,jobs,discovery,attempt,bosses:r.bosses,repeats,mode:assigned(r)||'',voyage:r.voyage}
}
export const extra=p=>p?p.attempt+p.bosses+p.jobs+p.discovery+p.repeats.length*2:0
export function validEarnings(h){
 const p=h.training
 if(p===undefined)return true
 const within=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
 return p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===8&&
  within(p.jobs,4)&&within(p.attempt,1)&&within(p.discovery,1)&&within(p.bosses,5)&&p.bosses===h.bosses&&
  Number.isSafeInteger(p.voyage)&&p.voyage>0&&within(p.base,1e9)&&
  Array.isArray(p.repeats)&&p.repeats.length<=5&&new Set(p.repeats).size===p.repeats.length&&p.repeats.every(k=>h.milestones?.includes(k))&&p.base+extra(p)===h.gain&&
  (p.mode===''||node(p.mode)&&!passive(p.mode)&&!h.daily)
}
