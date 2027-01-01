import {priceFor,rankFor,weightFor} from '../data/matter9.js'
import {receipt} from './receipts7.js'
import {payDuty8,settleDuty8} from './duty8.js'
import {hull,carries,bonusWeight,maySettle,earnings,extra} from './academy.js'
import {archiveSignals,signals} from '../data/transmissions.js'
import {tally} from './provisions.js'
import {canRisk,stash,packed,decline,appeal,allMods,apply,pack,wanted} from './salvage.js'
import {feats,newStats,summarize} from '../data/perks.js'
import {roles,weapons,modules} from '../data/gear.js'
import {bosses} from '../data/beasts.js'
import {adjust,commission,board,consequences,endStop,register,grade,tradeFactor} from './contour.js'
import {projected,random,pick} from './map.js'
import {balance,artifacts,research,workshop} from '../data/world.js'
import {eventDraw,replies} from '../data/signals.js'
import {projectEffect,eventEffect} from './incidents.js'
import {events} from '../data/events.js'
export const by=(list,id)=>list.find(e=>e.id===id)
export function start(seed,role=roles[0].id,weapon=weapons[0].id,difficulty=0,setup={}){
 const rule=Math.floor(random(seed+'rule')()*5)
 const r={seed,cargo:[],risks:0,tech:false,pact:null,field:null,infected:false,risk:false,stats:newStats(),medals:[],hunts:0,inventory:[weapon],unlocked:[],research:0,role,weapon,mods:[],difficulty,rule,sector:0,depth:0,path:[],hp:by(roles,role).hp,credits:balance.credits,parts:difficulty>=9?0:balance.parts+(rule===4?5:0),charge:0,bosses:0,secrets:0,stage:'map',kills:0,dealt:0,received:0,time:0,cleared:0,seen:[],log:[],events:[],rescued:0,bonus:0,records:0,elite:0,xp:0}
 if(setup.legacy){r.legacyRoute=true;return r}
 return commission(r,setup)
}
export const route=projected
export const branches=r=>{
 const map=route(r)
 if(!map[r.depth])return []
 return map[r.depth].filter(m=>(!r.depth||by(map[r.depth-1],r.path.at(-1))?.next.includes(m.id)))
}
export const options=r=>branches(r).filter(m=>!m.closed)
export function enter(r,id,risk=false){
 const n=by(options(r),id)
 if(!n||r.stage!=='map'||!board(r,n))return
 delete r.forged
 if(r.contour)r.forgeUsed=0
 r.risk=!!risk&&canRisk(n)
 r.node=n;r.visited=false;r.looted=false;r.stage=n.task?'battle':n.kind
 if(n.kind==='shop'){
  r.goods=choices(r,'shop').map(id=>({id,cost:cost(r,priceFor(by(modules,id),r))}))
  const rng=random([r.seed,r.sector,r.depth,'weapons'])
  const guns=weapons.filter(w=>!r.inventory.includes(w.id)).map(w=>[w,rng()]).sort((a,b)=>a[1]-b[1])
  for(const [w] of guns.slice(0,3))r.goods.push({id:w.id,gun:true,cost:cost(r,balance.gunPrice)})
 }else if(!n.task&&n.kind!=='repair'){
  const rng=random([r.seed,r.sector,n.id,'event'])
  const all=events.filter(e=>(r.contour||!e.five)&&e.kind===n.kind&&(e.sector===null||e.sector===r.sector))
  const fresh=all.filter(e=>!r.events.includes(e.id))
  const e=eventDraw(r,fresh.length?fresh:all,rng)
  r.stage='event';r.event=e.id
  r.find=choices(r,'find',1,true)[0]
  r.gunFind=pick(rng,weapons.filter(w=>!r.inventory.includes(w.id)))?.id
 }
}
export function advance(r){
 endStop(r)
 r.path.push(r.node.id);r.depth++;r.stage='map';r.cleared++;r.risk=false
 if(r.depth===balance.columns){
  if(r.sector===bosses.length-1){r.stage='victory';return}
  r.sector++;r.path=[];r.depth=0;r.field=null
 }
}
export function choices(r,key,n=3,rare=false){
 const rng=random([r.seed,r.sector,r.depth,key]),w=by(weapons,r.weapon)
 const owns=new Set(allMods(r)),matches=wanted(r)
 const pool=modules.filter(m=>(!m.nine||r.edition>=9)&&(!r.legacyRoute||!m.five)&&!owns.has(m.id)&&(!research.includes(m.id)||r.unlocked.includes(m.id)))
 // Keep every seed's draw order. Only the displayed shortlist is adjusted.
 const ranked=pool.map(m=>{
  let weight=weightFor(m,r,rare)*(m.tags.includes(w.tag)?3:1)
  if(m.tags.includes('Рывок')&&r.role==='ghost'||m.tags.includes('Защита')&&r.role==='titan'||m.tags.includes('Дрон')&&r.role==='engineer')weight*=1.8
  if(r.rule===2&&rankFor(m,r))weight*=1.6
  if(matches.has(m.id))weight*=2.6
  if(m.id==='scope'&&w.arc&&!matches.has(m.id))weight*=.3
  if(m.id==='coil'&&!matches.has(m.id)&&r.role!=='conduit'&&!['arc','gravity'].includes(w.id)&&!r.mods.some(i=>['relay','spark'].includes(i)))weight*=.6
  weight*=bonusWeight(r,m)
  return [m.id,Math.log(rng())/(weight*appeal(r,m.id))]
 }).sort((a,b)=>b[1]-a[1]).map(x=>x[0])
 if(!(r.edition>=9))return ranked.slice(0,n)
 // Don't strand an untriggerable long-range proc in a starter blade build.
 // Keep it available for a pinned circuit, a spare gun or an exhausted pool.
 if(w.arc&&r.wish!=='laser9'&&!r.inventory?.some(id=>!by(weapons,id)?.arc)){
  const distant=id=>id==='axis'||id==='parallax'
  ranked.sort((a,b)=>Number(distant(a))-Number(distant(b)))
 }
 const draws=ranked.slice(0,n)
 // pack() often displays just one module. Prefer a rare from the candidates
 // already drawn, but never displace a completed circuit or a pinned part.
 if(rare&&!r.wish&&draws.length>1&&!matches.has(draws[0])){
  const index=draws.findIndex(id=>by(modules,id).rarity>=2)
  if(index>0)draws.unshift(...draws.splice(index,1))
 }
 return draws
}
export function resolve(s){
 const r=s.run
 summarize(r,s)
 r.infected=false
 r.hp=s.p.hp;r.charge=s.p.charge;r.kills+=s.kills;r.dealt+=Math.round(s.dealt);r.received+=Math.round(s.received);r.time+=s.t
 r.seen=[...new Set([...r.seen,...s.seen])]
 if(s.done==='death'){r.stage='death';r.source=s.source;payDuty8(r);return}
 r.last={quick:s.stats?.quick||0,chain:s.stats?.streak||0,perfect:s.perfect||0,links:s.stats?.links||{},risk:!!r.risk,kills:s.kills,accuracy:s.accuracy,seconds:Math.round(s.t),damage:Math.round(s.dealt),failed:s.done==='failed',bonus:s.task==='precision'&&s.accuracy>=50}
 consequences(s)
 if(s.done==='failed'){r.stage='failed';payDuty8(r);return}
 if(s.kind==='rescue'){r.rescued++;if(r.rule===3)r.parts+=2}
 payDuty8(r)
 
 if(s.kind==='mini')r.hunts++
 if(s.kind==='elite')r.elite++
 if(s.kind==='boss'&&!s.received)award(r,0)
 if(s.kind==="boss"&&r.node.trial!=='echo')r.bosses++
 if(s.perfect>=3)award(r,3)
 if(r.hp<maxHP(r)*.1)award(r,4)
 if((s.kind==='rescue'||s.task==='evac')&&carries(r,'responder'))adjust(r,'Донор',{hp:4})
 if(s.task==='precision'&&s.accuracy>=80)award(r,5)
 const premium=!!r.risk||['elite','mini','boss'].includes(s.kind)
 r.prize=Math.round((premium?76:40)*(r.rule===1?1.3:1)*(r.difficulty>=4?.7:1))
 if(r.last.bonus)r.prize+=38
 if(r.risk){r.risks=(r.risks||0)+1;r.research+=3;r.prize+=65}
 if(s.kind==='mini'||s.kind==='boss')r.research+=2
 // Automatic salvage is a repair reserve. Never cap or confiscate parts
 // picked up, dismantled, won in an event or explicitly chosen as a reward.
 const amount=premium?2:1
 r.credits+=r.prize;r.xp+=amount
 // A completed rescue pays one part plus Medic's two, even above reserve.
 r.parts+=r.edition>=9&&s.kind!=='rescue'?Math.min(amount,Math.max(0,8-r.parts)):amount
 r.rolled=false;r.offers=pack(r,choices(r,'reward',4,premium))
 if(s.sector===bosses.length-1&&s.kind==='boss'&&r.node.trial!=='echo'){advance(r);return}
 r.stage='reward'
}
export function take(r,id,retire){
 if(r.stage!=='reward'||(id&&!r.offers.includes(id)))return false
 if(id){
   if(!apply(r,id,retire))return false
 }else r.credits+=40
 decline(r,r.offers,id)
 advance(r);return true
}
export const maxHP=hull
export const cost=(r,n)=>Math.round(n*tradeFactor(r))
export function buy(r,i,retire){
 const g=r.goods?.[i]
 if(r.stage!=='shop'||!g||g.closed||g.sold||g.cost>r.credits||g.gun&&r.inventory.includes(g.id)||!g.gun&&allMods(r).includes(g.id))return false
 if(!g.gun&&!stash(r,g.id,retire))return false
 tally(r,'market',g.cost);r.credits-=g.cost;g.sold=true
 if(g.gun){r.weapon=g.id;if(!r.inventory.includes(g.id))r.inventory.push(g.id)}
 else {for(const x of r.goods)if(!x.gun&&x!==g)x.closed=true}
 return true
}
export const repairAmount=r=>balance.repair+(carries(r,'sealant')?2:0)
export function repair(r){
 const price=r.difficulty>=2?3:2
 if(!['shop','map','repair'].includes(r.stage)||r.hp>=maxHP(r)||r.parts<price)return false
 r.hp=Math.min(maxHP(r),r.hp+repairAmount(r));r.parts-=price;return true
}
export function clinicOffers(r){
 // A sealed kit buys one weapon, including when shop prices are higher.
 return [r.hp>=maxHP(r)?['Сдать комплект',{c:cost(r,balance.gunPrice)}]:['Лечение',{h:72}],
  ['Забрать материалы',{p:4,c:30}]]
}
export function infirmary(r,parts){
 if(r.stage!=='repair')return false
 const offer=clinicOffers(r)[Number(!!parts)]
 const o=outcome(r,offer[1])
 r.credits+=o.credits;r.parts+=o.parts;r.hp+=o.hp
 advance(r);return true
}
export function outcome(r,z){
 const mod=z.a&&!allMods(r).includes(artifacts[r.sector])?artifacts[r.sector]:r.find
 const gun=z.gun&&r.gunFind&&!r.inventory.includes(r.gunFind)?r.gunFind:null
 const tech=!!z.tech&&!r.tech
 const charge=Math.min(z.charge||0,100-r.charge)
 const fallback=(z.a||z.m)&&!mod||z.tech&&!tech||z.gun&&!gun||z.charge&&!charge
 const recycle=z.recycle&&mod?(r.cargo?.at(-1)||r.mods.at(-1)):null
 return {credits:(z.c||0)+(z.h>0&&r.hp>=maxHP(r)?22:0)+(fallback?60:0),
  parts:z.p||0,hp:Math.min(z.h||0,maxHP(r)-r.hp),mod:z.a||z.m?mod:null,research:z.d||0,
  recycle,gun,charge,tech,flow:projectEffect(r,z.flow,z),field:z.field||null,ambush:!!z.ambush}
}
export const allowed=(r,o)=>o.flow?.enough!==false&&r.credits+o.credits>=0&&r.parts+o.parts>=0&&r.hp+o.hp>0
export function chooseEvent(r,i,retire){
 if(r.stage!=='event')return false
 const e=by(events,r.event),row=replies(r,e)[i]
 if(!row)return false
 const o=outcome(r,row[1])
 if(!allowed(r,o))return false
 if(o.mod&&!o.recycle&&packed(r)&&!r.cargo.includes(retire))return false
 if(o.credits<0)tally(r,'market',-o.credits)
 for(const k of ['credits','parts','hp','research'])r[k]+=o[k]
 if(o.recycle){
  const list=r.cargo?.includes(o.recycle)?r.cargo:r.mods
  list.splice(list.indexOf(o.recycle),1)
 }
 if(o.mod)stash(r,o.mod,retire)
 if(o.ambush)r.infected=true
 if(o.field){r.field=o.field;if(r.anomalies&&!r.anomalies.includes(o.field))r.anomalies.push(o.field)}
 if(o.gun){r.weapon=o.gun;r.inventory.push(o.gun)}
 if(o.tech)r.tech=true
 r.charge+=o.charge
 eventEffect(r,e,row[0],o)
 r.events.push(e.id);r.log.push([e.name,row[0]])
 if(e.kind==='signal'&&i===0)r.records++
 advance(r);return true
}
export function award(r,id){if(!r.medals.includes(id))r.medals.push(id)}
export function finish(save,r){
 if(!maySettle(save,r))return null
 payDuty8(r)
 const win=r.stage==='victory'
 if(win){award(r,7);if(r.daily)award(r,8);if(r.difficulty===10)award(r,9)}
 if(r.rescued>=2)award(r,1)
 if(allMods(r).length>=15)award(r,2)
 if(r.hunts>=3)award(r,6)
 const base=grade(r)+r.research+Math.floor(r.xp/3)+Number(r.kills>=3)+(win?5:0)
 const milestones=feats.filter(q=>q.test(r)&&!save.feats.includes(q.id))
 const training=earnings(save,r,milestones,base),gain=base+extra(training)
 const slip=receipt(save,r,gain,milestones)
 save.feats.push(...milestones.map(m=>m.id))
 save.weapons=[...new Set([...save.weapons,...r.inventory,...milestones.map(m=>m.gun)])]
 archiveSignals(save,r)
 const report={win,echoes:signals(r),stats:r.stats,cargo:r.cargo||[],risk:r.risks||0,tech:r.tech,pact:r.pact,harm:r.harm||[],milestones:milestones.map(m=>m.id),ending:r.ending||0,startGun:r.inventory[0],bosses:r.bosses,secrets:r.secrets,seed:r.seed,role:r.role,weapon:r.weapon,mods:r.mods,sector:r.sector,kills:r.kills,time:Math.floor(r.time),damage:r.dealt,source:r.source||'',gain,difficulty:r.difficulty,records:r.records,rescued:r.rescued,medals:r.medals,cleared:r.cleared,date:new Date().toLocaleDateString('ru-RU'),daily:r.daily||false}
 if(training)report.training=training
 if(slip)report.receipt7=slip
 register(save,r,report)
 settleDuty8(save,r,report)
 save.history.unshift(report);save.history.length=Math.min(60,save.history.length)
 if(!save.best||report.cleared>save.best.cleared||report.cleared===save.best.cleared&&report.damage>save.best.damage)save.best=report
 save.data+=gain;save.wins+=Number(win);save.total++
 save.medals=[...new Set(save.medals.concat(r.medals))]
 save.run=null
 return report
}

// Цена списывается только при фактической замене всей подборки.
export function reroll(r){
 if(r.stage!=='reward'||r.rolled||r.parts<workshop.reroll||!r.offers.length)return false
 const excluded={...r,cargo:[...r.cargo||[],...r.offers.filter(id=>by(modules,id))]}
 const mods=choices(excluded,'reroll',r.offers.length,r.risk||['boss','elite','mini'].includes(r.node.kind))
 // Preserve the workshop guarantee that at least one fresh module exists per paid slot.
 if(mods.length!==r.offers.length)return false
 const next=pack(r,mods,true)
 if(next.length!==r.offers.length||next.some(id=>r.offers.includes(id)))return false
 decline(r,r.offers,'');r.parts-=workshop.reroll;r.offers=next;r.rolled=true;return true
}
export const serviceCost=r=>cost(r,workshop.cost)-(r.edition>=7&&carries(r,'clinic')?6:0)
export function service(r){
 const price=serviceCost(r)
 if(r.stage!=='shop'||r.credits<price||r.hp>=maxHP(r))return false
 r.hp=Math.min(maxHP(r),r.hp+workshop.hull);tally(r,'medical',price);r.credits-=price;return true
}
