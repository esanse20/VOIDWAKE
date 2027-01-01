import {readyNodes} from './academy.js'
import {nodes,node} from '../data/academy.js'
import {weapons,modules} from '../data/gear.js'
import {beasts,bosses} from '../data/beasts.js'
import {fragments,echoTag,archiveSignals} from '../data/transmissions.js'
import {circuits} from '../data/circuits.js'
export const pages=new Map([
 ...modules.map(m=>['m'+m.id,['Артефакт',m.name]]),
 ...[...beasts,...bosses].map(q=>['f'+q.id,['Контакт',q.name]]),
 ...fragments.map(([name],i)=>[echoTag(i),['Запись',name]])
])
// Called at checkpoint boundaries only. In particular, changing volume
// cannot record an enemy from the uncommitted room clone.
export function indexDiscoveries(v,r){
 const old=v.codex.length
 archiveSignals(v,r)
 const found=new Set(v.codex)
 for(const id of [...r.mods,...r.cargo||[]])found.add('m'+id)
 for(const id of r.seen)found.add('f'+id)
 v.codex=[...found]
 if(r.voyage&&r.edition>=7&&v.codex.length>old){
  r.fresh7=[...new Set([...(r.fresh7||[]),...v.codex.slice(old).filter(k=>pages.has(k))])]
 }
}
export const pageList=a=>Array.isArray(a)&&a.length<=pages.size&&new Set(a).size===a.length&&a.every(k=>pages.has(k))
// Historical cards always use the state immediately before settlement.
// Spending, refunds and later unlocks cannot rewrite an old flight.
export function receipt(v,r,gain,milestones){
 if(!r.voyage||!(r.edition>=7))return
 const before=v.data,after=before+gain
 const choices=readyNodes(v).sort((a,b)=>a.cost-b.cost)
 const crossed=choices.filter(q=>q.cost>before&&q.cost<=after)
 const focus=crossed[0]||choices.find(q=>q.cost>after)||choices[0]
 const stock=[...new Set([...r.inventory,...milestones.map(m=>m.gun)])]
 return {
  pages:[...r.fresh7||[]],
  before,focus:focus?.id||'',owned:v.training.owned.length,
  opened:crossed.map(q=>q.id),guns:stock.filter(x=>!v.weapons.includes(x)),
  medals:r.medals.filter(k=>!v.medals.includes(k)),links:Object.keys(r.stats.links).filter(k=>!v.catalog.links.includes(k)),
  research:r.research,experience:Math.floor(r.xp/3)
 }
}
export function checkReceipt(h,ok){
 const a=h.receipt7
 if(a===undefined)return
 ok(h.training&&a&&h.contour&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===(a.pages===undefined?9:10))
 ok(a.pages===undefined||pageList(a.pages))
 const int=(k,n)=>Number.isSafeInteger(k)&&k>=0&&k<=n
 const set=(arr,max,f)=>Array.isArray(arr)&&arr.length<=max&&new Set(arr).size===arr.length&&arr.every(f)
 ok(int(a.before,1e10)&&int(a.owned,nodes.length)&&int(a.experience,1e7)&&int(a.research,1e7))
 ok(a.experience+a.research+Number(h.kills>=3)+(h.win?5:0)+h.dutyGain===h.training.base)
 ok((!a.focus&&a.focus===''&&a.owned===nodes.length)||!!node(a.focus)&&a.owned<nodes.length)
 ok(set(a.opened,nodes.length-a.owned,id=>node(id)?.cost>a.before&&node(id).cost<=a.before+h.gain))
 ok(!a.opened.length||a.opened[0]===a.focus)
 ok(set(a.guns,weapons.length,id=>weapons.some(w=>w.id===id)))
 ok(set(a.medals,10,k=>int(k,9)&&h.medals.includes(k)))
 ok(set(a.links,circuits.length,id=>circuits.some(c=>c.id===id)&&h.stats?.links?.[id]>0))
}
