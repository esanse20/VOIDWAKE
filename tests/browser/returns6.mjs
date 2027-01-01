import {go,js,send,size,close} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
// Each round uses the real starting kit, actual enemy damage, report and local save.
// Advance combat at 60 ticks/s of simulation, sample real frame costs separately.
try{
 await size(1470,840,2);await go('?qa')
 const info=await evaluate(setupControlled)
 console.log('BUILD',info.version)
 for(let n=0;n<6;n++){
  const row=await evaluate(async n=>{
   const {stage,g,command,tick,transition}=qa
   const raf=()=>new Promise(r=>requestAnimationFrame(r))
   const t=performance.now()
   command('new')
   Object.assign(g.c,{seed:'ВЕГА-1',weapon:'rifle',role:'sniper'})
   command('start')
   document.querySelector('.node.active [title="Зачистка"]').click()
   command('enter')
   const s=g.sim
   const draw=()=>stage.draw(s,1/60,g.v.settings)
   draw();await raf();await raf()
   const start=performance.now()-t
   for(let j=0;j<90*60&&!s.done;j++){
    tick(s,j<161?{z:-1}:{})
    if(j%28===0)draw()
   }
   if(s.done!=='death')throw Error('No outcome '+[s.done,s.p.x,s.p.z,s.p.hp])
   const end=performance.now()
   transition();await raf();await raf()
   const report=performance.now()-end
   if(g.page!=='report')throw Error(g.page)
   const result={total:g.v.total,start,report,source:g.result.source,hits:s.received,sim:s.t,history:g.v.history.length}
   command('home')
   await raf()
   const {gl}=stage
   return {...result,menu:performance.now()-end-report,memory:{...gl.info.memory},programs:gl.info.programs.length,lost:gl.getContext().isContextLost()}
  },n)
  assert.equal(row.total,n+1);assert.equal(row.lost,false)
  await send('HeapProfiler.collectGarbage')
  const m=await send('Runtime.getHeapUsage')
  console.log('RUN',JSON.stringify({...row,heap:m.usedSize,buffers:m.backingStorageSize}))
 }
}finally{await close()}
