// Variant of the reference pilot for controlled counterplay tests. All
// steering is ordinary input. It never writes to the encounter or actors.
const {hypot,sin,cos,min}=Math
const retreat=new WeakMap()
const walk=(i,p,x,z)=>{
 const dx=x-p.x,dz=z-p.z
 if(hypot(dx,dz)>.13){i.x=dx;i.z=dz}
 else i.x=i.z=0
}
export function respond(s,i){
 if(s.complete||s.p.death||i.dash||s.p.dash)return i
 const e=s.enemies.find(v=>v.boss&&v.trial&&!v.death)
 if(!e)return i
 const {p,weapon:w}=s
 const d=hypot(p.x-e.x,p.z-e.z)
 if(e.opening){
  const g=e.opening,r=w.arc?2.55:3.26
  walk(i,p,g.x+sin(g.a)*r,g.z+cos(g.a)*r)
 }else if(e.seam){
  const g=e.seam,dx=g.goal.x-g.x,dz=g.goal.z-g.z
  const reach=w.arc?min(1,2.52/hypot(dx,dz)):1
  walk(i,p,g.x+dx*reach,g.z+dz*reach)
  if(g.ready){
   i.aim=e;i.fire=!w.arc||d<w.range+e.r*.4
  }
 }else if(e.trial==='echo'){
  const dx=(p.x-e.x)/(d||1),dz=(p.z-e.z)/(d||1)
  if(e.imprint){
   // The final mark is already fixed. Leave it sideways.
   const k=p.x*dz-p.z*dx>0?-1:1
   i.x=k*dz;i.z=-k*dx
  }else if(!e.wind){
   if(d<2.02&&!(retreat.get(e)>s.t))retreat.set(e,s.t+.85)
   const k=retreat.get(e)>s.t?1:-1
   i.x=k*dx;i.z=k*dz
  }
 }
 return i
}
