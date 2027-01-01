// The only path to a visible group is requireRoom(). Preview geometry
// never enters the scene or owns a simulation clock. At most one unfinished
// room per node, even when the player changes their mind at a junction.
export function roomStore(build,discard,now=()=>performance.now()){
 const cache=new Map()
 let work=null
 function ready(cell){
  const item=cache.get(cell)
  if(!item||item.serial===cell.ports.length)return item
  cache.delete(cell)
  discard(item)
 }
 function abandon(){
  if(!work)return
  work.steps.return()
  work=null
 }
 function start(cell){
  if(work&&(work.cell!==cell||work.ports!==cell.ports))abandon()
  work??={cell,ports:cell.ports,steps:build(cell)}
 }
 function advance(deadline){
  do{
   const next=work.steps.next()
   if(next.done){
    cache.set(work.cell,next.value)
    work=null
    return next.value
   }
  }while(!deadline||now()<deadline)
 }
 function requireRoom(cell){
  const entry=ready(cell)
  if(entry)return entry
  start(cell)
  return advance(0)
 }
 function approach(cell,p,dt){
  if(!cell.ports.length)return
  let nearest=null,best=Infinity
  for(const d of cell.ports){
   if(d.jammed||d.requires)continue
   const x=d.x-p.x,z=d.z-p.z
   const f=d.di?x:z,side=Math.abs(d.di?z:x),distance=Math.abs(f)
   if(distance>7.5||side>3.64)continue
   const closing=Math.sign(f)*((d.di?p.vx:p.vz)||0)
   if(closing<-.35||closing<.35&&!d.q&&distance>5.1)continue
   const other=d.a===cell?d.b:d.a
   const score=distance+.83*side-(d.q?1.62:0)-(work?.cell===other ? .86 : 0)
   if(score>=best||ready(other))continue
   nearest=other;best=score
  }
  if(!nearest)return
  const at=now()
  start(nearest)
  // Measured inside the normal draw. A small, bounded slice also works
  // under constant input when Chrome does not grant any idle callbacks.
  advance(at+(dt>.026 ? .82 : best<2.8 ? 1.75 : 1.26))
 }
 return {cache,requireRoom,approach,abandon}
}
