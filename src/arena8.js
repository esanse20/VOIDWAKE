import {random} from './map.js'

// Floor sections are inserted between the neutral bay and its side locks.
// Each value is one row of new floor, in the unmirrored deck coordinates.
// Neither the longitudinal axes nor the nominal 6 m pressure doors stretch.
export function expansion(r,ring,east,id){
 if(!(r.edition>=8)||r.legacyRoute||r.classicDecks||r.openSeams||r.roam||r.practice||r.trySuit||!r.node.task)return
 if(!r.sector&&!r.node.depth&&r.node.kind==='battle')return {name:'Балконы приёма',intro:true,west:[-1,0],east:[-1,1]}
 const rng=random([r.seed,r.sector,r.node.id,'cross-section'])
 const row=rng()>.5?1:-1,roll=rng()
 // Northern bypasses to the starboard and port wings meet at 3,-2 and
 // -3,-2 on deck 9. Move only the approach to preserve these junctions.
 if(id===9)return {name:'Южная погрузочная',south:true,west:[],east:[]}
 if(!ring&&(roll<.26||id===8))return {name:'Два яруса',tier:true,west:[],east:[]}
 if(id===8||id===11||ring&&roll>.45)return {name:'Длинная галерея',west:[-1,0,1],east:[]}
 if(ring)return {name:'Вилки шахты',west:[0],east:east?[-1,1]:[-1,0]}
 if(roll<.5)return {name:'Коллектор',west:[0],east:[-1,0,1]}
 if(!east&&roll>.76)return {name:'Гнездо',west:[-1,0,1],east:[-1]}
 return {name:row===1?'Кормовой обход':'Носовой обход',west:[0,row],east:east?[-1,1]:[-1,0]}
}
export function clearLanes(w,obstacles){
 const span=w.expansion
 if(!span)return
 // The old lateral columns held the entire lane. Move the outer pair
 // towards the new bays while keeping ample clearance on the ramp axes.
 for(const o of obstacles){
  const u=o.x*w.mirror,rows=u>0?span.east:span.west
  if(span.intro){
   if(u>4&&o.z>2.5){o.x+=3.92*w.mirror;o.z=5.1}
   if(u< -4&&o.z<0)o.x-=3.92*w.mirror
   continue
  }
  if(span.south&&o.z>3&&Math.abs(u)>2.7){o.z+=3.1;continue}
  if(span.tier){
   if(u< -3&&Math.abs(o.z)>3)o.x-=.95*w.mirror
   continue
  }
  if(Math.abs(u)<3.15||!rows.includes(Math.floor((o.z+3)/6)))continue
  if(rows.length===3||Math.abs(o.z-6*Math.round(o.z/6))<2-o.r){
   o.x+=Math.sign(o.x)*(Math.abs(u)>5?3.92:2.46)
  }
 }
 // Two anchored capacitors break up the 18 m catwalk without
 // strangling the central throat or the mouths of either incline.
 if(span.tier)for(const d of [-1,1])obstacles.push({x:-19.5*w.mirror,z:d*4.86,r:1.24,axis:1})
}
// Independent foundations. The central 6 m gap stays aligned with the iris.
export const guardSize=[[14,10.5],[13.2,11.4],[14.8,10.3],[13.8,11.2],[14.5,11]]
export const guardPosts=[
 [[-8.2,-2.16,1.05],[8.2,2.16,1.05]],
 [[-6.58,2.95,1.16],[6.58,2.95,1.16]],
 [[-8.81,-3.18,.98],[8.81,3.18,.98]],
 [[-7.25,-2.21,1.12],[7.25,-2.21,1.12],[0,6.12,.82]],
 [[-5.73,.16,1.04],[5.73,.16,1.04],[-.4,-6.49,.81]]
]
