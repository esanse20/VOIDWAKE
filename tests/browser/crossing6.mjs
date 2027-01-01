// Same physical entry seam, route and commands on both versions.
// Draw a real frame on every crossing. Time separately from continuous gameplay.
import {go,js,send,close,size,shot} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1470,840,2)
 await go('?qa')
 const info=await evaluate(setupControlled)
 await evaluate(async()=>{
   await take.startRoom({role:'vanguard',weapon:'blade',sector:0,seed:'CLOSED-21',kind:'shop',node:{id:'0-0',kind:'shop',depth:0}})
   const {s}=take
   // First node uses the same southern approach with a single ramp in both editions.
   window.walk6=async count=>{
    const {stage}=qa,gl=stage.gl
    const passages=[],frames=[],first=performance.now()
    const previous=s.world.complex?.changes||0
    const raf=()=>new Promise(ok=>requestAnimationFrame(ok))
    let maxStep=0
    for(let k=0;k<count;k++){
     const z=k%2?1:-1,goal=z<0?5.4:12.9
     let cost=0,n=0
     for(;z*(goal-s.p.z)>.1&&n<220;n++){
      const before=s.p.z
      qa.tick(s,{x:0,z})
      const cross=(before>=9)!==(s.p.z>=9)
      if(!cross&&n%9&&z*(goal-s.p.z)>.1)continue
      const start=performance.now(),was=stage.center.clone()
      take.paint(1/60)
      const elapsed=performance.now()-start
      maxStep=Math.max(maxStep,was.distanceTo(stage.center))
      if(cross){
       cost=elapsed
       let seen=[]
       stage.root.traverseVisible(o=>{if(o.userData.room)seen.push(o.userData.room)})
       if(s.world.complex&&(seen.length!==1||seen[0]!==s.world.complex.at(s.p).id))throw Error('adjacent view')
       const {calls,triangles}=gl.info.render
       frames.push([calls,triangles,s.p.z,elapsed])
       await raf()
      }
     }
     if(n>=220||!cost&&cost!==0)throw Error('airlock stalled '+[s.p.x,s.p.z])
     passages.push([n,cost])
    }
    const cells=s.world.complex
    if(frames.length!==count||cells&&cells.changes-previous!==count)throw Error('missing crossing')
    return {passages,frames,maxStep,wall:performance.now()-first,memory:{...gl.info.memory},programs:gl.info.programs.length,cache:stage.env.cache?.size,changed:cells?.changes,lost:gl.getContext().isContextLost()}
   }
   await take.settle(5)
 })
 console.log('BUILD',info.version)
 for(let i=0;i<5;i++){
  const row=await js('walk6(20)')
  await send('HeapProfiler.collectGarbage')
  const m=await send('Runtime.getHeapUsage')
  console.log('CROSS',JSON.stringify({...row,heap:m.usedSize,buffers:m.backingStorageSize}))
  assert.equal(row.lost,false)
  assert.ok(row.maxStep<3.6)
 }
}finally{await close()}
