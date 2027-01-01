// Movement, personal resources and equipment cooldowns share the pilot's
// clock. A screen or mark *on the floor* shares its room's clock. Restore
// references, never clone a tower, an enemy, or the end of a tether.
const pools=['moor','fort','cot','rip','beacon','plot','start']
const local=[...pools,'prev','basic','site','paints','screens','volley7','tack']
const deadlines=['settled','crack','iceUntil','nextLava','nextWell','disrupted','frozen','brand','bell','notch',
 'chillTime','thaw','onFire','sight','lock','cracked','won7','reboot']
function shift(q,k,dt){
 if(q&&typeof q[k]==='number'&&q[k]>0)q[k]+=dt
}
function swap(dst,key,old,next,init=null){
 old[key]=dst[key]
 dst[key]=next[key]??init
 delete next[key]
}
export function stow(s,old,next,pause){
 for(const e of next.enemies||[]){
  for(const k of deadlines)shift(e,k,pause)
  shift(e.decoy,'end',pause)
  shift(e.struck,'at',pause)
 }
 for(const v of next.popups||[]){
  shift(v,'until',pause)
  v.start+=pause
 }
 for(const k of ['echo','lens'])swap(s,k,old,next)
 shift(s.lens,'next',pause)
 const a=s.rig,m=s.pack6
 if(a){
  const was=old.anchors={},now=next.anchors||{}
  for(const k of local)swap(a,k,was,now,k==='paints'||k==='screens'?[]:null)
  delete next.anchors
  for(const k of pools){
   shift(a[k],'after',pause)
   shift(a[k],'stay',pause)
   shift(a[k],'until',pause)
  }
  for(const q of a.screens)shift(q,'until',pause)
  for(const k of ['basic','tack'])shift(a,k,pause)
  shift(a.volley7,'until',pause)
 }
 if(m?.id==='beacon'){
  swap(m,'wires',old,next,[])
  for(const q of m.wires)shift(q,'until',pause)
  m.level=m.style==='solo'?(m.wires[0]?.hits||0):m.wires.length
 }
 if(m?.id==='cryo'){
  swap(m,'target',old,next)
  // Leaving the circle ends Shelter even if the player returns in time.
  m.refuge=null
 }
}
export function deploy(s,old,next){
 // Only automatic turrets fold up on an entirely empty deck. Never pull
 // the player's manually placed emplacements through a closed door.
 const safe=!old.enemies?.some(e=>e.hp>0&&!e.death)&&!old.spawns?.length
 old.drones=[]
 const carry=[]
 for(const d of s.drones){
  if(!d.orbit&&!(safe&&d.portable)){old.drones.push(d);continue}
  d.x=s.p.x;d.z=s.p.z;carry.push(d)
 }
 s.drones=carry.concat(next.drones||[])
 delete next.drones
}
export function dockAvailable(s,portable){
 const rooms=s.world?.complex?.rooms||[]
 if(s.drones.length+rooms.reduce((n,c)=>n+(c.parked.drones?.length||0),0)<6)return true
 if(portable)return false
 // A skill can replace a remote automatic turret. If all slots belong to
 // deployables, replace the oldest stationary emplacement, never a pet.
 const outside=rooms.map(c=>c.parked.drones).filter(Boolean)
 for(const lists of [outside,[s.drones]]){
  for(const any of [false,true])for(const arr of lists){
   const i=arr.findIndex(q=>!q.orbit&&(any||q.portable))
   if(i<0)continue
   const [q]=arr.splice(i,1)
   q.time=0
   return true
  }
 }
 return false
}
