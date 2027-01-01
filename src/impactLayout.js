// Damage labels stay in their chosen lane as targets and camera move.
// Coordinates use the 1440 × 810 design scale. No DOM measurements in the frame loop.
const lanes=[[0,0],[1,0],[-1,0],[0,-1],[1,-1],[-1,-1],[0,-2],[1,-2],[-1,-2],[2,0],[-2,0],[2,-1],[-2,-1],[0,-3],[1,-3],[-1,-3],[0,1],[1,1],[-1,1]]
const fixed=[[-527,-301,172,80],[530,-308,182,76],[-525,303,171,80],[362,326,335,58]]
const chief=[0,-323,269,64],map=[-563,-136,127,99]
const previous=new WeakMap()
const occupied=Array.from({length:10},()=>new Float32Array(4))
let used=0
// The render queue has already fitted the bars to the animated silhouettes.
// Store those projections in HUD units, without reading DOM layout.
// 14 hostiles plus the visor already exceed the old 13 slots. Include
// summons and expand only when a new high-water mark is actually reached.
const guard=Array.from({length:18},()=>new Float32Array(4))
let guarded=0
function inside(box,x,y,rx,ry){
 return Math.abs(x-box[0])<rx+box[2]&&Math.abs(y-box[1])<ry+box[3]
}
export function beginLabels(bars,width,height,visor){
 used=guarded=0
 if(visor){
  const b=guard[guarded++]
  b[0]=(visor.x-.5)*width;b[1]=(visor.y-.5)*height;b[2]=24;b[3]=25
 }
 if(bars)for(const bar of bars){
   if(guarded===guard.length)guard.push(new Float32Array(4))
   const b=guard[guarded++]
   b[0]=bar.x*width*.5;b[1]=-bar.y*height*.5
   b[2]=bar.width*width*.25+2;b[3]=bar.height*height*.25+2
 }
}
// The instruction yields to projected health bars, never the other way
// round. Keep its last unobstructed line for the duration of this action.
const upper=[40,5,80,119],lower=[139,178,216]
export function orderTop(bars,width,height,boss,previous){
 const slots=boss?lower:upper
 let best=slots[0],count=Infinity
 for(let k=-1;k<slots.length;k++){
  const y=k<0?previous:slots[k]
  if(k<0&&!slots.includes(y))continue
  let clashes=0
  for(const bar of bars||[]){
   if(Math.abs(bar.x*width*.5)>313+bar.width*width*.25)continue
   if(Math.abs((1-bar.y)*height*.5-y-16)<20+bar.height*height*.25)clashes++
  }
  if(!clashes)return y
  if(clashes<count){best=y;count=clashes}
 }
 return best
}
export function placeHit(h,x,y,w,height,chars,boss,nav,elite=false,top=boss?139:40){
 const rx=(h.crit?11:h.primary?10:8)*chars+6,ry=h.crit?19:h.primary?18:14
 // Reserve enough room for the first frame's scale and shadow at all times.
 const keep=previous.get(h)??0
 for(let j=0;j<=lanes.length;j++){
  const i=j===0?keep:j-1
  if(j&&i===keep)continue
  // Only a primary hit may take the short lower row when the space over
  // the target is entirely occupied by the boss or an active pack.
  if(lanes[i][1]>0&&!h.crit&&!h.primary)continue
  const side=lanes[i][0],u=x+side*Math.min(83,rx+(h.crit?48:32)),v=y+lanes[i][1]*37
  if(Math.abs(u)+rx>=w*.5-5||Math.abs(v)+ry>=height*.5-5)continue
  if(boss&&inside(chief,u,v,rx,ry)||nav&&inside(map,u,v,rx,ry))continue
  if(elite&&Math.abs(u)<313+rx&&Math.abs(v+height*.5-top-16)<21+ry)continue
  let ok=true
  for(let k=0;k<fixed.length;k++)if(inside(fixed[k],u,v,rx,ry)){ok=false;break}
  if(!ok)continue
  for(let k=0;k<guarded;k++)if(inside(guard[k],u,v,rx,ry)){ok=false;break}
  if(!ok)continue
  for(let k=0;k<used;k++)if(inside(occupied[k],u,v,rx,ry)){ok=false;break}
  if(!ok||used>=occupied.length)continue
  const box=occupied[used++]
  box[0]=u;box[1]=v;box[2]=rx;box[3]=ry
  if(i!==keep)previous.set(h,i)
  return box
 }
}
