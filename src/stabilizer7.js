import {clear} from './firearms.js'
// Open trial arenas have boundary checks but no internal sight blockers.
// Use the same visibility rule as projectiles in both sorts of room.
// The forward prediction is fair in open space but can leave no walking
// lane between a bulkhead and the second ring. Keep the two pulses and
// their damage. Test lanes once, when committing to a floor telegraph.
function enoughSpace(s,inner,ring,inside){
 const p=s.p,h=s.world?.complex,q={r:p.r+.14}
 const reach=s.speed*.81*(p.slow>0?.55:1)
 const others=s.warns.filter(o=>!o.owner.death&&!o.owner.stun&&Math.abs(o.time-1.08)<.31)
 let lanes=0
 for(let j=0;j<24;j++){
  const angle=j*Math.PI/12,x=Math.sin(angle),z=Math.cos(angle)
  for(const d of [0,1.66,2.4,2.83,3.04,3.54,4.14]){
   if(d>reach)break
   q.x=p.x+d*x;q.z=p.z+d*z
   if(inside(inner,q)||ring&&inside(ring,q)||s.blocked(q,p.r)||h&&h.at(q)!==h.current||!clear(s,p,q,p.r-.001))continue
   if(others.some(o=>inside(o,q)))continue
   if(++lanes>=3)return true
   break
  }
 }
 return false
}
export function stabilizer(s,inside){
 const {p,t}=s,h=s.world?.complex,fresh=s.run.edition>=7
 if(fresh){
  // The actual environmental hazard and timed objectives keep running.
  const transit=h&&!s.mission&&!s.spawns.length&&!s.enemies.some(e=>e.hp>0)
  const crossing=h&&t-s.arrival<.5
  const thermal=s.kind!=='boss'&&(s.run.depth>0||s.sector>0||s.task==='lasers')&&
    (Math.abs(s.hazard-t)<.46||s.warns.some(o=>!o.owner.type&&!o.owner.fault&&o.time>.66))
  if(transit||crossing||thermal){
   s.pressure=t+(thermal?.78:.4)
   return
  }
 }
 s.pressure=t+(s.kind==='boss'?3.2:4.7)
 const origin={x:p.x,z:p.z,name:'Сбой стабилизатора',fault:true}
 const inner={kind:'circle',x:p.x+p.vx*.48,z:p.z+p.vz*.48,r:2.28,dmg:12,delay:1.04,color:0xff3460}
 const ring=s.level>=9?{kind:'ring',x:p.x,z:p.z,r:4.25,width:1.8,dmg:10,delay:1.12,color:0xff3460}:null
 if(fresh&&(!clear(s,p,inner,.05)||!enoughSpace(s,inner,ring,inside))){
  inner.x=p.x;inner.z=p.z
  if(!enoughSpace(s,inner,ring,inside)){
   inner.r=1.86
   if(ring)ring.r=4.62
   if(!enoughSpace(s,inner,ring,inside)){
    // Roots, extreme corners or a live transition. Try again on the
    // next beat. No attack is cancelled after it has appeared.
    s.pressure=t+.51
    return
   }
  }
 }
 s.sound('warn')
 s.warn(origin,inner)
 if(ring)s.warn(origin,ring)
}
