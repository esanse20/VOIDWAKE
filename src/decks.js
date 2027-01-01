import * as T from '../vendor/three.module.min.js'
import {echoRoom} from './echoRoom.js'
import {passage,incline,bridge} from './passages.js'
import {random} from './map.js'
import {light,kit,cutaway} from './deckKit.js'
import {stamps} from './deckMarks.js'
import {populate} from './deckVista.js'
import {stationPattern} from './stationFinish.js'
import {deckEdge,wallPlan} from './stationEdges.js'
import {localGoals} from './stationGoals.js'
import {shade} from './stationHull.js'
import {contacts,windows} from './stationContact.js'
const {abs,PI}=Math
const TAU=2*PI,sides=[-1,1]
const axes=[[0,1],[1,0],[0,-1],[-1,0]]
const base=0x0b121d,iron=0x314453,copper=0xc96c39
const honey=light(0xff9a42),ice=light(0xfff9d1),black=0x060b11
export function buildDecks(c){
 const {s,i,stat,accent,floor,piece}=c,W=s.world
 const rand=random([s.run.seed,s.run.node.id,s.sector,'trusses'])
 const pilot=c.pilot=new T.Vector3()
 c.animated.push((t,p)=>pilot.set(p.x,W.floor(p.x,p.z)+.89,p.z))
 const B=kit(stat,true),stamp=stamps(c,pilot),lum=light(accent),skin=shade[i].body,edge=shade[i].pale
 const ao=contacts(stat,pilot)
 const {box,rod,loop}=B
 const rim=[],voids=new Map(),plates=W.tiles
 const half=W.size/2
 const slope=(t,x,z)=>t.y+t.gx*x+t.gz*z
 // Only rails against a drop. Surfaces on either side of a ramp use exactly
 // the same linear function as the movement and shot simulation.
 for(const tile of plates){
  const {x,y,z,gx,gz,style}=tile
  B.zone(x,z)
  const p=new T.PlaneGeometry(W.size,W.size)
  p.rotateX(-PI/2)
  const {position,uv}=p.attributes
  for(let k=0;k<4;k++){
   const X=position.getX(k),Z=position.getZ(k)
   position.setY(k,gx*X+gz*Z);uv.setXY(k,(x+X)/8,-(z+Z)/8)
  }
  p.computeVertexNormals()
  piece(floor,p,x,y,z)
  box(base,x,y-.47,z,W.size,.91,W.size,0,gx,gz)
  let ends=[]
  for(let j=0;j<4;j++){
   const [dx,dz]=axes[j],next=W.tileAt(x+W.size*dx,z+W.size*dz)
   const open=W.adjacent(tile,next)
   const a=j*PI/2,px=x+dx*half,pz=z+dz*half,py=slope(tile,dx*half,dz*half)
   if(open){
    if(j<2){
     const boundary=next.zone!==tile.zone||next.style!==tile.style
     box(boundary?base:iron,px,py+.005,pz,5.98,0,boundary?.109:.029,a,gx,gz)
     if(boundary){
      for(const q of sides){
       const X=px+q*dz*1.94,Z=pz-q*dx*1.94,Y=py+(X-px)*gx+(Z-pz)*gz
       box(tile.annex||next.annex?honey:style==='secret'||next.style==='secret'?light(0xba80ff):lum,X,Y+.016,Z,.78,0,.042,a,gx,gz)
      }
     }
    }
    ends.push({dx,dz,a,next})
    continue
   }
   if((style==='exit'||abs(x-s.door.x)<.001&&abs(z-s.door.z)<3.05)&&j===2)continue
   const gap={x:px,y:py,z:pz,dx,dz,a,t:tile,next}
   rim.push(gap)
   if(!next){
    const X=x+W.size*dx,Z=z+W.size*dz,k=X+','+Z
    const slot=voids.get(k)||{x:X,z:Z,y,near:[]}
    slot.near.push(gap);slot.y=Math.min(slot.y,y)
    voids.set(k,slot)
   }
  }
  passage(B,tile,ends,skin,lum,edge,i)
  // Distinct surface treatments. Keep the centre available for enemies and HUD.
  if(gx||gz){
   incline(B,tile,stamp,lum,i)
  }else if(style==='secret'){
   stamp(5,x,y,z,4.55)
   for(let k=0;k<3;k++)loop(tile.annex?honey:light(0xad6bbf),x,y+.016,z,2.31,.038,k*TAU/3+.21,1.3)
  }else if(style==='exit'){
   stamp(8,x,y,z+.38,3.45,3.85)
   for(let q of sides){
    box(edge,x+q*1.64,y+.014,z+.34,.09,0,5.2)
    box(lum,x+q*1.78,y+.016,z+.12,.03,0,5.53)
   }
  }else if(tile.j===3){
   if(tile===W.entry){
    stamp(15,x,y,z,5.41)
    stamp(14,x,y,z+1.23,2.38,1.67)
   }else{
    stamp(4,x,y,z,4.24)
   }
  }else if(style==='hall'){
   if(!tile.i&&!tile.j)stamp(0,0,y,0,7.88)
   else if(rand()<.47)stamp(i===2||i===4?6:3,x,y,z,2+1.79*rand(),3.76,rand()*TAU)
   if(!tile.i&&tile.j===1){
    for(let d of sides){
     box(iron,2.29*d,y+.011,z,.13,0,5.99)
     box(copper,2.49*d,y+.017,z,.056,0,5.97)
     for(let k=0;k<7;k++)box(edge,2.07*d,y+.015,z-1.6+k*.32,.23,0,.086,.36*d)
    }
   }
  }else{
   const sloped=ends.find(e=>e.next.style==='ramp')
   if(sloped){
    const r=sloped
    stamp(11+y/3,x+r.dx*1.76,y,z+r.dz*1.76,2.14)
   }
   if(ends.length>=3){
    const size=style==='room'?2.37:1.55
    loop(iron,x,y+.013,z,size,.14)
    for(let k=0;k<3;k++)loop(edge,x,y+.016,z,size-.19,.041,k*TAU/3+.16,1.71)
    if(!sloped)stamp(i===2||i===4?6:15,x,y,z,4.31)
   }else if(ends.length===2&&ends[0].a+PI===ends[1].a){
    const {a,dx,dz}=ends[0]
    bridge(B,tile,a,edge)
    if(style==='bridge')stamp(7,x,y,z,3.7,.64,a)
    if(!sloped&&rand()<.4)stamp(3,x+.44,y,z-.87,2.74)
   }else if(style==='room'&&!sloped){
    stamp(i===2||i===4?6:4,x,y,z,4.42)
   }
  }
 }
 const seed=Math.floor(rand()*127),panes=windows(stat,pilot)
 const protocol={i,stamp,lum,ao,seed,panes,bays:wallPlan(rim,i,seed)}
 for(const gap of rim){
  B.zone(gap.t.x,gap.t.z)
  deckEdge(B,gap,protocol)
 }
 for(const q of [...W.sites,...(s.secret?[s.secret]:[])]){
  const r=q.kind==='lift'?1.73:q.kind==='cache'?1.52:1.26
  ao.pad(q.x,W.floor(q.x,q.z),q.z,r,r*.981,.9)
 }
 for(const o of localGoals(s))ao.pad(o.x,W.floor(o.x,o.z),o.z,1.173,1.025,.836)
 if(W.port)ao.pad(s.terminal.x,W.exit.y,s.terminal.z,1.6,1.33,.87)
 ao.finish();panes.finish()
 populate({...c,W,plates,voids,rim,rand,stamp,B,lum,edge,skin})
 stationPattern(B.finish(null,c.animated),i)
 echoRoom(c,pilot)
 cutaway(floor,pilot)
 stat.traverse(o=>{if(o.isMesh&&o.material.vertexColors)cutaway(o.material,pilot)})
}
