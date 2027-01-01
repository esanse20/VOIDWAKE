// Tactical signs use the existing pooled floor geometry. Red remains reserved
// for damage, paired diamonds indicate a place where a counter can be earned.
import {mutations} from '../data/threats.js'
const {sin,cos,hypot,min,PI}=Math
const teal=0x9ffff6,amber=0xffc362,ink=0x031621
const at=(g,a,r)=>({x:g.x+sin(a)*r,z:g.z+cos(a)*r})
const offset=(g,a,r,d)=>at(at(g,a,r),a+PI*.5,d)
const live=e=>e.hp>0&&!e.death&&!e.watch

export function paintThreats(stage,s,{ring,arc,pointer,gem}){
 if(s.complete||s.p.death)return
 const lift=stage.reduce?0:.048*sin(s.t*4)
 const sign=(shape,p,size,color,a=0,opacity=.95)=>{
  stage.flat(shape,p.x,p.z,size,color,opacity,.146,a).renderOrder=2
 }
 const beacon=(p,ready)=>{
  const size=ready?.164:.132
  stage.mesh(gem,p.x,.36+lift,p.z,size*1.52,size*2.39,size*1.52,ink,.96)
  const m=stage.mesh(gem,p.x,.38+lift,p.z,size,size*1.98,size,ready?0xf9ffff:teal)
  m.renderOrder=2
 }
 for(const e of s.enemies){
  if(!live(e))continue
  if(e.source7&&e.protected&&live(e.source7)){
   const v=e.source7
   stage.beam(v.x,v.z,e.x,e.z,0xffcb76,.053,.76,.76,.62)
   sign(arc(.85,1.3),v,v.r+.27,amber,Math.atan2(e.x-v.x,e.z-v.z))
  }
  if(e.open7?.ready&&e.open7.mark){
   const g=e.open7
   sign(ring,g.mark,g.width,teal)
   beacon(g.mark,true)
  }
  if(e.opening){
   // Stay well inside the perpendicular clearance of the nearest projectiles.
   const g=e.opening,a=g.a
   for(const side of [-1,1]){
    const p=offset(g,a,3.35,side*.72)
    beacon(p,g.ready)
    sign(pointer,p,.64,teal,a-side*PI*.5)
   }
   for(const r of [2.28,4.38])sign(arc(.956,.36),g,r,teal,a,g.ready?.98:.56)
  }
  if(e.seam){
   const g=e.seam,a=g.a+g.target*PI*.5
   beacon(g.goal,g.ready)
   sign(ring,g.goal,.54,teal,0,g.ready?.94:.62)
   for(const d of [.54,1.08])sign(pointer,at(g.goal,a,-d),.76,teal,a)
   if(g.ready){
    // Retain a fine reference after the dangerous red meridian has fired.
    const end=sign=>{
     const x=sign*sin(g.a),z=sign*cos(g.a)
     const r=min((s.w-Math.sign(x)*g.x)/(Math.abs(x)||1e-8),(s.h-Math.sign(z)*g.z)/(Math.abs(z)||1e-8))
     return {x:g.x+x*r,z:g.z+z*r}
    }
    const l=end(-1),r=end(1)
    stage.beam(l.x,l.z,r.x,r.z,teal,.052,.13,.13,.78)
   }
  }
  if(e.trial==='echo'){
   if(e.imprint){
    for(const q of s.warns)if(q.owner===e&&q.memory&&q.phase===e.phase){
     // The smaller amber notches identify the old marks that can trap it.
     for(const a of [-PI/2,PI/2])sign(pointer,at(q,a,.71),.61,q.caught?teal:0xffefb5,a+PI)
     if(q.caught)sign(ring,q,.39,teal)
    }
   }else if(!e.wind){
    let last=null
    for(const p of e.memory){
     if(last&&hypot(p.x-last.x,p.z-last.z)<1.36)continue
     sign(arc(.82,4.61),p,.33,amber,e.a,.64)
     last=p
    }
   }
  }
  if(e.guarding){
   const q=s.enemies.find(v=>v!==e&&v.squad===e.squad&&live(v))
   if(q){
    stage.beam(e.x,e.z,q.x,q.z,amber,.069,.86,.54,.88)
    const a=Math.atan2(q.x-e.x,q.z-e.z)
    sign(arc(.88,1.23),e,e.r+.25,amber,a)
    sign(arc(.88,1.23),q,q.r+.25,amber,a+PI)
    // Chevrons follow the shield from its source to the protected creature.
    const spacing=hypot(q.x-e.x,q.z-e.z)-e.r-q.r
    if(spacing>.84)for(const d of [.36,.63])sign(pointer,at(e,a,e.r+spacing*d),.52,amber,a)
   }
  }
  if(e.formation==='cross'&&e.paired){
   const c=e.wind?0xff9063:amber
   for(const side of [-1,1])sign(arc(.87,.75),e,e.r+.23,c,side*PI*.5+e.a,e.wind?.99:.74)
  }
  if(e.decoy?.end>s.t){
   const p=e.decoy
   for(const a of [0,PI*.5,PI,PI*1.5])sign(pointer,at(p,a,.62),.56,amber,a+PI)
  }
  if(e.augment==='drift'&&e.landing){
   const radius=s.blocked(e.landing,1)?min(e.r*.68,.56):.65
   for(let j=0;j<3;j++){
    const a=j*PI*2/3
    sign(pointer,at(e.landing,a,radius),radius*1.14,mutations.drift.color,a+PI)
   }
  }
  if(e.augment==='relay'&&e.arcEnd){
   const p=e.arcEnd
   stage.beam(e.x,e.z,p.x,p.z,mutations.relay.color,.056,.78,.62,.85)
   sign(ring,p,.62,mutations.relay.color)
  }
 }
}
