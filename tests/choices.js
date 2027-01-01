// A second reference pilot. Only uses public controls, current targets and the visible cards.
import {by,modules} from '../data/gear.js'
import {events} from '../data/events.js'
import {linked} from '../data/circuits.js'
import {advance,chooseEvent,maxHP,repair,buy,service,outcome,allowed,infirmary,reroll,take} from '../src/run.js'
import {canRisk,exchange,inventoryFull} from '../src/salvage.js'
import {plans,order} from '../src/workshop.js'
import {dist} from '../src/room.js'
import {pilot} from './pilot.js'
export function deliberate(s){
 const i=pilot(s),{weapon:w,p,kit:k}=s
 if(s.complete||s.peaceful)return i
 i.reload=k.loading>0&&!k.attempt&&p.loading>=.5
 const e=i.aim
 if(!e)return i
 const d=dist(e,p)
 if(!i.dash&&!w.arc&&['scatter','disc'].includes(w.id)&&!s.items.some(t=>!t.used&&t!==s.target)&&d>2.42&&d<6.45){
  const n=s.toward(p,e)
  i.x=n.x;i.z=n.z
 }
 if(s.role.id==='engineer')i.skill=d<8.1
 if(s.role.id==='conduit')i.skill=d<5.24
 if(!i.fire)return i
 const breakable=e.crack>s.t&&d<=w.range+e.r
 let secondary=false
 if(w.id==='plasma')secondary=k.used>=w.cell*.78
 else if(w.id==='rail'||w.id==='scatter'||w.id==='gravity')secondary=d<w.range
 else if(w.id==='disc')secondary=d<=2.86+e.r
 else secondary=d<(w.arc?w.range*1.1:3.72)+e.r
 i.alt=p.energy>=s.altCost&&(breakable||secondary&&p.energy>=s.altCost+(i.skill&&p.cd<.9?29:10))
 if(w.id==='disc'&&d>3.1+e.r)i.alt=false
 return i
}
const base={
 plate:8,renew:8,guard:9,convert:9,pulse:5,mirror:10,wing:5,flow:4,loop:8,
 shatter:5,frost:6,edge:6,rapid:6,motor:6,claw:6,fang:4,phase:7,needle:4,
 drone:7,link:6,prism:6,ruin:4,blood:7,lava:5,twin:6,scope:4,echo:7
}
function weight(r,mods){
 const suit=r.role,g=r.weapon,far=['rifle','rail','plasma','arc'].includes(g)
 let score=0
 for(const m of mods){
  score+=base[m]||3
  if(suit==='engineer'&&['link','motor'].includes(m))score+=3
  if(far&&m==='scope'||!far&&m==='sweep')score+=2
  if(g==='hammer'&&m==='shatter'||g==='arc'&&m==='coil')score+=3
 }
 return score+linked(r,mods).length*6
}
export function gain(r,id){
 const missing=maxHP(r)-r.hp
 if(!id)return 0
 if(id==='tech')return 6.7
 if(id==='care')return Math.min(7,missing*.124)+1
 if(id==='tools')return missing>=32&&r.parts<3?6:1.75
 if(id==='energy')return r.charge<34?3:1
 if(id==='funds')return r.credits<50?2.45:.9
 if(id.startsWith('pact-'))return r.difficulty<=3?4:.1
 if(!by(modules,id))return 0
 const score=weight(r,r.mods)
 if(!inventoryFull(r))return weight(r,[...r.mods,id])-score
 return Math.max(...r.mods.map(old=>weight(r,r.mods.map(m=>m===old?id:m))-score))
}
export function prepareRoute(r){
 if(r.inventory.includes(r.inventory[0]))r.weapon=r.inventory[0]
 while(maxHP(r)-r.hp>18&&repair(r)){}
 if(!r.cargo?.length)return
 for(const alt of [...r.cargo]){
  if(gain(r,alt)<=0)continue
  const score=id=>weight(r,r.mods.map(m=>m===id?alt:m))
  const old=[...r.mods].sort((a,b)=>score(b)-score(a))[0]
  exchange(r,old,alt)
 }
}
export function chooseNode(r,options,bold=false){
 const short=maxHP(r)-r.hp>25
 const score=n=>({repair:short?12:5,shop:r.credits>=85?11:4,anomaly:7,cache:8,signal:7,ruin:7,mini:4,elite:3}[n.kind]||2)+(bold&&canRisk(n)?12:0)
 const n=[...options].sort((a,b)=>score(b)-score(a))[0]
 return [n.id,bold&&canRisk(n)]
}
export function peaceful(r,allowOrders=false){
 if(r.stage==='event'){
  const value=o=>o.hp*.13+o.parts*.79+o.credits*.017+o.charge*.025+gain(r,o.mod)-gain(r,o.recycle)+(o.tech?6:0)+(o.ambush?-4:0)
  const offer=by(events,r.event).options.map((q,i)=>({i,o:outcome(r,q[1])})).filter(q=>allowed(r,q.o)).sort((a,b)=>value(b.o)-value(a.o))[0]
  if(!offer||!chooseEvent(r,offer.i,r.cargo?.at(-1)))throw Error('event '+r.event)
 }else if(r.stage==='repair')infirmary(r,maxHP(r)-r.hp<38)
 else{
  while(maxHP(r)-r.hp>26&&service(r)){}
  const best=r.goods.filter(o=>!o.gun&&o.cost<=r.credits).sort((a,b)=>gain(r,b.id)-gain(r,a.id))[0]
  if(best&&gain(r,best.id)>1.5)buy(r,r.goods.indexOf(best),r.cargo?.at(-1))
  if(allowOrders&&r.parts>=2){
   const fit=plans(r).filter(o=>o.available&&o.shelf<0).sort((a,b)=>gain(r,b.m.id)-gain(r,a.m.id))[0]
   if(fit&&gain(r,fit.m.id)>2.7)order(r,fit.c.id,r.cargo?.at(-1))
  }
  advance(r)
 }
}
export function selectCard(r){
 const best=()=>[...r.offers].sort((a,b)=>gain(r,b)-gain(r,a))[0]
 let choice=best()
 if(gain(r,choice)<3.15&&r.parts>5&&reroll(r))choice=best()
 if(!take(r,choice,r.cargo?.at(-1)))throw Error('cannot take '+choice)
 return choice
}
