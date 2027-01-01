// The direct room benchmark bypasses the route screen. Compare that cold
// path with a real selection in reconnaissance, in all five sectors.
import {go,js,send,size,close} from './chrome.mjs'
import assert from 'node:assert/strict'
async function inspect(mode){
 const {stage,g,command}=qa,gl=stage.gl,ctx=gl.getContext()
 const {pair}=await import('./src/plating.js')
 const events=[],draws=[],ms=()=>performance.now(),raf=()=>new Promise(r=>requestAnimationFrame(r))
 const round=v=>+v.toFixed(2)
 let t=0,j=0
 const original=stage.draw
 stage.draw=function(){
  const stamp=ms()
  original.apply(this,arguments)
  draws.push([round(stamp-t),round(ms()-stamp)])
 }
 // Include both immutable and ordinary uploads. Only original game images.
 for(const k of ['texSubImage2D','texImage2D']){
   const upload=ctx[k]
   ctx[k]=function(...args){
    const src=args.at(-1)
    if(!(src instanceof HTMLImageElement))return upload.apply(ctx,args)
    const begin=ms()
    const result=upload.apply(ctx,args)
    events.push({image:src.src.split('/').pop(),at:round(begin-t),cost:round(ms()-begin),screen:g.page,draw:draws.length})
    return result
   }
 }
 if(mode==='direct'){stage.prepareSector=()=>{};stage.dropPrimer();stage.rackTicket={}}
 const data=[]
 for(let sector=0;sector<5;sector++){
  if(g.page!=='home')command('home')
  events.length=draws.length=0
  t=ms()
  command('scout')
  if(sector)command('region:'+sector)
  const map=[],combat=[]
  let last=t
  while(ms()-t<(mode==='quick'?245:1250)){
    await raf()
    map.push(round(ms()-last));last=ms()
  }
  if(g.page!=='scout'||g.scoutIndex!==sector||g.sim)throw Error('Incorrect scout')
  const ready=!!stage.warmed?.has(sector),enter=ms()
  command('hike')
  last=ms()
  if(g.page!=='battle'||g.sim.sector!==sector)throw Error('Wrong sector')
  for(let k=0;k<32;k++){
    await raf()
    const stamp=ms()
    combat.push(round(stamp-last));last=stamp
  }
  const timed=events.filter(e=>/^(deck|orbit|normal|surface)\d+\.webp$/.test(e.image))
  // Closed decks use three surface textures and an opaque background.
  // Count live objects even when a preload predated the upload monitor.
  const maps=pair(sector),used=new Set()
  stage.root.traverseVisible(o=>{
   if(!o.isMesh)return
   for(const key of ['map','normalMap','roughnessMap','metalnessMap'])if(o.material[key])used.add(o.material[key])
  })
  const layers=maps.map(tex=>{
   const prop=gl.properties.get(tex)
   return {name:tex.image.src?.split('/').pop(),size:tex.image.width,bound:used.has(tex),
    loaded:ctx.isTexture(prop.__webglTexture??null),current:prop.__version===tex.version}
  })
  data.push({mode,sector,layers,closed:!!g.sim.world?.complex&&!!stage.root.background?.isColor,seed:g.scoutSeed,plan:g.sim.world.id,ready,mapMs:round(enter-t),mapMax:Math.max(...map),events:timed,
    afterEntry:timed.filter(q=>q.screen==='battle').length,first:round(draws[0][0]+draws[0][1]-(enter-t)),
    firstDraw:draws[0][1],afterFirst:Math.max(...draws.slice(1).map(e=>e[1])),
    after2:Math.max(...draws.slice(2).map(e=>e[1])),rafMax:Math.max(...combat.slice(2)),samples:draws.length})
  if(ctx.getError())throw Error('WebGL error')
 }
 return data
}
try{
 await size(1470,840,2)
 await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true})
 const modes=process.argv.slice(2)
 for(const mode of modes.length?modes:['direct','live','quick']){
  assert.ok(['live','direct','quick'].includes(mode))
  const disable=mode==='direct'?await send('Page.addScriptToEvaluateOnNewDocument',{source:`
   window.addEventListener('load',()=>{
    const v=window.qa?.stage
    if(v){v.prepareSector=()=>{};v.dropPrimer();v.rackTicket={}}
   },{once:true})`}):null
  await go('?qa')
  if(disable)await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:disable.identifier})
  const rows=await js('('+inspect.toString()+')('+JSON.stringify(mode)+')')
  for(const row of rows){
   console.log(JSON.stringify(row))
   assert.equal(row.seed,'ЭОС-7');assert.ok(row.samples>=24)
   assert.ok(row.closed)
   assert.deepEqual(row.layers.map(q=>q.name),['deck','surface','normal'].map(k=>k+row.sector+'.webp'))
   assert.ok(row.layers.every(q=>q.size===1024&&q.bound&&q.loaded&&q.current))
   assert.ok(row.events.every(q=>!q.image.startsWith('orbit')))
   if(mode==='direct')assert.equal(row.ready,false)
  }
 }
}finally{await close()}

