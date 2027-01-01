// End-to-end policy comparisons. No test-only stats, health, extra currency,
// scene edits, teleports or fixed first reward. Kit availability is controlled.
// node tests/cohort7.mjs [first seed index] [count] [list of levels] [list of policies]
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chooseEnding} from '../data/transmissions.js'
import {start,enter,resolve,options,advance,finish,take,repair,service,maxHP,buy,chooseEvent,outcome,allowed,infirmary,reroll} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {fresh,parse} from '../src/save.js'
import {bank} from '../src/discovery.js'
import {provision,supplyMenu,recycle,emergency} from '../src/provisions.js'
import {embark} from '../src/academy.js'
import {canRisk,exchange} from '../src/salvage.js'
import {plans,order,remoteBay,dispatch,shipping} from '../src/workshop.js'
import {chooseBranch} from '../src/systems.js'
import {roles,modules,by,weapons} from '../data/gear.js'
import {nodes} from '../data/academy.js'
import {matching} from '../data/styles.js'
import {events} from '../data/events.js'
import {replies} from '../data/signals.js'
import {linked} from '../data/circuits.js'
import {deliberate,chooseNode,gain,prepareRoute} from './choices.js'
import {holdPosition} from './threshold7.js'
import {scanPattern} from './floorProbe7.js'
const probe=!!process.env.PROBE,classic=!!process.env.ORIGINAL
import {pilot} from './pilot.js'
import {search} from './sidepath.js'
import {random} from '../src/map.js'
const round=n=>+n.toFixed(2)
const add=(o,k,n=1)=>o[k]=(o[k]||0)+n
const less=(a,b)=>a-b
const stock=(r,id)=>r.goods.filter(q=>q.id===id&&!q.sold&&!q.closed)
const tag=(r,m)=>m.tags.includes(by(weapons,r.weapon).tag)
const seeds=['АРКА-05','ФЕРМА-27','БЕЛЫЙ-71','КОРМА-83','УГОЛ-179','ТРЁХЛУЧ-119','ТАХИОН-014','СЕТЬ-77','КРИСТАЛЛ-49','МЕТКА-51','МЕЛ-962','ОПАЛ-614']
const suits=roles.map(q=>q.id),severity=process.argv[4]||'0,3,6,10'
function steering(s,frame,strategy,local){
 const rookie=strategy==='apprentice'
 const i=holdPosition(s,rookie||strategy==='cadet'?pilot(s):deliberate(s))
 if(s.peaceful||s.complete||s.mission)return i
 if(rookie){
  // Separate sensitivity test: no frame-perfect danger read, no reload
  // boost, rounded directions, 0.3 s old aim, pauses to line up a shot.
  i.alt=false;i.res=!!i.aim&&frame%271===9
  i.skill=!!i.skill&&frame%86===16
  i.dash=!!i.aim&&frame%123===43
  if(i.aim){
   if(!local.last||frame%18===0||local.c!==s.world?.complex?.current){
    local.last={x:i.aim.x+(local.rand()-.5)*1.48,z:i.aim.z+(local.rand()-.5)*1.48}
    local.c=s.world?.complex?.current
   }
   i.aim=local.last
   if(i.fire&&!s.target&&!s.items.some(o=>!o.used&&o.kind!=='destroy')&&(!s.lineOfSight||s.lineOfSight(s.p,i.aim))){
    // Optional paired test changes only the pause to line up a shot.
    if(!local.walkingAim&&frame%96<54&&!i.dash)i.x=i.z=0
    else {i.x=Math.round(i.x);i.z=Math.round(i.z)}
   }
   if(frame%63<18)i.fire=false
  }
 }else if(strategy==='cadet'){
  // Maintains the route hint but aims at a remembered point. Occasional
  // missed dashes, short pauses between bursts, no precision reloads.
  if(i.aim){
   if(!local.last||frame%11===0||local.c!==s.world?.complex?.current){
    local.last={x:i.aim.x+(local.rand()-.5)*.84,z:i.aim.z+(local.rand()-.5)*.84}
    local.c=s.world?.complex?.current
   }
   i.aim=local.last
  }
  if(frame%41<8)i.fire=false
  i.res=!!i.aim&&frame%137===0
  i.skill=!!i.skill&&frame%29===0;i.alt=!!i.alt&&frame%17<4
  i.dash=!!i.dash&&frame%7===0
 }else if(strategy==='rush'){
  if(i.aim&&!i.dash&&!s.target&&!s.items.some(o=>!o.used&&o.kind!=='destroy')&&Math.hypot(s.p.x-i.aim.x,s.p.z-i.aim.z)>3.75){
   const a=s.toward(s.p,i.aim);i.x=a.x;i.z=a.z
  }
  // Fire secondary even before the skill reserve has filled.
  if(i.fire&&s.p.energy>=s.altCost&&s.weapon.id!=='disc')i.alt=true
 }else if(strategy==='salvage'){
  // Avoid spending all energy until a clean hit is possible.
  if(i.aim&&s.lineOfSight&&!s.lineOfSight(s.p,i.aim,.019))i.fire=i.alt=false
  if(i.aim&&!s.p.res&&s.p.charge>=100)i.res=s.enemies.length>=3||!!i.aim.boss
 }
 return i
}

export function trip({trial,role,level,strategy,trained,profile,walkingAim=false}){
 const seed=seeds[trial],v=profile||fresh(),weapon=role.weapon
 if(profile)assert.ok(v.roles.includes(role.id)&&v.weapons.includes(weapon)&&(!level||v.wins>0))
 const skilled=!['apprentice','cadet'].includes(strategy)
 const style=skilled?matching(role.id)[(trial+Number(strategy==='rush'))%2].id:''
 if(!v.roles.includes(role.id))v.roles.push(role.id)
 if(!v.weapons.includes(weapon))v.weapons.push(weapon)
 if(trained&&!profile)v.training={owned:nodes.map(n=>n.id),mode:process.env.ASSIGN||'hot'}
 const r=v.run=start(seed,role.id,weapon,level,{specialty:style})
 r.unlocked=[...v.unlocked]
 assert.ok(embark(v,r))
 const tally={seed,level,role:role.id,weapon,style,strategy,trained,mode:v.training.mode,stops:[],items:{},actions:{},links:{},opportunities:{},drops:[],supply:{},damage:{},guns:{},ticks:0,sec1:0,risk:0,med:0}
 const score=id=>{
  if(!id)return 0
  const m=by(modules,id)
  let rating=gain(r,id)
  if(id.startsWith('gun-'))return strategy==='salvage'&&r.inventory.length===1?6.86:1.55
  if(!skilled){
   if(id==='care')return r.hp/maxHP(r)<.71?8:1
   return m?3+m.rarity*1.35+(tag(r,m)?2:0):id==='tech'?4.7:1.25
  }
  if(strategy==='rush'&&(id.startsWith('pact-')||['edge','ruin','rapid','focus','claw','fang'].includes(id)))rating+=4
  if(m&&tag(r,m))rating+=1.3
  if(id==='care'&&r.hp<.57*maxHP(r))rating+=7
  if(id==='tools'&&r.parts<2)rating+=1
  return rating
 }
 const retire=()=>[...r.cargo].sort((a,b)=>score(a)-score(b))[0]
 const supply=id=>{
  const yes=provision(r,id)
  if(yes)add(tally.supply,id)
  return yes
 }
 const fit=()=>{
  // The archival planner restores the starter. Preserve an intentional
  // weapon purchase when the scavenging policy has switched weapons.
  const current=r.weapon
  prepareRoute(r)
  if(strategy==='salvage')r.weapon=current
  for(const c of linked(r))if(!r.evolutions[c.id])chooseBranch(r,c.id,strategy==='rush'?'pulse':'guard')
  if(emergency(r)&&!classic){
   assert.ok(supply('aid'));add(tally.actions,'emergency')
  }
  if(!skilled)return
  if(r.hp<maxHP(r)*.74&&r.parts<3)supply('aid')
  if(r.contour.grid<0||strategy==='salvage'&&r.contour.grid<1)supply('grid')
  if(!r.honing[r.weapon]&&r.credits>=240&&r.parts>=4)supply('tune')
  if(!classic&&remoteBay(r)&&!r.dispatch7&&r.parts>=8&&r.credits>=(strategy==='rush'?310:435)){
   const offer=plans(r).map(q=>shipping(r,q)).filter(q=>q.available).sort((a,b)=>score(b.m.id)-score(a.m.id))[0]
   if(offer&&score(offer.m.id)>2.7){
    assert.ok(dispatch(r,offer.c.id,retire()));add(tally.supply,'dispatch');prepareRoute(r)
    if(strategy==='salvage')r.weapon=current
   }
  }
  if(r.depth===7){
   if(strategy==='rush'&&r.hp>=.82*maxHP(r))supply('raid')
   else supply('guard')
   if(r.credits>430||r.sector===4)supply('report')
   if(!classic&&!process.env.NO_UPLINK&&r.sector===4&&strategy==='rush')supply('archive')
  }
  if(r.cargo.length>3&&r.parts<2&&score(retire())<4)recycle(r,retire())
 }
 const prize=()=>{
  const best=()=>[...r.offers].sort((a,b)=>score(b)-score(a))[0]
  let choice=best()
  const fresh=r.offers.slice()
  if(r.hp/maxHP(r)<.52&&r.offers.length>=2){
   add(tally.actions,'lowAfterFight')
   if(r.offers.includes('care'))add(tally.actions,'triage')
  }
  if(score(choice)<3.15&&r.parts>=6&&skilled&&reroll(r))choice=best()
  if(skilled&&r.hp/maxHP(r)<.55&&!r.offers.some(x=>x==='care'||x==='tools'))add(tally.actions,'short')
  tally.drops.push([r.cleared,choice,fresh,r.rolled?r.offers:null])
  assert.ok(take(r,choice,retire()))
 }
 const terminal=()=>{
  if(r.stage==='event'){
   const e=by(events,r.event)
   const offers=replies(r,e).map((q,i)=>({i,o:outcome(r,q[1])})).filter(q=>allowed(r,q.o))
   const value=o=>o.hp*.13+o.parts*.79+o.credits*.017+o.charge*.025+score(o.mod)-score(o.recycle)+o.research*.73+(o.tech?6:0)+(o.ambush?(strategy==='rush'?1:-4):0)
   const pick=offers.sort((a,b)=>value(b.o)-value(a.o))[0]
   add(tally.actions,'event-'+r.event)
   assert.ok(pick&&chooseEvent(r,pick.i,retire()),r.event)
  }else if(r.stage==='repair')assert.ok(infirmary(r,maxHP(r)-r.hp<38))
  else{
   assert.equal(r.stage,'shop')
   while(maxHP(r)-r.hp>28&&service(r))tally.med++
   const deal=r.goods.filter(q=>!q.gun&&q.cost<=r.credits).sort((a,b)=>score(b.id)-score(a.id))[0]
   if(deal&&score(deal.id)>1.65)assert.ok(buy(r,r.goods.indexOf(deal),retire()))
   if(skilled){
    const proposal=plans(r).filter(o=>o.available&&o.shelf<0).sort((a,b)=>score(b.m.id)-score(a.m.id))[0]
    if(proposal&&score(proposal.m.id)>2.7)assert.ok(order(r,proposal.c.id,retire()))
   }
   advance(r)
  }
 }
 while(r.cleared<40){
  assert.equal(r.stage,'map')
  const need=r.hp<maxHP(r)*.33,free=!!emergency(r),under=r.hp<maxHP(r)*.52
  const afford=r.parts>=(r.difficulty>=2?3:2)||!supplyMenu(r).find(o=>o.id==='aid')?.reason
  fit()
  const sector=r.sector,depth=r.depth,opts=options(r)
  const [rec]=chooseNode(r,opts,strategy==='rush')
  const pick=strategy==='salvage'&&opts.find(q=>q.kind==='cache'||q.kind==='ruin')||
   strategy==='rush'&&opts.find(q=>q.branch==='bold')||opts.find(q=>q.id===rec)
  const risky=strategy==='rush'&&canRisk(pick)
  const supplyH=supplyMenu(r).find(q=>q.id==='aid')
  const row={need,free,under,afford,n:r.cleared,id:pick.id,fight:0,kind:pick.kind,task:pick.task||'',gun:r.weapon,branch:pick.branch||'',wallet:r.credits,parts:r.parts,hp:round(r.hp),
   heal:opts.some(q=>['repair','shop'].includes(q.kind))||r.parts>=(r.difficulty>=2?3:2)||r.credits>=supplyH.price,
   calm:opts.some(q=>!q.task),shop:opts.some(q=>q.kind==='shop'),clinic:opts.some(q=>q.kind==='repair')}
  enter(r,pick.id,risky)
  assert.ok(r.stage!=='map'&&r.node.id===pick.id)
  if(risky)tally.risk++
  const s=encounter(r),local={rand:random([seed,sector,depth,'sight']),walkingAim}
  if(!s.peaceful){
   for(const id of r.mods)add(tally.items,id)
   for(const c of linked(r))add(tally.opportunities,c.id)
   add(tally.guns,r.weapon)
  }
  if(s.peaceful&&strategy==='salvage'&&depth===3)search(s,{ordinal:trial+sector})
  for(let f=0;!s.done&&f<60*230;f++){
   if(!s.complete&&(s.enemies.some(e=>e.hp>0)||s.spawns.length||s.warns.length))row.fight++
   tick(s,steering(s,f,strategy,local))
   if(probe&&s.warns.at(-1)?.owner?.fault)scanPattern(s,row)
   tally.ticks++
  }
  if(!s.done)throw Error('timeout '+JSON.stringify([seed,r.cleared,strategy,role.id,level,trained,s.p.x,s.p.z,s.task,s.complete,s.vault,s.enemies.length,s.world?.complex.current.k]))
  Object.assign(row,{result:s.done,seconds:round(s.t),fight:round(row.fight/60),kills:s.kills,taken:round(s.received),left:round(s.p.hp)})
  for(const [k,n]of Object.entries(s.rig?.events||{}))add(tally.actions,k,n)
  for(const [k,n]of Object.entries(s.stats.links||{}))add(tally.links,k,n)
  for(const [k,n]of Object.entries(s.stats.sources||{}))add(tally.damage,k,round(n))
  if(!sector)tally.sec1+=s.t
  bank(s);tally.stops.push(row)
  if(s.done==='terminal'){r.visited=true;r.time+=s.t;terminal()}
  else{
   resolve(s)
   if(r.stage==='reward')prize()
   else if(r.stage==='failed')advance(r)
   else if(r.stage==='death')break
   else assert.equal(r.stage,'victory')
  }
  assert.ok(r.hp>0&&r.credits>=0&&r.parts>=0)
  row.closing=r.credits;row.balance=r.parts
 }
 if(r.stage==='victory')assert.ok(chooseEnding(r,0))
 const report=finish(v,r)
 assert.ok(report)
 assert.equal(parse(JSON.stringify(v)).history[0].gain,report.gain)
 Object.assign(tally,{time:report.time,cleared:r.cleared,won:report.win,bosses:report.bosses,source:report.source,kills:r.kills,links:r.stats.links,
  unlockable:report.receipt7?.opened,final:r.mods,crate:r.cargo,earn:report.gain,parts:r.parts,credits:r.credits,accounts:r.accounts,impact:r.harm?.at(-1)?.kind||'',secondsFirst:round(tally.sec1)})
 delete tally.sec1
 return tally
}
const first=Number(process.argv[2]||0),n=Number(process.argv[3]||1)
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)for(let trial=first;trial<first+n;trial++)for(const strategy of (process.argv[5]||'cadet,tactical,rush,salvage').split(',')){
 for(const level of severity.split(',').map(Number))for(const role of roles){
  if(process.env.ROLE&&!process.env.ROLE.split(',').includes(role.id))continue
  for(const trained of [false,true]){
   if(process.env.TRAINED!=null&&trained!==!!+process.env.TRAINED)continue
   const cfg={trial,role,level,strategy,trained}
   try{console.log(JSON.stringify(trip(cfg)))}
   catch(e){console.error(JSON.stringify({...cfg,role:role.id,error:e.message,stack:e.stack}));process.exitCode=1}
  }
 }
}
