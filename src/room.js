import {guardSize,guardPosts} from './arena8.js'
import {hallPosts} from './vigil.js'
import {configureDeck} from './plans7.js'
import {furnish} from './density.js'
import {partition} from './compartments.js'
import {generateWorld} from './world.js'
import {walking} from './walking.js'
import {random,pick} from './map.js'
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function room(r){
 const {node:n,sector}=r,rand=random([r.seed,n.id,sector,'halls'])
 const peaceful=!n.task,boss=n.kind==='boss'
 const layout=n.kind==='vault'?7:boss?5:peaceful?6:n.depth===0&&!sector?0:n.task==='lasers'?2:Math.floor(rand()*5)
 const arena8=boss&&r.edition>=8&&!n.trial&&!r.trySuit&&!r.practice
 const [w,h]=arena8?guardSize[sector]:[[10,7.8],[11,8.6],[6.8,11],[12,7],[10,9],[11.5,9],[7,6],[5.8,6.6]][layout]
 const sign=rand()>.5?1:-1
 const obstacles=[
 [[-5,-2,1.05],[5,-2,1.05],[-6,3,.8],[5.2,4.1,.8]],
 [[0,0,1.6],[-5.35,3.8,.89],[5.35,-3.8,.89],[-5.35,-3.8,.8],[5.35,3.8,.8]],
 [[-3.5,6,.86],[3.5,-6,.86],[-3.5,-2,1.04],[3.5,2,1.04]],
 [[-7,1.6,1.32],[-3,-3,.88],[3,3,.88],[7,-1.6,1.32]],
 [[-3.8,-4.4,1],[-3.8,0,1],[-3.8,4.4,1],[3.8,-4.4,1],[3.8,0,1],[3.8,4.4,1]],
 [],[[-4,-2,1],[4,-2,1]],[[-3.4,1,.97],[3.4,1,.97]]
 ][layout].map(([x,z,r])=>({x:x*sign,z,r}))
 if(!boss&&layout!==7){
   const area=generateWorld(r,obstacles,layout)
   const {world}=area
   if(!r.legacyRoute&&!r.classicDecks&&!r.openSeams)partition(world,r)
   furnish(r,area)
   configureDeck(r,area,obstacles)
   for(const a of world.sites){
    if(a.kind==='lift')continue
    const radius={cache:.67,med:.63,supply:.63,relay:.54,beacon:.4,record:.4}[a.kind]
    obstacles.push({x:a.x,z:a.z,r:radius,fixture:true})
   }
   return {w:9,h:9,arena8:!!world.expansion,layout,obstacles,peaceful,...area,...walking(world,obstacles)}
 }
 const guardHall=boss&&r.edition>=7&&!n.trial&&!r.trySuit&&!r.practice
 if(guardHall)for(const [x,z,radius]of (arena8?guardPosts:hallPosts)[sector])obstacles.push({x:x*sign,z,r:radius,base7:true})
 function lineOfSight(a,b,pad=.03){
  const x=b.x-a.x,z=b.z-a.z,l=x*x+z*z||1
  for(const o of obstacles){
   const f=clamp(((o.x-a.x)*x+(o.z-a.z)*z)/l,0,1)
   if(Math.hypot(a.x+x*f-o.x,a.z+z*f-o.z)<o.r+pad-1e-7)return false
  }
  return true
 }
 const rescue=n.task==='defend'||n.task==='escort'
 const door={x:0,z:-h+.65},start={x:rescue?-1.38:0,z:Math.min(h-2,layout===1?4:2.9)},terminal={x:0,z:-1.6}
 const secret=layout!==7&&!boss&&n.depth>0&&rand()<.28?{x:-sign*(w-1.1),z:0}:null
 const blocked=(p,r=.55)=>Math.abs(p.x)>w-r||Math.abs(p.z)>h-r||obstacles.some(o=>dist(o,p)<o.r+r-1e-7)
 function move(p,dx,dz){
   const b=p.r||.45
   p.x=clamp(p.x+dx,-w+b,w-b);p.z=clamp(p.z+dz,-h+b,h-b)
   for(const o of obstacles){
     const q=dist(o,p),l=b+o.r
     if(q<l){p.x=o.x+(q?(p.x-o.x)*l/q:l);p.z=o.z+(q?(p.z-o.z)*l/q:0)}
   }
   p.x=clamp(p.x,-w+b,w-b);p.z=clamp(p.z,-h+b,h-b)
 }
 // Short tangential detours round the convex machinery. Keep side until line of sight reopens.
 function toward(p,t){
  let x=t.x-p.x,z=t.z-p.z,l=Math.hypot(x,z)||.01;x/=l;z/=l
  let nearest=Infinity,best
  for(const o of obstacles){
   const dx=o.x-p.x,dz=o.z-p.z,f=dx*x+dz*z,c=dx*z-dz*x,R=o.r+p.r+.16
   if(f>0&&f<l&&Math.abs(c)<R&&f<nearest){nearest=f;best={o,f,c,R}}
  }
  if(best){
   const {o,c,f,R}=best
   if(p.nav!==o){p.nav=o;p.sideNav=c>=0?-1:1}
   const a=Math.atan2(o.x-p.x,o.z-p.z)+p.sideNav*Math.asin(Math.min(.998,R/dist(p,o)))
   x=Math.sin(a);z=Math.cos(a)
  }else p.nav=null
  return {x,z}
 }
 return {w,h,arena8,layout,obstacles,door,terminal,start,peaceful,secret,blocked,move,toward,guardHall,lineOfSight:guardHall?lineOfSight:undefined}
}
