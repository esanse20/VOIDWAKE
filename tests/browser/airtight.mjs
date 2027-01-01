import {go,js,send,close,size,shot} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import assert from 'node:assert/strict'
const arg=process.argv.slice(2),proof=arg.includes('pictures')
const run=(fn,...args)=>js('('+fn.toString()+')(...'+JSON.stringify(args)+')')
async function measure(scene,duration){
 const {stage,g}=qa,gl=stage.gl,raf=()=>new Promise(r=>requestAnimationFrame(r))
 const boss=scene==='boss',horde=scene==='wave',fx=scene==='effects'
 const t0=performance.now()
 await take.startRoom({role:'vanguard',weapon:'blade',sector:boss?4:fx?2:horde?3:0,seed:'CLOSED-21',kind:boss?'boss':'battle',node:boss?undefined:{id:'0-0',kind:'battle',depth:0,task:'clear'}})
 const s=take.s
 if(!boss){
  Object.assign(s.p,{x:0,z:4});s.resetCamera=true
  if(s.world.complex){
    const {isolated}=await import('/tests/relocate.js')
    isolated(s)
  }
  s.spawns.length=0
  for(let i=0;i<(horde||fx?10:4);i++){
   const a=6.28*i/10
   s.spawn(['hound','orb','spider'][i%3],6*Math.sin(a),5*Math.cos(a)-1)
  }
 }
 take.paint()
 const entry=performance.now()-t0
 await take.settle(3)
 const read=[],cost=[],counts=[],p=s.p
 const start=await raf();let last=start,clock=0
 for(;;){
   const now=await raf(),dt=(now-last)/1000
   if(last-start>=500)read.push(now-last)
   last=now;const b=performance.now()
   clock+=Math.min(.1,dt)
   while(clock>=1/60){
     qa.tick(s,{x:.46*Math.sin(s.t*3),z:.4*Math.cos(s.t*4),aim:{x:0,z:-4},fire:true,alt:fx,res:fx,skill:fx})
     if(fx&&s.t<duration/1000+1)for(let k=0;k<2;k++)s.fx(k?'spark':'wave',3*Math.sin(s.t*11+k),3*Math.cos(s.t*6+k),1.25,0x76fff4)
     clock-=1/60
   }
   take.paint(dt)
   cost.push(performance.now()-b)
   if(now-start>=1500)counts.push([gl.info.render.calls,gl.info.render.triangles,s.enemies.length,s.effects.length,s.bullets.length])
   if(now-start>duration+500)break
 }
 let lights=0;stage.root.traverseVisible(o=>{if(o.isLight)lights++})
 return {scene,entry,lights,counts,read,cost,memory:{...gl.info.memory},programs:gl.info.programs.length,visible:document.visibilityState,buffer:[gl.domElement.width,gl.domElement.height],lost:gl.getContext().isContextLost()}
}
try{
 await size(1470,840,2)
 await go('?qa')
 const info=await run(setupControlled)
 console.log('build',info.version,await js('performance.getEntriesByType("navigation")[0].loadEventEnd'))
 for(const scene of ['normal','wave','effects','boss']){
  const r=await run(measure,scene,proof?2600:8400)
  assert.ok(!r.lost&&r.read.length>10)
  console.log('ROW',JSON.stringify(r))
  await shot(scene+'.png')
 }
}finally{await close()}
