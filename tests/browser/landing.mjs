// First encounter after a reload. Includes the real suit preview and the map.
// Guard against moving the wait from the player's click to an unresponsive map.
import {go,js,close,size,send} from './chrome.mjs'
import assert from 'node:assert/strict'
const repetitions=+(process.argv[2]||6)
const modes=process.argv.slice(3)
if(!modes.length)modes.push('live')
try{
 await size(1470,840,2)
 await send('Network.enable')
 await send('Network.setCacheDisabled',{cacheDisabled:true})
 for(let n=0;n<repetitions;n++){
  for(const mode of n%2?modes.slice().reverse():modes){
   // Cold means no menu or route warm-up, even if a newer version has
   // already scheduled the first jobs when go() returns to the driver.
   const stop=mode==='cold'?await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.addEventListener('load',()=>{
     const stage=window.qa?.stage
     if(stage){stage.prepareSector=()=>{};stage.dropPrimer?.();stage.rackTicket={}}
    },{once:true})`}):null
   await go('?qa')
   if(stop)await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:stop.identifier})
   const result=await js(`(async()=>{
    const mode=${JSON.stringify(mode)},index=${n},round=v=>+v.toFixed(2),stamp=()=>performance.now()
    const {stage,g,command}=qa,gl=stage.gl
    const {key}=await import('./src/save.js')
    if(!['voidwake.rift.3d','voidwake.rift.3d.v5','voidwake.rift.3d.v6','voidwake.rift.3d.v7','voidwake.rift.3d.v9'].includes(key))throw Error('Unknown save slot')
    const raf=()=>new Promise(r=>requestAnimationFrame(r))
    const preview=async ms=>{
      const end=stamp()+ms
      while(stamp()<end)await raf()
    }
    const largest=x=>round(Math.max(0,...x))
    const frames=[],uploads=[],spans=[]
    const original=gl.initTexture
    gl.initTexture=function(tex){
     const t=stamp(),r=original.apply(this,arguments)
     uploads.push([tex.image?.width,tex.image?.height,round(stamp()-t)])
     return r
    }
    if(mode==='cold'&&stage.warmed?.size)throw Error('cold unexpectedly preheated')
    if(mode==='cold'){stage.prepareSector=()=>{};stage.rackTicket={}}
    g.v.run=null
    command('new')
    Object.assign(g.c,{seed:'ВЕГА-1',weapon:'rifle',role:'sniper'})
    await preview(650)
    const map=stamp()
    command('start')
    if(g.page!=='map')throw Error('map')
    const entry=document.querySelector('.node.active [title="Зачистка"]')
    if(!entry)throw Error('no room')
    let first=0,prior=map
    for(let i=0;stamp()-map<1250;i++){
      await raf()
      const v=stamp()
      if(!first)first=v
      else frames.push(v-prior)
      prior=v
      if(i===14)entry.click()
    }
    const mapEnd=stamp()
    if(g.page!=='map'||g.sim||!g.v.run||g.v.run.cleared)throw Error('changed menu')
    const r=JSON.stringify(g.v.run)
    const disk=localStorage.getItem(key)
    if(!disk)throw Error('Expected the new test checkpoint at '+key)
    const sync=JSON.stringify(JSON.parse(disk).run)===r
    const origDraw=stage.draw
    stage.draw=function(){
      const mark=stamp(),v=origDraw.apply(this,arguments)
      spans.push([round(mark-click),round(stamp()-mark)])
      return v
    }
    const click=stamp()
    command('enter')
    if(!g.sim||g.page!=='battle')throw Error('battle')
    const enter=stamp()
    for(let k=0;k<5;k++)await raf()
    if(!spans.length)throw Error('empty battle')
    return {index,mode,key,seed:g.r.seed,kind:g.sim.kind,weapon:g.r.weapon,plan:g.sim.world.id,
      sync,warmed:stage.warmed?.size||0,mapFirst:round(first-map),mapMs:round(mapEnd-map),mapMax:largest(frames),
      mapFrames:frames.length,over25:frames.filter(v=>v>25).length,uploads,
      enter:round(enter-click),draw:spans[0][1],first:round(spans[0][0]+spans[0][1]),
      second:round(spans[1][0]+spans[1][1]),warm:spans.at(-1)[1],canvas:[gl.domElement.width,gl.domElement.height]}
   })()`)
   assert.ok(result.sync&&result.seed==='ВЕГА-1'&&result.weapon==='rifle')
   console.log(JSON.stringify(result))
  }
 }
}finally{await close()}
