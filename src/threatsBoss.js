// The existing five guardians keep their bodies, health, phase thresholds and
// precise-dodge openings. Only explicit challenge nodes select this choreography.
import {cue} from './rhythm.js'

const {sin,cos,hypot,max,abs,PI}=Math
const TAU=2*PI
const rotations={
 petals:[
  ['openFan','bloom','brood','frost'],
  ['openFan','veil','bloom','openFan','brood'],
  ['openFan','brood','veil','openFan','frost']
 ],
 horizon:[
  ['seam','record','gun','rift'],
  ['seam','veil','rift','record'],
  ['seam','split','leap','seam','rift','record']
 ],
 echo:[
  ['memory','rush','cleave','slam'],
  ['memory','pulse','leap','split'],
  ['memory','wheel','rush','memory','pulse','split']
 ]
}
export const trialMove=(e,d)=>(rotations[e.trial]||d.patterns)[e.phase-1]
const xy=(o,a,r)=>({x:o.x+sin(a)*r,z:o.z+cos(a)*r})
const range=(o,p)=>hypot(o.x-p.x,o.z-p.z)
const side=(o,p,a)=>(p.x-o.x)*cos(a)-(p.z-o.z)*sin(a)
const counterTint=0x9ffff6
export function track(s,name){
 const counters=s.stats.threats??={}
 counters[name]=(counters[name]||0)+1
}
function expose(s,e,title){
 // Do not cancel a dash crack or grant another one. One window, not a stack.
 e.weak=max(e.weak,2.1)
 if(!e.wind)e.recover=max(e.recover,.92)
 s.fx('shatter',e.x,e.z,1.52,counterTint)
 cue(s,title,'Ядро открыто · ×1,6','#a2fff6',1.26,1)
 track(s,e.trial)
}
function wind(s,e,t){
 // Avoid putting the next high-tier stabilizer directly on a counter window.
 // A warning already on the ground keeps its original timing.
 e.wind=e.windMax=t
 if(s.level>=7)s.pressure=max(s.pressure||5.5,s.t+t+1.12)
}
function fanWind(s,e){
 const sign=(e.cycle+e.phase)%2===1?1:-1
 const spread=1.38-.12*(e.phase-1)
 // Keep the entire highlighted lane on the platform, even near a corner.
 let a=e.a
 for(const offset of [sign*.43,-sign*.43,0,sign*1.05,-sign*1.05,sign*1.7,-sign*1.7,PI]){
  const aim=e.a+offset
  if([-.23,0,.23].every(dx=>!s.blocked(xy(e,aim+dx,4.78),.52))){a=aim;break}
 }
 e.opening={x:e.x,z:e.z,a,spread,ready:false,held:0}
 e.a=a
 wind(s,e,1.18)
}
// The actual azimuths are shared by Stage.predict and launchPattern.
// Across the wide gap there are zero projectiles, not transparent bullets.
export function openFan(e,d){
 const g=e.opening,count=9+e.phase
 return {a:g.a+PI,count,gap:(TAU-g.spread)/(count-1),speed:4.1,dmg:10,r:.21,color:d.glow}
}
export function inOpening(g,p){
 const dx=p.x-g.x,dz=p.z-g.z
 const forward=dx*sin(g.a)+dz*cos(g.a),lateral=abs(side(g,p,g.a))
 // Perpendicular clearance to the center line of the nearer live petal.
 return forward>=1.88&&forward<=4.75&&lateral<=1.05&&
   forward*sin(g.spread*.5)-lateral*cos(g.spread*.5)>=.76
}
function seamWind(s,e,p,mark){
 const sign=(e.phase+e.cycle)%2===1?1:-1
 const turn=.32+(e.phase-1)*.055
 // A single straight meridian intersects the locked position of the guardian.
 // Pick the sign whose destination remains on the platform.
 let a=e.a+sign*turn
 for(const offset of [sign*turn,-sign*turn,sign*.91,-sign*.91,sign*1.48,-sign*1.48,sign*2.15,-sign*2.15]){
  const axis=e.a+offset
  const destination=xy(e,axis+(side(e,p,axis)>=0?-1:1)*.53,3.55)
  if(!s.blocked(destination,.68)){a=axis;break}
 }
 const target=side(e,p,a)>=0?-1:1
 // Project all four corners onto the axis. Centring a fixed-length ray
 // on an off-centre guardian can leave the opposite corner uncovered.
 const half=abs(s.w*sin(a))+abs(s.h*cos(a))
 const root=xy(e,a,-e.x*sin(a)-e.z*cos(a)-half),color=0xff4b8b
 const seam=e.seam={x:e.x,z:e.z,a,target,shot:s.shots,ready:false,goal:xy(e,a+target*.53,3.55)}
 wind(s,e,1.24)
 mark('line',{...root,a,r:half*2,width:1.55,color})
 if(e.phase>=2)mark('line',{...xy(root,a+PI/2,-target*4.28),a,r:half*2,width:1.34,delay:1.53,color})
 if(e.phase===3){
  const before=xy(e,a,Math.max(1.6,range(e,p)))
  mark('circle',{...xy(before,a+PI/2,-target*1.78),r:1.34,delay:1.78,color:0xff7839})
 }
 // The marker is advisory. Any point at least 1.1 m across the seam qualifies.
 if(s.blocked(seam.goal,.5))seam.goal=xy(e,a+target*.85,2.18)
}
export const acrossSeam=(g,p)=>side(g,p,g.a)*g.target>1.10
export function strikeSeam(s,e,shotId){
 const g=e.seam
 if(!g?.ready||g.end<=s.t||shotId<=g.shot||!acrossSeam(g,s.p))return
 e.seam=null
 expose(s,e,'Шов развёрнут')
}
function memoryWind(s,e,p,mark){
 // The guardian follows one fixed last footprint. Older, separated marks
 // detonate in order and can catch it. Never read a future player position.
 const to={x:p.x,z:p.z}
 const ghosts=[]
 for(const q of e.memory){
  if(range(q,to)<1.86||ghosts.some(v=>range(v,q)<1.8))continue
  ghosts.push(q)
  if(ghosts.length===e.phase)break
 }
 wind(s,e,1.32)
 for(const [i,q]of ghosts.entries()){
  mark('circle',{x:q.x,z:q.z,r:1.38,delay:1.32+.19*i,memory:true,color:0xff8a4c})
 }
 mark('circle',{...to,r:1.74,delay:1.58+.19*ghosts.length,color:0xff477d})
 e.imprint={to,phase:e.phase}
}
export function trialWind(s,e,p,mark){
 switch(e.action){
  case 'openFan':fanWind(s,e);return true
  case 'seam':seamWind(s,e,p,mark);return true
  case 'memory':memoryWind(s,e,p,mark);return true
 }
 return false
}
export function trialStride(s,e,dt){
 if(e.action!=='memory'||!e.imprint)return
 const {to}=e.imprint,d=range(e,to)
 if(d<.15)return
 const length=Math.min(d,dt*3.1)
 s.move(e,(to.x-e.x)*length/d,(to.z-e.z)*length/d)
 e.stride+=length*2.45
 e.motion=1
}
export function trialRelease(s,e){
 if(e.action==='openFan'){
  Object.assign(e.opening,{x:e.x,z:e.z,ready:true,end:s.t+1.92})
  // Give enough time to walk into the opening before another windup.
  e.cd=max(e.cd,1.58)
  e.recover=.62
 }else if(e.action==='seam'){
  Object.assign(e.seam,{ready:true,shot:s.shots,end:s.t+2.55})
  e.cd=max(e.cd,2.02)
  e.recover=.61
 }else if(e.action==='memory'){
  e.recover=.82
 }
}
export function trialStep(s,e,dt){
 const g=e.opening
 if(g){
  if(!g.ready){g.x=e.x;g.z=e.z}
  else if(g.end<=s.t)e.opening=null
  else{
   g.held=inOpening(g,s.p)?g.held+dt:0
   if(g.held>=.16){
    e.opening=null
    expose(s,e,'Просвет найден')
   }
  }
 }
 if(e.seam?.ready&&e.seam.end<=s.t)e.seam=null
 if(e.imprint&&!e.stun){
  let pending=false
  for(const q of s.warns){
   if(q.owner!==e||!q.memory||q.phase!==e.phase)continue
   pending=true
   // A footprint catches the guardian as it crosses the mark. The opening
   // is still delayed until the visible flare, even if it runs past it.
   if(!q.caught&&range(q,e)<=q.r+e.r*.26){
    q.caught=true
    s.fx('wave',q.x,q.z,.92,counterTint)
   }
   if(q.caught&&q.time<=dt+1e-8){
    e.imprint=null
    expose(s,e,'Часовой в ловушке')
    return
   }
  }
  if(!pending&&!e.wind)e.imprint=null
 }
}
export function clearTrial(e){
 e.opening=null
 e.seam=null
 e.imprint=null
}
export function trialOrder(s,e){
 if(e.opening?.ready)return 'В просвет   /   '+max(0,e.opening.end-s.t).toFixed(1)+' с'
 if(e.seam?.ready)return (acrossSeam(e.seam,s.p)?'Ударьте стража':'За линию к метке')+'   /   '+max(0,e.seam.end-s.t).toFixed(1)+' с'
 return ''
}

