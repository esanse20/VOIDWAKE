import {formations,mutations,trials} from '../data/threats.js'
import {cue} from './rhythm.js'
import {strikeSeam,trialStep,track} from './threatsBoss.js'

const {sin,cos,hypot,PI,min,max,round}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const visible=(s,a,b,r=.04)=>!s.lineOfSight||s.lineOfSight(a,b,r)
const aim=(p,a,r)=>({x:p.x+sin(a)*r,z:p.z+cos(a)*r})
const up=e=>e&&e.hp>0&&!e.death
const awake=e=>up(e)&&!e.watch
const variant={prism:5,drift:6,relay:7}
const mate=(s,e)=>s.enemies.find(v=>v!==e&&v.squad===e.squad&&awake(v))


const pairs={
 escort:[['shell','orb'],['shell','spider'],['warden','morph'],['coil','mortar'],['maw','scribe']],
 cross:[['suit','orb'],['mirror','spider'],['spider','morph'],['mortar','coil'],['scribe','shade']],
 pack:[['hound','suit'],['leaper','hound'],['morph','leaper'],['cutter','suit'],['shade','cutter']]
}
const inRoster=s=>s.wave===1||s.wave===s.waves&&!s.run.risk
const mutated=(s,j)=>j===0&&s.wave===(s.kind==='mini'?2:1)&&Object.hasOwn(mutations,s.run.node.mutation)
export function threatWave(s){
 if(s.kind!=='boss'||s.run.node.trial!=='echo')return false
 s.spawn('remnant',0,-3);s.sound('arrival')
 return true
}
export function threatSlot(s,j,type,elite,special){
 const {formation}=s.run.node
 if(!special&&j<2&&inRoster(s)&&Object.hasOwn(pairs,formation))type=pairs[formation][s.sector][j]
 return {type,elite:elite||mutated(s,j)}
}
export function markThreat(s,incoming,j){
 const {formation,mutation}=s.run.node
 if(j<2&&inRoster(s)&&Object.hasOwn(formations,formation))Object.assign(incoming,{formation,rank:j,squad:s.wave})
 if(incoming.rank===1&&formation!=='cross')placePartner(s,incoming)
 if(mutated(s,j))incoming.mutation=mutation
}
export function attachThreat(s,e,q){
 const trial=s.run.node.trial
 if(e.boss&&((trial==='echo'&&e.type==='remnant')||(trial==='petals'&&e.type==='mother')||(trial==='horizon'&&e.type==='horizon'))){
  e.trial=trial
  if(trial==='echo')e.name=trials.echo.name
 }
 if(q.formation)Object.assign(e,{formation:q.formation,rank:q.rank,squad:q.squad})
 if(q.mutation&&e.elite){
  e.mutation=q.mutation
  e.variant=variant[q.mutation]
 }
}

// A pair replaces two slots in a wave. If there is no safe staging point
// we keep the normal navigation result, never force a creature onto a wall.
function placePartner(s,q){
 const chief=s.spawns.find(v=>v.squad===q.squad&&v.rank===0)
 if(!chief||dist(chief,q)<4.61&&visible(s,chief,q))return
 const away=Math.atan2(chief.x-s.p.x,chief.z-s.p.z)
 for(const bend of [.58,-.58,1.51,-1.51,0,2.38,-2.38,PI]){
  const goal=aim(chief,away+bend,3.41)
  if(dist(goal,s.p)<4||s.blocked(goal,q.r)||!visible(s,chief,goal,.09))continue
  if(s.protocol8&&s.world?.complex&&s.world.complex.at(goal)!==s.world.complex.at(chief))continue
  if(s.spawns.some(o=>o!==q&&dist(goal,o)<max(1.9,o.r+q.r+.1)))continue
  if(s.enemies.some(o=>up(o)&&dist(goal,o)<o.r+q.r+.12))continue
  Object.assign(q,goal)
  return
 }
}
export function readyThreat(s,e){
 if(e.formation==='cross'){
  e.side=e.rank===0?1:-1
  if(e.rank)e.cd+=.73
 }
 if(e.mutation)e.variant=variant[e.mutation]
}
export function threatTarget(s,e,p){
 // Only the second hunter pursues an old position. The lead may acquire
 // another target next cycle, never in the middle of a telegraphed strike.
 return e.decoy?.end>s.t?e.decoy:p
}
export function squadWind(s,e,p){
 const other=mate(s,e)
 if(!other)return
 if(e.formation==='cross'){
  // Keep the attacks distinct; no pair can fire on the same beat.
  other.cd=max(other.cd,e.windMax+.43)
  track(s,'cross')
 }else if(e.formation==='pack'&&!e.rank&&!(e.disrupted>s.t)){
  other.decoy={x:p.x,z:p.z,vx:0,vz:0,end:s.t+2.18}
  s.fx('wave',p.x,p.z,1.09,0xff9832)
  track(s,'pack')
 }
}
function squadStep(s,e){
 const other=mate(s,e)
 if(e.formation==='cross'){
  if(other)e.paired=true
  else if(e.paired){
   e.paired=false
   e.weak=max(e.weak,1.47)
   s.fx('shatter',e.x,e.z,.92,0xffcc79)
   track(s,'crossBreak')
  }
 }else if(e.formation==='escort'&&e.rank===0){
  const guard=other&&!e.stun&&!e.wind&&!(e.disrupted>s.t)&&dist(e,other)<=6.4&&visible(s,e,other)
  if(guard){
   if(!e.guarding)track(s,'escort')
   other.protected=max(other.protected,.09)
  }
  e.guarding=!!guard
 }else if(e.formation==='pack'&&e.decoy&&(e.decoy.end<=s.t||!other)){
  e.decoy=null
 }
}
function legalLanding(s,e,q){
 if(s.blocked(q,e.r)||!visible(s,e,q,e.r)||dist(q,s.p)<e.r+s.p.r+.26)return false
 return !s.enemies.some(v=>v!==e&&up(v)&&dist(v,q)<v.r+e.r+.04)
}
function shiftSpot(s,e){
 const sign=e.side||1
 for(const extra of [1.32,-1.32,2.04,-2.04,PI,.69,-.69]){
  for(const length of [3.65,2.46]){
   const q=aim(e,e.a+extra*sign,length)
   if(legalLanding(s,e,q))return q
  }
 }
 return null
}
function linkedAlly(s,e){
 let winner=null,range=8.4
 for(const v of s.enemies){
  if(v===e||!awake(v)||v.boss)continue
  const d=dist(e,v)
  if(d>2&&d<range&&visible(s,e,v,.08)){range=d;winner=v}
 }
 return winner
}
function clearMod(e){
 e.augment=null
 e.landing=null
 e.arcMate=null
 e.arcEnd=null
}
function interrupt(s,e,label){
 if(!e.augment)return
 // The ordinary collision loop may already hold a reference to a warning
 // array. Invalidate those objects before unlinking them.
 for(const q of s.warns)if(q.owner===e&&q.mutation){q.phase=-1;q.time=0}
 s.warns=s.warns.filter(q=>q.time>0)
 e.wind=0
 e.salvo=null
 e.cycle++
 e.weak=max(e.weak,1.24)
 e.recover=max(e.recover,.55)
 e.cd=1.1
 clearMod(e)
 s.fx('shatter',e.x,e.z,1.42,0xffdc98)
 cue(s,label,'Броня открыта','#ffd895',1.2,1)
 track(s,'interrupt')
}
// A mutation replaces every other attack, starting with the first. The
// previous four random elite variants do not stack on top of it.
export function mutationWind(s,e,mark){
 if(!e.mutation||e.cycle%2)return false
 e.augment=e.mutation
 e.salvo=null
 const M=mutations[e.mutation]
 const wave=(kind,args)=>mark(kind,{...args,mutation:e.mutation,color:M.color,dmg:round(e.dmg*.83)})
 e.wind=e.windMax=1.16
 const old=s.warns.length
 if(e.mutation==='prism'){
  for(const side of [-1,1]){
   const from=aim(e,e.a+PI/2,side*1.72)
   if(visible(s,e,from))wave('line',{...from,width:.87,r:11.2})
  }
 }else if(e.mutation==='drift'){
  e.landing=shiftSpot(s,e)
  wave('circle',{r:2.26})
  if(e.landing)s.fx('wave',e.landing.x,e.landing.z,1.15,M.color)
 }else if(e.mutation==='relay'){
  const ally=linkedAlly(s,e)
  if(ally){
   e.arcMate=ally
   e.arcEnd={x:ally.x,z:ally.z}
   wave('line',{a:Math.atan2(ally.x-e.x,ally.z-e.z),r:dist(e,ally),width:1.04})
  }
 }
 // Neither a narrow corner nor an isolated foe can generate an invisible
 // deflected beam. A single centered ring replaces an impossible cast.
 if(s.warns.length===old)wave('ring',{r:3.26,width:1.34})
 track(s,e.mutation)
 return true
}
function lostRelay(s,e){
 return e.augment==='relay'&&e.arcMate&&(!up(e.arcMate)||dist(e.arcMate,e.arcEnd)>2.35||!visible(s,e,e.arcMate))
}
export function mutationRelease(s,e,d){
 if(!e.augment)return false
 if(lostRelay(s,e)){
  interrupt(s,e,'Нить оборвана')
  return true
 }
 if(e.augment==='drift'){
  if(e.landing&&legalLanding(s,e,e.landing)){
   const {x,z}=e
   s.move(e,e.landing.x-x,e.landing.z-z)
   e.side*=-1
   s.fx('beam',x,z,.09,mutations.drift.color,{X:e.x,Z:e.z,ttl:.3})
   track(s,'relocation')
  }
  e.weak=max(e.weak,1.22)
 }
 s.fx('spark',e.x,e.z,.91,mutations[e.augment].color)
 clearMod(e)
 e.recover=.48
 e.cd=d.cd*.8*(s.level>=1?.9:1)
 e.cycle++
 return true
}
export function tickThreats(s,dt){
 for(const e of s.enemies){
  if(!awake(e))continue
  if(e.trial)trialStep(s,e,dt)
  if(e.formation)squadStep(s,e)
  if(lostRelay(s,e))interrupt(s,e,'Нить оборвана')
  // An ordinary metamorphosis can cancel a windup before it fires.
  if(e.augment&&!e.wind)clearMod(e)
 }
}
export function threatHit(s,e,mode,heavy,shotId){
 if(mode!=='direct'&&mode!=='blast')return
 if(e.seam)strikeSeam(s,e,shotId)
 if(!heavy)return
 if(e.augment==='prism'||e.augment==='relay')interrupt(s,e,'Заряд сбит')
 if(e.rank===0&&(e.formation==='escort'||e.formation==='pack')&&!(e.disrupted>s.t)){
  const other=mate(s,e)
  if(!other)return
  e.disrupted=s.t+2.35
  if(e.formation==='escort'){
   e.guarding=false
   // Remove only the 90 ms pulses continually refreshed by this link.
   if(other.protected<=.091)other.protected=0
  }else other.decoy=null
  s.fx('shatter',e.x,e.z,1.12,0xffdc98)
  cue(s,e.formation==='escort'?'Прикрытие снято':'Метка сбита','На 2,35 с','#ffd895',1.02,1)
  track(s,'disrupt')
 }
}
