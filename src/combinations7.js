import {trigger,cue} from './rhythm.js'
import {dist} from './room.js'
import {clear} from './firearms.js'
const {min,max}=Math
const close=(s,e,q,r)=>e.hp>0&&!e.death&&dist(q,e)<=r&&clear(s,q,e,.015)
const pin=(s,e)=>{
 if(e.boss)e.slow=max(e.slow||0,1.3)
 else e.stun=max(e.stun||0,.6)
 s.fx('shatter',e.x,e.z,.76,0x98e7ff)
}
export function coldMine(s){
 if(s.queue.length>=30)return
 const {x,z}=s.p
 s.queue.push({x,z,r:3,d:62,delay:2,mode:'mine7',color:0x72dcff,armed:true})
 s.fx('wave',x,z,2.3,0x73cfff)
}
export function primeMine(s,q){
 if(!q.armed||!s.enemies.some(e=>close(s,e,q,2.3)))return
 q.armed=false
 q.delay=min(q.delay,.14)
 s.fx('wave',q.x,q.z,3,0xffd184,{ttl:.17})
}
export function detonateMine(s,q){
 let caught=0
 for(const e of s.enemies)if(close(s,e,q,3+e.r*.72)){
  pin(s,e);caught++
 }
 if(caught)trigger(s,'trip')
 s.sound('shatter')
}
// Energy is evaluated at launch. Spending the next shot's energy before
// the projectile arrives cannot cancel an already valid opening.
export function beginBurst(s){
 const a=s.rig,p=s.p
 if(!s.linked.has('volley')||p.heavy)return
 const full=a.full7??=new Float64Array(64)
 full[s.shots&63]=p.energy>=s.energyMax?s.shots+1:0
}
export function burst(s,e,heavy,shotId){
 const {rig:a,p,t}=s
 if(heavy){
  if(!(a.surge7>t))return 0
  a.surge7=0
  p.energy=min(s.energyMax,p.energy+min(12,s.altCost))
  trigger(s,'volley')
  s.fx('wave',e.x,e.z,1.37,0xf5c862)
  return 18
 }
 if(a.surge7>t)return 0
 const v=a.volley7
 if(v&&v.e===e&&v.until>t){
  if(++v.n===3){
   a.surge7=t+3;a.volley7=null
   cue(s,'Короткая очередь','Усиленная ПКМ · 3 с','#ffcb7d',1.22,2)
  }
 }else a.volley7=a.full7?.[shotId&63]===shotId+1?{n:1,e,until:t+2.4}:null
 return 0
}
export function clinch(s,e){
 const p=s.p
 if(!s.linked.has('clinch')||!close(s,e,p,3))return false
 for(const q of s.enemies)if(close(s,q,p,3.7))pin(s,q)
 p.shield=min(s.shieldMax,p.shield+8)
 trigger(s,'clinch')
 return true
}
