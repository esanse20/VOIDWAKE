import {forms} from '../data/beasts.js'
import {watches,pressure,jobs} from '../data/watch.js'
import {random} from './map.js'
import {other} from './compartments.js'
const {abs,min,max,hypot,floor}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const alive=e=>!e.death&&e.hp>0
const posts=['core','port','starboard','spine']
const pair=['port','starboard']
const usable=c=>c&&posts.includes(c.k)
const protect=(s,q,r)=>!s.blocked(q,r)&&(!s.target||dist(q,s.target)>r+1)&&
 s.spawns.every(v=>v===q||dist(q,v)>max(1.95,r+v.r+.13))&&
 s.enemies.every(v=>!alive(v)||dist(q,v)>r+v.r+.18)
const lateral=(p,q,side)=>((q.x-p.x)*side.x+(q.z-p.z)*side.z)
const collection=c=>{
 if(c.posts7)return c.posts7
 const list=[]
 for(const t of c.tiles){
  for(const [x,z]of [[0,0],[1.44,1.44],[-1.44,1.44],[1.44,-1.44],[-1.44,-1.44],[0,1.85],[0,-1.85],[1.85,0],[-1.85,0]]){
   const q={x:x+t.x,z:z+t.z}
   if(c.ports.every(d=>dist(q,d)>2.17))list.push(q)
  }
 }
 return c.posts7=list
}
export function director(s){
 const r=s.run,h=s.world?.complex
 if(!h||!(r.edition>=7)||r.practice||r.roam||r.trySuit||s.peaceful)return
 const seed=[r.seed,r.sector,r.node.id,'blocking']
 const rng=random(seed),index=!r.sector&&!r.depth?0:floor(rng()*3)
 const rooms={}
 for(const c of h.rooms)if(usable(c)&&(!rooms[c.k]||c.tiles.length>rooms[c.k].tiles.length))rooms[c.k]=c
 s.director={index,intensity:pressure(r),rooms,seed,side:rng()<.5?0:1,history:[],types:new Set(),hints:0}
}
// No consumption of combat, reward or level-generation random streams.
export function positionWave(s){
 const a=s.director
 if(!a)return
 const {wave,sector,run:r,world:{complex:h}}=s
 const rng=random([...a.seed,wave]),options=watches[sector]
 const path=['clear','precision','hunt'].includes(s.task)&&!s.target
 const travel=path&&wave>1
 const first=!sector&&!r.depth,late=wave===s.waves
 const opening=wave===1&&!r.depth
 const multiple=travel&&!first&&!late&&wave===2&&a.rooms.port&&a.rooms.starboard&&rng()<.54&&!r.risk
 let idx=multiple?3:opening?0:(a.index+wave-1+floor(rng()*2))%3
 if(idx===a.lastIndex)idx=(idx+1)%3
 a.lastIndex=idx
 const group=options[idx]
 let target='core'
 if(travel){
  if(late)target='spine'
  else if(wave===3&&a.history.at(-1)?.split)target='core'
  else target=pair[(a.side+wave)%2]
 }
 const primary=a.rooms[target]||a.rooms.core
 const secondary=multiple&&a.rooms[pair.find(k=>k!==target)]
 // Staging points use the doorway facing the approach rather than world origin.
 const center=c=>{
  if(h.current===c)return s.p
  const docks=c.ports.filter(d=>other(d,c).k!=='out')
  return docks.sort((x,y)=>dist(x,s.p)-dist(y,s.p))[0]||c.tiles[0]
 }
 const focus=center(primary)
 const record={name:group.name,call:group.call,split:!!secondary,room:primary.k,types:[],wave}
 a.history.push(record)
 a.record=record
 return {group,primary,focus,secondary,back:secondary&&center(secondary),travel,rng,record,first}
}
function selectSpot(s,c,from,role,side,r,rng,avoid=null,lead=null){
 const hub={x:(c.minX+c.maxX)/2,z:(c.minZ+c.maxZ)/2}
 const x=hub.x-from.x,z=hub.z-from.z,n=hypot(x,z)||1
 const tangent={x:z/n,z:-x/n}
 const rear=role==='gun'||role==='support'||role==='nest'
 const near=role==='chase'||role==='heavy'
 const desired=(rear?10.4:role==='hold'?7.84:near?5.3:6.7)*(s.protocol8&&c.k==='core'?(rear?1.15:1.05):1)
 let choice,score=-Infinity
 for(const q of collection(c)){
  if(dist(q,s.p)<4.03||avoid&&dist(q,avoid)<3.62||!protect(s,q,r))continue
  const d=dist(q,from)
  let m=-abs(d-desired)*.65+rng()*.91
  if(role==='flank'||role==='gun')m+=min(4.5,side*lateral(from,q,tangent))*.6
  if(s.protocol8&&s.spawns.some(o=>dist(o,q)<2.78))m-=1.7
  if(role==='heavy')m-=abs(lateral(from,q,tangent))*.57
  const cover=s.obstacles.find(o=>!o.fixture&&dist(q,o)-o.r<2.22)
  if(cover)m+=rear||role==='hold'?1.39:-.13
  const toward={x:from.x+(hub.x-from.x)*.1,z:from.z+(hub.z-from.z)*.1}
  if((role==='gun'||role==='hold')&&s.lineOfSight(q,toward,.08))m+=2.32
  if(lead&&role==='support'&&dist(lead,q)<4.52&&s.lineOfSight(lead,q,.09))m+=7
  if(s.items.some(o=>!o.used&&dist(q,o)<1.9))m-=3
  if(m>score){choice=q;score=m}
 }
 return choice
}
export function placeMember(s,wave,type,j,count,elite){
 const second=wave.secondary&&j>=Math.ceil(count/2)
 const current=second?wave.secondary:wave.primary,focus=second?wave.back:wave.focus
 const role=jobs[type],side=j%2===0?1:-1,r=forms[type].r*(elite?1.19:1.04)
 const q=selectSpot(s,current,focus,role,side,r,wave.rng,null,wave.lead)
 // Leave the stock legality search as the final fallback for cramped decks.
 const hit=s.spawn(type,q?.x??focus.x,q?.z??focus.z,elite,q||s.protocol8?current:null)
 if(!hit)return
 if(!wave.lead||second&&!wave.switched){wave.lead=hit;wave.switched=!!second}
 const pace=s.director.intensity
 const prepare=j<2?0:(j-1)*[0,.202,.152,.108][pace]*(s.dark9&&s.sector>0?.77:1)
 // Shorten only the reset in the same room. Preserve staggered arrivals,
 // the first warning and the trip to a different compartment.
 hit.time=(s.dark9&&s.wave>1&&!wave.travel?.88:1.05)+prepare+(s.wave>1&&!wave.travel?[0,.22,.11,0][pace]:0)
 hit.post={role,side,rank:j,pace,call:wave.group.call,name:wave.group.name,index:s.wave}
 if(wave.travel)hit.watch=true
 wave.record.types.push(type)
 s.director.types.add(type)
 return hit
}
export function arrival(s,q){
 if(!q.post&&!s.protocol8||dist(s.p,q)>=q.r+s.p.r+1.23)return true
 if(!q.post){
  // Mission reinforcements, hatchlings and boss marks use the same
  // last-second clearance check without assigning patrol orders.
  const h=s.world?.complex
  for(let i=0;i<32;i++){
   const a=i*2.39996,r=4.2+i*.16,to={x:s.p.x+r*Math.sin(a),z:s.p.z+r*Math.cos(a)}
   if(h&&h.at(to)!==h.current||!protect(s,to,q.r))continue
   Object.assign(q,to,{time:1.05});return false
  }
  q.time=.37;return false
 }
 const c=s.world.complex.current
 const rng=random([s.run.seed,'reveal',q.post.index,q.post.rank,q.type,q.moved||0])
 const to=selectSpot(s,c,s.p,q.post.role,q.post.side,q.r,rng,q)
 if(to){
  q.x=to.x;q.z=to.z
  q.time=1.05;q.moved=(q.moved||0)+1
  return false
 }
 // No unannounced materialisation underneath the pilot. Keep the beacon
 // alive until one end of the inlet is clear.
 q.time=.37
 return false
}
// Boarding is local. Closed rooms do not age sentries or share alarms.
// The unmarked legacy patrol keeps its original proximity trigger.
export function alertPost(s,e){
 if(dist(s.p,e)<10||e.hp<e.max)return true
 const wait=s.t-(e.settled??=s.t),a=e.post
 // Once the last local attacker is on its own, investigate promptly even
 // from behind a corner. Off-deck actors never tick and keep their watch.
 if(s.dark9&&wait>.63&&!s.spawns.length&&!s.enemies.some(n=>n!==e&&alive(n)))return true
 if(!a)return wait>15
 // A visible patrol notices movement first. Even behind the cover, its
 // vanguard will investigate the door while the rear holds its post.
 const act=a.role==='flank'||a.role==='chase'?2.15:a.role==='support'?3.26:2.72
 return wait>act+a.rank*.12||wait>.38+a.rank*.067&&s.lineOfSight(e,s.p,.09)
}
export function assumePost(s,e,q){
 if(!q.post)return
 const a=q.post
 e.post=a;e.side=a.side
 e.cd+=a.rank*(s.protocol8?.074:.105)
 // This message is tied to *local* materialisation; names from closed
 // compartments are never copied to the HUD or an unvisited map tile.
 const active=s.director
 if(!active||active.hints>=a.index)return
 active.hints=a.index
 if(s.t>=s.until||!s.until){
  const bloom=active.history[a.index-1]?.contaminated
  s.localOrder={title:bloom?'Споры · '+a.name:a.name,call:bloom?'В отряде носитель заражения':a.call,place:s.world.complex.current.id,until:s.t+2.55}
 }
}
