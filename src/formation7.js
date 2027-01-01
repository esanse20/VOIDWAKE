// Local decisions only. Steering can change until the tell starts. During
// wind-up the original azimuth, landing mark and projectile fan stay locked.
const {hypot,min,max,cos,sin,abs}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const live=e=>e&&e.hp>0&&!e.death&&!e.watch
const open=(s,e,q)=>s.world.complex.at(q)===s.world.complex.current&&
 !s.blocked(q,e.r+.04)&&s.world.complex.current.ports.every(d=>dist(q,d)>1.34)
const facing=(p,a,r)=>({x:p.x+sin(a)*r,z:p.z+cos(a)*r})
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function channel(s,e){
 const a=e.source7
 if(!a)return
 if(!live(a)||a.stun>0||dist(e,a)>5.26||!s.lineOfSight(e,a,.09)||!e.protected){
  // The escort's short independent shield is recalculated by tickThreats.
  if(e.protected<=2.821)e.protected=0
  e.source7=null
 }
}
// Several parallel walls of frost can leave only a sub-body sliver.
// Count the delayed return stroke, too, not just actors still winding up.
const icePosts=new Set(['skater','mirror','spider','narwhal','bellows','cairn'])
export function readyToCast(s,e){
 const a=e.post||s.protocol8&&(e.tempo8??={pace:s.sector>=2?3:2})
 if(!a)return true
 if(a.loop)a.loop=null
 let count=0,recent=0
 for(const n of s.enemies)if(n!==e&&live(n)&&n.wind){
  count++
  if(n.windMax-n.wind<.145)recent++
 }
 const cap=s.protocol8?(s.kind==='boss'?2:s.sector>=2||a.pace>=3?3:2):a.pace>=3?3:2
 if(s.dark9&&!e.boss&&s.warns.length){
  // Let a salvo finish before another line pair starts on the ice deck.
  // This is a local reservation, not a cooldown applied to all creatures.
  const ice=s.sector===1&&icePosts.has(e.type)
  let marks=0
  for(const w of s.warns){
   if(w.owner.death||w.time<.14||w.owner===e)continue
   // A previous mark can linger after that creature has released its
   // attack. Don't cross a fresh pair of lines with a second slow field.
   if(++marks>=5||ice&&(w.kind==='line'||w.slow)&&w.time>.32){recent++;break}
  }
 }
 if(!recent&&count<cap||!s.protocol8&&a.deferred&&e.age-a.deferred>1.08){
  a.deferred=0;return true
 }
 if(!a.deferred)a.deferred=e.age
 e.cd=.097
 return false
}
function support(s,e,p){
 let best,score=-Infinity
 for(const v of s.enemies){
  if(v===e||!live(v)||v.boss||v.type==='warden')continue
  const d=dist(e,v)
  if(d>9.9)continue
  const value=(v.elite?3:0)+(v.wind?1.75:0)+(s.lineOfSight(e,v,.09)?2:0)-d*.48-(v.protected?1:0)
  if(value>score){best=v;score=value}
 }
 if(!best)return
 const away=angle(p,best)
 for(const drift of [.26*e.side,-.57*e.side,1.48*e.side,-1.47*e.side,0]){
  const q=facing(best,away+drift,3.04)
  if(open(s,e,q)&&s.lineOfSight(best,q,.13)&&s.lineOfSight(q,p,.1))return q
 }
 if(dist(e,best)>4.47&&s.world.complex.at(best)===s.world.complex.current)return {x:best.x,z:best.z}
}
// Look for a firing position on this side of the bulkhead. Distance and
// current occupation resolve ties; a lost sight line is not a free attack.
function relocate(s,e,p,reach,blocked){
 const side=e.side,a=angle(p,e),role=e.post.role
 const d=min(reach-.4,role==='hold'?4.8:role==='support'?6.62:8.25)
 let best,bestCost=Infinity
 if(!blocked&&role==='support'){
  const q=support(s,e,p)
  if(q)return q
 }
 for(const delta of [.41,1.01,-.33,1.53,-1.23,2.38,-2.16]){
  const q=facing(p,a+delta*side,d)
  if(!open(s,e,q)||!s.lineOfSight(q,p,.18))continue
  let cost=dist(e,q)+(s.lineOfSight(e,q,e.r)?0:3.37)+(delta<0?1:0)
  for(const n of s.enemies)if(live(n)&&n!==e&&dist(n,q)<2.52)cost+=3.8
  if(cost<bestCost){bestCost=cost;best=q}
 }
 return best
}
function pursuit(s,e,p,range){
 if(range<2.64||!s.lineOfSight(e,p,.09))return
 const {role,side,rank}=e.post
 if(role==='heavy'){
  // Hold a lane across the pilot's course. A stationary pilot can bait it.
  const q={x:p.x+min(2,max(-2,(p.vx||0)*.48)),z:p.z+min(2,max(-2,(p.vz||0)*.48))}
  return open(s,e,q)?q:null
 }
 const a=angle(p,e)
 for(const dir of [side,-side]){
  const q=facing(p,a+dir*(role==='flank'?1.29:.62),role==='flank'?2.29:1.04+rank*.083)
  if(open(s,e,q)&&s.lineOfSight(e,q,e.r)&&s.lineOfSight(p,q,.05))return q
 }
}
// A brief commitment makes movement legible and bounds ray queries. A
// pursuer that has made no progress for 0.62s gives direct navigation priority.
export function steerPost(s,e,p,range,reach,blocked){
 const a=e.post
 if(!a||e.decoy?.end>s.t||e.molt)return
 // When both flanking routes look equally useful, rotating samples can
 // cancel one another. Detect a whole loop, including a return to the
 // starting point. Use ordinary in-room navigation until a shot is clear.
 if(!blocked&&range<=reach+.3)a.loop=null
 else{
  const k=a.loop
  if(k?.direct)return
  if(!k||dist(e,k)>1.64)a.loop={x:e.x,z:e.z,at:e.age}
  else if(e.age-k.at>(s.protocol8?1.86:2.42)){
   k.direct=true;a.goal=null;a.next=0
   return
  }
 }
 if(!a.since||e.age>=a.since+.62){
  const stuck=a.last&&dist(e,a.last)<.16&&range>reach+.42
  a.last={x:e.x,z:e.z};a.since=e.age
  if(stuck){
   e.side=-e.side;a.skip=e.age+.88;a.next=0;a.goal=null
  }
 }
 if(a.skip>e.age)return
 if(!a.next||a.next<=e.age||a.blocked!==blocked){
  a.blocked=blocked
  a.next=e.age+.42+.047*(a.rank%4)
  if(a.role==='support'||a.role==='gun'||a.role==='hold')a.goal=relocate(s,e,p,reach,blocked)
  else a.goal=pursuit(s,e,p,range)
 }
 if(!a.goal||dist(e,a.goal)<.53||dist(p,a.goal)>max(reach+3.1,7))return
 return a.goal
}
export function keepSpace(s,e,dir,p){
 if(!e.post)return dir
 let x=dir.x,z=dir.z
 // Separate bodies well before hard contact. The foremost close attacker
 // keeps the approach; gunners on the same axis yield the doorway.
 for(const n of s.enemies){
  if(n===e||!live(n)||abs(n.z-e.z)>2.57||abs(n.x-e.x)>2.57)continue
  const d=dist(n,e),radius=e.r+n.r+.84
  if(d>radius||d<.01)continue
  const f=(radius-d)/d*(dist(n,p)<dist(e,p)?.94:.49)
  x+=(e.x-n.x)*f;z+=(e.z-n.z)*f
 }
 const length=max(1,hypot(x,z))
 return {x:x/length,z:z/length}
}

// A pilot can enter a gap narrower than an armoured pursuer. Approach an
// attack position on this side of the gap, never its blocked centre. The
// previous nearest-cell projection could send a claw back by three metres.
export function attackPoint(s,e,p,reach){
 if(!s.protocol8||!e.post?.loop?.direct||p!==s.p||!s.blocked(p,e.r))return p
 const a=e.post
 if(a.approach&&a.approach.until>e.age&&dist(a.approach,p)<reach+.1&&s.lineOfSight(p,a.approach,.09))return a.approach
 const radius=min(1.86,reach*.88),toward=angle(p,e)
 for(const bend of [0,.53,-.53,1.05,-1.05,1.57,-1.57,2.1,-2.1,2.62,-2.62,3.14]){
  const q=facing(p,toward+bend,radius)
  if(!open(s,e,q)||!s.lineOfSight(p,q,.09))continue
  q.until=e.age+.36
  return a.approach=q
 }
 return p
}

// Rare recovery when an old target had no route, a later target is close
// enough to reuse the stale result, and a column blocks direct steering.
// Re-use the same actor-clearance graph, at most twice per second.
export function chase8(s,e,t,reach){
 if(!s.protocol8||!e.post||!s.walkPath)return s.toward(e,t)
 const a=e.post
 if(a.loop?.direct&&(dist(e,t)>reach*.75||s.dark9&&!s.lineOfSight(e,t,.09))){
  if(!a.sample||e.age>=a.sample.until){
   if(a.sample&&dist(a.sample,e)<.18)a.detour=s.walkPath(e,t,e.r)
   a.sample={x:e.x,z:e.z,until:e.age+.51}
  }
  const route=a.detour
  if(route?.length){
   while(route.length&&dist(e,route[0])<.13)route.shift()
   if(route.length&&s.lineOfSight(e,route[0],e.r)){
    const q=route[0],d=dist(q,e)
    return {x:(q.x-e.x)/d,z:(q.z-e.z)/d}
   }
   a.detour=null
  }
 }else{a.sample=null;a.detour=null}
 return s.toward(e,t)
}
