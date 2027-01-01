// Count direct walking lanes available on first visual contact with a
// double fault. No dash/door/enemy knockback, tracks the real hurtboxes.
// Report a conservative warning rather than calling a hit unavoidable.
import {inside} from '../src/sim.js'
export function scanPattern(s,slot){
 const marks=s.warns.filter(o=>o.owner.fault&&o.time===o.delay)
 if(!marks.length)return
 const near=s.warns.filter(o=>!o.owner.fault&&Math.abs(o.time-1.08)<.31&&!o.owner.stun&&!o.owner.death)
 const hazard=near.some(o=>!o.owner.type)
 const h=s.world?.complex,p=s.p,limit=(p.slow>0?.55:1)*s.speed*.81
 let open=0,both=0
 const point={x:p.x,z:p.z,r:p.r+.13}
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,dx=Math.sin(a),dz=Math.cos(a)
  let ok=false
  for(let d=0;d<=limit;d+=.16){
   point.x=p.x+d*dx;point.z=p.z+d*dz
   if(s.blocked(point,p.r-1e-6)||h&&h.at(point)!==h.current)break
   if(marks.some(o=>inside(o,point)))continue
   ok=true
   if(!near.some(o=>inside(o,point))){both++;break}
  }
  if(ok)open++
 }
 const rec=slot.floor??={n:0,shut:0,none:0,other:0,hazard:0,dashBusy:0,throat:0,quiet:0}
 rec.n++
 if(!open){
  rec.shut++
  if(process.env.DETAIL&&!s.traceNo){
   s.traceNo=1
   console.error(JSON.stringify({k:s.kind,m:s.sector,s:s.speed,slow:p.slow,x:p.x,z:p.z,r:p.r,b:s.blocked(p,p.r-1e-6),h:h?.current?.id,a:marks[0].r,d:marks[1]?.r}))
  }
 }
 if(!both)rec.none++
 if(both<4)rec.throat++
 if(!both&&p.dashCd>1)rec.dashBusy++
 if(hazard)rec.hazard++
 if(near.length)rec.other++
 if(!s.enemies.some(e=>e.hp>0)&&!s.spawns.length)rec.quiet++
}
