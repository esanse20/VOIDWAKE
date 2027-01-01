// The tile graph remains continuous. A compartment is a connected component
// between pressure seals. No load or teleport is needed to cross a threshold.
import {stow,deploy} from './airlockState.js'
import {random} from './map.js'
export const families=['Жилой блок','Машинное отделение','Медотсек','Лаборатория','Криохранилище','Грузовой док','Серверная','Реактор','Сервисный тоннель','Охлаждение','Диспетчерская','Заражённый блок','Укрытие','Мастерская','Камера стража']
export const doorNames=['Гермодверь','Секционный шлюз','Грузовые ворота','Переборка','Изолятор','Врата стража']
const themes=[[0,3,2,12,10],[4,9,6,8,2],[11,3,0,9,12],[5,1,13,6,10],[7,10,6,11,1]]
const vector=[[1,0],[0,1],[-1,0],[0,-1]]
function group(t,w){
 if(t.locker)return t.style==='secret'?'locker':'depot'
 if(t.annex)return 'archive'
 if(t===w.exit)return 'out'
 if(t.hidden)return 'pocket'
 if(t.style==='hall'||t.coreRamp)return 'core'
 if(t.j>=2&&Math.abs(t.i)<=1)return 'in'
 if(t.j<=-2)return 'spine'
 if(t.i*w.mirror>1)return 'starboard'
 return 'port'
}
function family(k,sector,seed,w){
 const rng=random([seed,k,sector,w.id,w.wing,'interior'])
 if(k==='out')return ({repair:2,shop:5,signal:10,anomaly:7,cache:5,ruin:6})[w.kind]??10
 if(k==='in')return [12,4,0,5,6][sector]
 if(k==='core')return themes[sector][Math.floor(rng()*themes[sector].length)]
 if(k==='depot'||k==='archive'||k==='locker')return 13
 if(k==='spine')return sector===1?9:8
 if(k==='pocket')return 12
 return (Math.floor(rng()*14)+sector)%14
}
const stamp=(a,b)=>a.key<b.key?a.key+'/'+b.key:b.key+'/'+a.key
export function partition(w,r){
 w.kind=r.node.kind
 const previous=w.complex
 const rooms=[],doors=[],seams=new Map(),edges=new Map()
 const near=(t,di,dj)=>w.tileAt(t.x+6*di,t.z+6*dj)
 let restored=new Map(previous?.rooms.map(q=>[q.id,q]))
 for(const t of w.tiles)delete t.cell
 for(const t of w.tiles){
  if(t.cell)continue
  const k=group(t,w),id=k+'@'+t.key,style=family(k,r.sector,r.seed,w)
  const cell=restored.get(id)||{id,k,style,title:families[style],entered:0,parked:{},visited:false,activeTime:0}
  Object.assign(cell,{tiles:[t],ports:[],sides:[],minX:t.x-3,maxX:t.x+3,minZ:t.z-3,maxZ:t.z+3})
  rooms.push(cell)
  Object.defineProperty(t,'cell',{value:cell,configurable:true})
  for(const a of cell.tiles){
   cell.minX=Math.min(cell.minX,a.x-3);cell.maxX=Math.max(cell.maxX,a.x+3)
   cell.minZ=Math.min(cell.minZ,a.z-3);cell.maxZ=Math.max(cell.maxZ,a.z+3)
   for(const [di,dj]of vector){
    const b=near(a,di,dj)
    if(!b||b.cell||!w.adjacent(a,b)||group(b,w)!==k)continue
    Object.defineProperty(b,'cell',{value:cell,configurable:true});cell.tiles.push(b)
   }
  }
 }
 for(const a of w.tiles)for(const [di,dj]of vector){
  const b=near(a,di,dj),x=a.x+3*di,z=a.z+3*dj,level=a.y+3*(di*a.gx+dj*a.gz)
  const side={x,z,di,dj,level,tile:a}
  if(!w.adjacent(a,b)){a.cell.sides.push(side);continue}
  if(a.cell===b.cell)continue
  const id=stamp(a,b)
  let d=seams.get(id)
  if(!d){
   const types=[a.cell.k,b.cell.k]
   const kind=types.includes('out')&&r.node.depth===6?5:types.includes('depot')?4:types.includes('archive')?3:types.includes('out')?2:types.includes('in')?0:(r.sector+Math.abs(a.i+a.j)+w.id)%5
   d=previous?.seams.get(id)||{id,x,z,di,dj,level,kind,q:0,hold:0,state:'closed',passages:0}
   Object.defineProperties(d,{a:{value:a.cell,configurable:true},b:{value:b.cell,configurable:true}})
   seams.set(id,d);doors.push(d)
   for(const t of [a,b]){let list=edges.get(t);if(!list)edges.set(t,list=[]);list.push(d)}
  }
  side.door=d;a.cell.ports.push(d);a.cell.sides.push(side)
 }
 const at=p=>w.tileAt(p.x,p.z)?.cell
 const hull={rooms,doors,seams,edges,at,current:previous?.current,changes:previous?.changes||0}
 Object.defineProperty(w,'complex',{value:hull,configurable:true})
 return hull
}
export const roomOf=(s,o)=>s.world?.complex?.at(o)
export const present=(s,o)=>!s.world?.complex||roomOf(s,o)===s.world.complex.current
export const other=(d,c)=>d.a===c?d.b:d.a
const arrays=['enemies','spawns','bullets','warns','zones','drops','effects','queue','popups']
function enter(s,h,next){
 const old=h.current
 if(old){
  old.parked.since=s.t
  const pause=s.t-(next.parked.since??s.t)
  stow(s,old.parked,next.parked,pause)
  // Dormant actors retain cooldowns, HP and formation. Shots in flight
  // never travel between two separate pressurised volumes.
  for(const key of arrays){
   if(!s[key])continue
   old.parked[key]=s[key]
   s[key]=next.parked[key]||[]
   delete next.parked[key]
  }
  deploy(s,old.parked,next.parked)
  if(s.t>0&&!next.visited&&old.ports.some(d=>other(d,old)===next&&d.passages))s.p.iframes=Math.max(s.p.iframes||0,.25)
  s.nearestLock=null;s.kick7=null;s.shake=0
  h.changes++
 }
 h.current=next;next.visited=true;next.entered++
 s.place=next.title;s.arrival=s.t
}
export function localize(s){
 const h=s.world?.complex
 if(!h)return
 const cell=h.at(s.p)
 if(cell&&h.current!==cell)enter(s,h,cell)
 // Route reinforcement beacons into the destination's queue.
 for(let i=s.spawns.length-1;i>=0;i--){
  const m=s.spawns[i],c=h.at(m)
  if(!c||c===cell)continue
  ;(c.parked.spawns??=[]).unshift(m);s.spawns.splice(i,1)
 }
}
export function remaining(s){
 const h=s.world?.complex
 if(!h||s.complete)return
 for(const c of h.rooms){
  if(c===h.current)continue
  if(c.parked.enemies?.some(e=>e.hp>0)||c.parked.spawns?.length)return c
 }
}
export function destination(s){
 if(s.target&&!present(s,s.target))return s.target
 const c=remaining(s)
 return c?.parked.spawns?.[0]||c?.parked.enemies?.find(e=>e.hp>0)||c?.tiles.find(t=>t.style==='room'||t.style==='hall')||c?.tiles[0]
}
export function cleared(s){
 const h=s.world?.complex
 if(h)for(const c of h.rooms)c.parked={}
}
// The survey must not use a stale jam flag from a sleeping room.
export function doorBlock(s,d){
 const a=d.a.k,b=d.b.k
 if((a==='locker'||b==='locker')&&!s.world.depot?.open)return 'Нажмите пластины'
 if((a==='out'||b==='out')&&!s.complete&&!s.peaceful&&['clear','hunt','precision'].includes(s.task))return 'Отразите волны'
 return ''
}
export function tickDoors(s,dt){
 const h=s.world?.complex
 if(!h)return
 localize(s)
 const cell=h.current
 if(!cell)return
 cell.activeTime+=dt
 const p=s.p
 s.nearestLock=null
 let best=3.45
 for(const d of cell.ports){
  const x=p.x-d.x,z=p.z-d.z,forward=Math.abs(x*d.di+z*d.dj),side=Math.abs(x*d.dj-z*d.di)
  const proximity=Math.hypot(forward,Math.max(0,side-1.6))
  const toward=other(d,cell)
  if(toward.k==='locker'||cell.k==='locker')d.requires=doorBlock(s,d)||null
  if(toward.k==='out'||cell.k==='out')d.jammed=doorBlock(s,d)||null
  const blocked=d.jammed||d.requires
  const was=d.q
  const fresh=s.run.edition>=7
  const closingSpeed=Math.max(0,-Math.sign(x*d.di+z*d.dj)*((p.vx||0)*d.di+(p.vz||0)*d.dj))
  // Advance the sensor for a fast approach. A dash never opens a locked portal.
  const reach=fresh?3.12+Math.min(.92,closingSpeed*.127)+(p.dash?.67:0):3.12
  if(forward<reach&&side<3.05&&!blocked)d.hold=fresh?.54:.46
  const safe=forward<1.12&&side<3.03
  if(d.hold>0||safe&&was>.98){
    d.hold=Math.max(0,d.hold-dt);const heavy=d.kind===5||d.kind===2||d.kind===4
    const speed=s.dark9&&s.complete?(d.passages?12:heavy?6:7.5):fresh?(d.passages?10.4:heavy?4.21:5.25):(d.passages?8:3.85)
    d.q=Math.min(1,d.q+dt*speed*(p.dash&&fresh?1.32:1))
  }else d.q=Math.max(0,d.q-dt*3)
  if(was===0&&d.q>0)s.sound('hatch',d,d.kind)
  if(was<.98&&d.q>=.98&&!d.passages&&(d.kind===5||d.kind===2||d.kind===4))s.sound('dogs',d,d.kind)
  if(was>0&&d.q===0)s.sound('seal',d,d.kind)
  d.state=d.q>=1?'open':d.q>0?(d.q<was?'closing':'opening'):d.jammed?'blocked':d.requires?'requires':'closed'
  if(proximity<best){best=proximity;s.nearestLock=d}
 }
}
// A single high-level graph for doors, map pins and discovered lift pairs.
// Keep the full chain private: a visible route ends at the active seal.
export function itinerary(s,target,{lifts=true,avoid=null}={}){
 const w=s.world,h=w?.complex
 if(!h)return []
 const end=target&&h.at(target),c=h.current
 if(!end||!c)return null
 if(end===c)return []
 const prev=new Map([[c,[]]]),list=[c]
 for(const a of list){
  const next=[]
  for(const d of a.ports){
   if(doorBlock(s,d)||avoid?.has(d))continue
   const room=other(d,a)
   if(!room.visited&&room.tiles.every(t=>t.hidden&&!t.visited))continue
   next.push({gate:d,room})
  }
  if(lifts&&a.visited)for(const lift of w.sites){
   if(lift.kind!=='lift'||!lift.to||h.at(lift)!==a||avoid?.has(lift))continue
   const room=h.at(lift.to)
   if(room?.visited)next.push({lift,room})
  }
  for(const step of next){
   if(prev.has(step.room))continue
   const chain=prev.get(a).concat(step)
   if(step.room===end)return chain
   prev.set(step.room,chain);list.push(step.room)
  }
 }
 return null
}
export function nextDoor(s,target){
 return itinerary(s,target,{lifts:false})?.[0]?.gate
}
export function doorInfo(s){
 const d=s.nearestLock
 if(!d)return ''
 const cell=other(d,s.world.complex.current)
 const reason=d.jammed||d.requires
 // The moving panels and the lamp show the live motor state. In the HUD
 // keep one readable destination while approaching. Never call the player
 // back to a portal they have just left or reveal an unexplored room.
 const p=s.p
 if(!reason&&((p.x-d.x)*d.di+(p.z-d.z)*d.dj)*((p.vx||0)*d.di+(p.vz||0)*d.dj)>.14)return ''
 const action=reason||'Авто'
 return doorNames[d.kind]+' · '+(cell.visited?cell.title:'секция '+String(s.world.complex.rooms.indexOf(cell)+1).padStart(2,'0'))+' / '+action
}
