// Separately time CPU construction, first draw, already loaded draws and rAF.
import {js,send,close,go,wait} from './chrome.mjs'
const record=v=>console.log(JSON.stringify(v))
const runs=Number(process.argv[2]||40),profile=process.argv.includes('--profile')
try{
 await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true})
 await go('?qa')
 await wait(880)
 const version=await js(`(async()=>{
  await document.fonts.ready
  const p=performance.getEntriesByType('navigation')[0]
  const assets=performance.getEntriesByType('resource').map(e=>[e.name.split('/').pop(),e.encodedBodySize,e.duration])
  const {start}=await import('./src/run.js'),{encounter}=await import('./src/sim.js'),{environment}=await import('./src/scenery.js')
  const T=await import('./vendor/three.module.min.js')
  const stage=qa.stage,screen=stage.gl.domElement
  screen.style.visibility='visible'
  const f=()=>new Promise(r=>requestAnimationFrame(r)),round=n=>+n.toFixed(2)
  window.measure=async index=>{
    const i=index%5,kind=['battle','elite','station','shop','mini','repair','battle','boss'][index%8],task=({battle:'clear',elite:'clear',station:'destroy',boss:'boss',mini:'hunt'})[kind]
    const depth=kind==='boss'?7:4
    const a=performance.now(),run=start('СБОРКА-'+index,'vanguard','blade',2)
    Object.assign(run,{node:{id:depth+'-1',kind,task,depth},sector:i,depth,classicDecks:${process.argv.includes('--classic')}})
    const s=encounter(run),b=performance.now()
    const base=await f()
    const c=performance.now();stage.clear();const d=performance.now()
    stage.s=s;stage.echo=s.world?.echo;stage.env=environment(stage.root,s);stage.root.add(stage.light)
    stage.center.set(s.p.x,.64+stage.elevation(s.p.x,s.p.z),s.p.z)
    const e=performance.now()
    stage.draw(s,1/60,qa.g.v.settings)
    const first=performance.now(),a1=await f()
    stage.draw(s,1/60,qa.g.v.settings)
    const a2=await f()
    const m=performance.now()
    stage.draw(s,1/60,qa.g.v.settings)
    const n=performance.now()
    const g=stage.gl.info
    return {index,kind,sector:i,plan:s.world?.id,tiles:s.world?.tiles.length||0,state:round(b-a),dispose:round(d-c),build:round(e-d),submit:round(first-e),first:round(first-c),warm:round(n-m),next:round(a1-base),after:round(a2-a1),calls:g.render.calls,tri:g.render.triangles,geo:g.memory.geometries,tex:g.memory.textures}
  }
  return {version:document.querySelector('.homeFoot')?.innerText,ua:navigator.userAgent,requests:assets.length,load:round(p.loadEventEnd),dom:round(p.domContentLoadedEventEnd),kb:Math.round(assets.reduce((n,a)=>a[1]+n,0)/1024),big:assets.sort((a,b)=>b[1]-a[1]).slice(0,5)}
 })()`)
 record(version)
 if(profile){
  await send('Profiler.enable');await send('Profiler.setSamplingInterval',{interval:500});await send('Profiler.start')
 }
 for(let index=0;index<runs;index++)record(await js('measure('+index+')'))
 if(profile){
  const {profile:{nodes,samples}}=await send('Profiler.stop')
  const self={},all={},tree=new Map(),parents=new Map()
  for(const a of nodes){
   tree.set(a.id,a.callFrame.functionName+' / '+a.callFrame.url.split('/').pop())
   for(const b of a.children||[])parents.set(b,a.id)
  }
  for(const i of samples){
   const label=tree.get(i)
   self[label]=(self[label]||0)+1
   const frame=new Set()
   for(let j=i;j;j=parents.get(j))frame.add(tree.get(j))
   for(const id of frame)all[id]=(all[id]||0)+1
  }
  const rank=a=>Object.entries(a).sort((a,b)=>b[1]-a[1]).slice(0,35)
  record({samples:samples.length,hot:rank(self),total:rank(all)})
 }
}finally{await close()}
