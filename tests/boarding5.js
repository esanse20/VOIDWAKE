// Browser campaign policy. There are no writes to the run, actor, RNG,
// awards or save. Only qa.tick, qa.transition and ordinary controls drive it.
import {gain,deliberate} from './choices.js'
import {options,by,maxHP,allowed,outcome} from '../src/run.js'
import {supplyMenu} from '../src/provisions.js'
import {plans} from '../src/workshop.js'
import {search} from './sidepath.js'
import {replies} from '../data/signals.js'
import {events} from '../data/events.js'
import {weapons,modules} from '../data/gear.js'
import {reactionReady} from '../data/styles.js'
import {linked} from '../data/circuits.js'
const enabled=k=>!!document.querySelector('[data-a="'+k+'"]:enabled')
export function choose(g,route){
 const r=g.r,s=r.sector,hp=maxHP(r)-r.hp,stage=g.page
 if(stage==='map'){
  if(hp>11&&enabled('repair'))return ['repair']
  if(route.research){
   const ready=linked(r).find(link=>reactionReady(r,link.id))
   if(ready)return ['journal','kit:links','tune:'+ready.id+'-'+(route.risky?'pulse':'guard'),'back']
  }
  const prep=route.ordinal%2?'guard':'raid'
  const goods=supplyMenu(r)
  for(const id of ['aid','tune',prep,'grid','report']){
   if(id==='aid'&&hp<33||id==='grid'&&(r.contour.grid>=0||r.credits<535)||id==='report'&&r.credits<670)continue
   if(goods.some(g=>g.id===id&&!g.reason))return ['supplies','provision:'+id,'back']
  }
  const score=n=>{
   if(n.closed)return -100
   if(n.trial==='echo'&&route.depot)return 1000
   if(n.branch===route.branches[s])return 130
   if(n.depth===4&&n.branch==='safe')return 22
   if(!s&&!n.depth&&route.fail&&n.task==='grid')return 80
   if(n.depth===3&&n.kind==='shop'||route.depot&&n.depth===2&&n.kind==='signal')return 77
   if(route.contract==='medic'&&(n.kind==='rescue'||n.task==='evac'))return 70
   if(n.task&&['grid','evac','echoes','seal'].includes(n.task)&&!r.contour.jobs[n.task])return 57
   if(n.kind==='repair'&&hp>=30)return 36
   if(n.kind==='shop'&&r.credits>=120)return 25
   return ({shop:14,cache:16,ruin:16,signal:13,anomaly:8,station:11,battle:7,elite:6})[n.kind]||5
  }
  const pick=options(r).sort((a,b)=>score(b)-score(a))[0]
  return ['node:'+pick.id]
 }
 if(stage==='shop'){
  if(hp>=36&&enabled('service'))return ['service']
  const choice=r.goods.filter(x=>!x.gun&&enabled('buy:'+r.goods.indexOf(x))).sort((a,b)=>gain(r,b.id)-gain(r,a.id))[0]
  if(choice&&gain(r,choice.id)>1)return ['buy:'+r.goods.indexOf(choice)]
  const plan=plans(r).filter(p=>p.available&&p.shelf<0).sort((a,b)=>gain(r,b.m.id)-gain(r,a.m.id))[0]
  if(plan&&gain(r,plan.m.id)>2)return ['forge','plan:'+plan.c.id,'order:'+plan.c.id]
  return ['next']
 }
 if(stage==='forge')return ['back']
 if(stage==='reward'){
  const offers=[...r.offers].sort((a,b)=>gain(r,b)-gain(r,a))
  if(gain(r,offers[0])<2&&enabled('reroll'))return ['reroll']
  return [offers.length&&gain(r,offers[0])>0?'take:'+offers[0]:'take']
 }
 if(stage==='cargoChoice')return ['tradeIn:'+r.cargo.at(-1)]
 if(stage==='event'){
  const score=o=>o.hp*.13+o.parts*.79+o.credits*.017+o.charge*.025+gain(r,o.mod)-gain(r,o.recycle)+(o.tech?6:0)+(o.ambush?-4:0)
  const opts=replies(r,by(events,r.event)).map(([,fx],i)=>({i,o:outcome(r,fx)})).filter(({i,o})=>allowed(r,o)&&enabled('answer:'+i)).sort((a,b)=>score(b.o)-score(a.o))
  return ['answer:'+(opts.find(q=>q.i===2)||opts[0]).i]
 }
 if(stage==='repair')return ['answer:'+(hp>=34?0:1)]
 if(stage==='failed')return ['next']
 if(stage==='core')return ['end:'+([route.ending,2,1,0].find(i=>enabled('end:'+i)))]
 throw Error('Unhandled page '+stage)
}
export function play(route){
 const {g,tick,transition}=qa,s=g.sim,r=s.run
 let surveyed=false,n=0
 const skip=route.fail&&!r.cleared&&s.mission
 while(!s.done&&n++<60*230){
  if(route.depot&&s.world&&!surveyed&&(s.complete||s.peaceful)){
   search(s,route);surveyed=true
  }
  const i=deliberate(s)
  if(skip&&!s.complete){i.use=false;i.tapUse=false}
  tick(s,i)
 }
 if(!s.done)throw Error('Room over 230 s '+[r.seed,s.sector,s.task,s.p.x,s.p.z,s.wave,s.complete,s.world?.complex?.current.id,s.nearestLock?.id,s.nearestLock?.state,s.enemies.map(q=>[q.type,q.x,q.z]),JSON.stringify(deliberate(s),(k,v)=>k==='aim'?v?.type:v)])
 const row={n:r.cleared+1,done:s.done,task:s.task||s.kind,trial:r.node.trial,formation:r.node.formation,
  mutation:r.node.mutation,branch:r.node.branch,sec:+s.t.toFixed(2),hp:Math.ceil(s.p.hp),
  actions:s.shots,perfect:s.perfect,quick:s.stats.quick,links:s.stats.links,source:s.source}
 transition()
 return row
}
