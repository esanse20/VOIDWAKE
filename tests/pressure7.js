// Sample the real-time pressure gauge without changing inputs or state.
// The 6.4 m criterion includes clearance for the pilot, static props and
// closed bulkheads. It measures the local lane, not the room's bounding box.
export function gauge(s,trip){
 const {p,pack6:m}=s
 if(m?.id!=='diver'||s.complete)return trip.air
 const a=trip.air??={samples:0,gains:0,tight:0,cap:0,peak:0,casts:0,seen:0,style:0,spots:[]}
 const past=trip.gaugeLevel??0
 a.samples++
 a.peak=Math.max(m.level,a.peak)
 a.casts=m.casts
 a.style=s.rig?.events[m.style]||0
 if(document.getElementById('amount')?.textContent?.includes(m.name+' '+m.level+'/'+m.cap))a.seen++
 if(m.level>past){
  a.gains++
  if(m.level===m.cap)a.cap++
  const h=s.world?.complex
  if(h&&s.lineOfSight){
   let span=Infinity
   for(let j=0;j<4;j++){
    const dx=Math.cos(Math.PI*.25*j),dz=Math.sin(Math.PI*.25*j)
    let width=0
    for(const sign of [-1,1]){
     let d=.2
     for(;d<=6.6;d+=.2){
      const q={x:p.x+d*sign*dx,z:p.z+d*sign*dz}
      if(!s.lineOfSight(p,q,p.r-1e-5))break
     }
     width+=d
    }
    span=Math.min(span,width)
   }
   if(span<=6.40001){
    a.tight++
    if(a.spots.length<4)a.spots.push({time:+s.t.toFixed(2),level:m.level,place:h.current.id,width:+span.toFixed(1),dash:!!p.dash})
   }
  }
 }
 trip.gaugeLevel=m.level
 return a
}
