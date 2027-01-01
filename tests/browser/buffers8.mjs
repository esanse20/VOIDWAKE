import {go,js,send,size,close} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate,at} from './actions5.mjs'
import assert from 'node:assert/strict'
// Each round uses the real starting kit, actual enemy damage, report and local save.
// Advance combat at 60 ticks/s of simulation, sample real frame costs separately.
try{
 await size(1470,840,2);await go('?qa')
 const info=await evaluate(setupControlled)
 console.log('BUILD',info.version)
 const scan=async run=>{
  const sound=await js('(()=>{const a=qa.bus;return {state:a.ctx?.state,silent:window.testOutputGain(a.ctx)===0,air:[...a.ambience.live].map(s=>s.buffer.length*s.buffer.numberOfChannels*4),music:a.score.live.size}})()')
  console.log('AUDIO',JSON.stringify({run,...sound}))
  assert.ok(sound.silent)
  const group='probe'
  const {result:proto}=await send('Runtime.evaluate',{expression:'ArrayBuffer.prototype',objectGroup:group})
  const {objects}=await send('Runtime.queryObjects',{prototypeObjectId:proto.objectId,objectGroup:group})
  const {result}=await send('Runtime.callFunctionOn',{objectId:objects.objectId,returnByValue:true,functionDeclaration:`function(){
   let bytes=0,count=0,by={}
   for(const a of this)try{const n=a.byteLength;bytes+=n;count++;by[n]=(by[n]||0)+1}catch{}
   return {bytes,count,large:Object.entries(by).sort(([a,c],[b,d])=>b*d-a*c).slice(0,12),refs:window.back8.map(row=>row.map(w=>!!w.deref()))}
  }`})
  console.log('SAMPLE',JSON.stringify({run,...result.value}))
  await send('Runtime.releaseObjectGroup',{objectGroup:group})
 }
 await js('window.back8=[];true')
 for(let n=0;n<18;n++){
  if(n===6){
   for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,button:'left',x:3,y:3,clickCount:1})
   await at('qa.bus.ctx?.state==="running"')
   await new Promise(r=>setTimeout(r,1600))
   await send('HeapProfiler.collectGarbage')
   await scan('gesture')
  }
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
   window.back8.push([s,stage.env,stage.root,s.world,g.r].filter(Boolean).map(x=>new WeakRef(x)))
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
  if([0,5,11,17].includes(n))await scan(n+1)
  const m=await send('Runtime.getHeapUsage')
  console.log('RUN',JSON.stringify({...row,heap:m.usedSize,buffers:m.backingStorageSize}))
 }
 await new Promise(r=>setTimeout(r,3800))
 await send('HeapProfiler.collectGarbage')
 await scan('idle')
 console.log('IDLE',JSON.stringify(await send('Runtime.getHeapUsage')))
}finally{await close()}
