// This separate, instrumented pass measures calls and linker readiness,
// never the FPS of normal play. Only the HTTP cache is bypassed.
import {go,close,size,send} from './chrome.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
const count=Number(process.argv[2]||4)
function webgl(){
 const stamp=()=>performance.now(),p=WebGL2RenderingContext.prototype
 let stage='menu',pending=[],latency=[],byStage={},supports=null
 const observe=(name,ms)=>{
  const phase=byStage[stage]??={},q=phase[name]??={calls:0,sum:0,max:0}
  q.calls++;q.sum+=ms;q.max=Math.max(q.max,ms)
 }
 const status=p.getProgramParameter
 const poll=()=>{
  pending=pending.filter(([gl,program,type,when,where])=>{
   if(!gl.isProgram(program))return false
   if(!status.call(gl,program,type))return true
   latency.push([where,stamp()-when]);return false
  })
  if(pending.length)requestAnimationFrame(poll)
 }
 for(const name of ['compileShader','linkProgram','getProgramParameter','getShaderParameter','getActiveUniform','texImage2D','texSubImage2D','bufferData']){
  const original=p[name]
  p[name]=function(...args){
   const t=stamp(),r=original.apply(this,args)
   observe(name,stamp()-t)
   if(name==='linkProgram'){
    const ext=this.getExtension('KHR_parallel_shader_compile')
    supports=!!ext
    if(ext){
     pending.push([this,args[0],ext.COMPLETION_STATUS_KHR,t,stage])
     if(pending.length===1)requestAnimationFrame(poll)
    }
   }
   return r
  }
 }
 window.meters5={set:x=>{stage=x},read:()=>{
  const number=v=>+v.toFixed(3)
  const samples=latency.map(v=>number(v[1])).sort((a,b)=>a-b)
  return {supports,pending:pending.length,byStage:JSON.parse(JSON.stringify(byStage,(k,v)=>typeof v==='number'?number(v):v)),
   ready:samples.length?{samples:samples.length,p50:samples[Math.ceil(samples.length*.5)-1],p95:samples[Math.ceil(samples.length*.95)-1],max:samples.at(-1)}:null}
 }}
 performance.setResourceTimingBufferSize(1500)
}
async function documentRun(index){
 const {stage,g,command}=qa,C=window.meters5
 const round=n=>+n.toFixed(3),stamp=()=>performance.now(),next=()=>new Promise(ok=>requestAnimationFrame(ok))
 const play=async ms=>{const end=stamp()+ms;while(stamp()<end)await next()}
 await document.fonts.ready
 const page=performance.getEntriesByType('navigation')[0]
 const paint=performance.getEntriesByType('paint').find(e=>e.name==='first-contentful-paint')
 const menuReady=stamp()
 const resources=performance.getEntriesByType('resource')
 const js=resources.filter(e=>/\.js(?:$|[?#])/.test(e.name))
 const cold={requests:resources.length,scripts:js.length,load:round(page.loadEventEnd),
  fcp:paint?round(paint.startTime):null,dom:round(page.domContentLoadedEventEnd),
  kib:Math.round(resources.reduce((n,e)=>n+e.encodedBodySize,0)/1024),
  fetchStart:round(Math.min(...resources.map(v=>v.startTime))),fetchEnd:round(Math.max(...resources.map(v=>v.responseEnd))),
  lastScript:round(Math.max(...js.map(v=>v.responseEnd))),menuCheckedAt:round(menuReady)}
 g.v.run=null
 Object.assign(g.v.settings,{quality:1,auto:true,hold:true,particles:2})
 stage.resize(1)
 C.set('loadout')
 command('new');Object.assign(g.c,{seed:'ЛАБ-3',weapon:'rifle',role:'sniper'})
 await play(650)
 C.set('map')
 const map=stamp();command('start');command('node:0-0')
 const mapSync=stamp()-map
 await play(1050)
 const original=stage.draw
 const draws=[]
 stage.draw=function(s,...rest){
  const start=stamp()
  const z=original.call(this,s,...rest)
  draws.push({start,end:stamp(),units:s.enemies.length,simulation:s.t})
  return z
 }
 C.set('room')
 const click=stamp();command('enter')
 const enter=stamp()-click
 // The 6.0 entrance is safe until the pilot actually crosses the door.
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'w',code:'KeyW'}))
 while(g.sim?.t<2.74&&stamp()-click<8000)await next()
 window.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW'}))
 while(g.sim?.t<5.4&&stamp()-click<11000)await next()
 const at=draws[0],npc=draws.find(q=>q.units)
 if(!npc||!at)throw Error('Missing draw or first wave')
 const warm=draws.filter(r=>r.simulation>2).map(r=>r.end-r.start).sort((a,b)=>a-b)
 const room={mapSync:round(mapSync),enter:round(enter),first:round(at.end-click),submit:round(at.end-at.start),npc:round(npc.end-click),drawNpc:round(npc.end-npc.start),
  medianWarmDraw:round(warm[Math.floor(.5*warm.length)]),frames:draws.length,quality:stage.quality,canvas:[stage.renderWidth,stage.renderHeight],plan:g.sim.world.id,shots:g.sim.shots}
 const glance=C.read()
 command('home')
 return {index,cold,room,gl:glance}
}
async function simulationRun(){
 const {start}=await import('./src/run.js'),{encounter,tick}=await import('./src/sim.js'),{pilot}=await import('./tests/pilot.js')
 const version=document.querySelector('[name="application-version"]').content
 const cases=[['battle','precision'],['boss','boss'],['station','destroy'],['rescue','escort'],['elite','clear'],['battle','survive'],['mini','hunt'],['station','lasers']]
 if(version==='5.0')for(const task of ['grid','seal','evac','echoes'])cases.push(['station',task])
 const logs=[]
 for(let rep=-1;rep<4;rep++){
  for(const [j,[kind,task]]of cases.entries()){
   const r=start('ЦЕНА ТАКТА-'+j,'engineer','rifle',2)
   const depth=kind==='boss'?7:4
   Object.assign(r,{stage:'battle',sector:j%5,node:{kind,task,depth,id:depth+'-0'},depth,
    mods:['frost','plate','coil','mine','link','prism'],charge:100})
   const s=encounter(structuredClone(r)),commands=[]
   // Record first so that pilot pathfinding and decision time never enter the timing.
   for(let i=0;i<900&&!s.done;i++){
    const action=pilot(s),c={...action,aim:action.aim?{x:action.aim.x,z:action.aim.z}:undefined};commands.push(c)
    tick(s,c)
   }
   const next=encounter(structuredClone(r))
   let ms=0
   for(let i=0;i<commands.length;i+=60){
    const len=Math.min(i+60,commands.length),start=performance.now()
    for(let k=i;k<len;k++)tick(next,commands[k])
    ms+=performance.now()-start
   }
   if(s.done!==next.done||s.t!==next.t||s.p.hp!==next.p.hp||s.dealt!==next.dealt)throw Error('Simulation did not replay '+task)
   if(rep>=0)logs.push({rep,j,kind,task,ticks:commands.length,ms:+ms.toFixed(3),hp:+s.p.hp.toFixed(4),shots:s.shots,kills:s.kills,plan:s.world?.id})
   await new Promise(ok=>requestAnimationFrame(ok))
  }
 }
 return {version,simulation:logs}
}
try{
 await size(1470,840,2)
 await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true})
 await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+webgl.toString()+')()'})
 for(let j=0;j<count;j++){
  await go('?qa')
  const result=await evaluate(documentRun,j)
  console.log(JSON.stringify(result))
  assert.ok(result.cold.requests>0&&result.room.shots>0&&Object.values(result.gl.byStage).some(v=>v.linkProgram?.calls>0))
 }
 console.log(JSON.stringify(await evaluate(simulationRun)))
}finally{await close()}
