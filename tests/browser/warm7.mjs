// Does sector preflight move a stall to the menu? Collect the full window
// from the first rendered home to the opening battle frames, including click handlers.
// A fast path and one with reading time. No overriding of game methods.
import {go,js,send,size,close} from './chrome.mjs'
import assert from 'node:assert/strict'
async function observe(mode){
 const frame=()=>new Promise(r=>requestAnimationFrame(r)),stamp=()=>performance.now()
 const round=x=>+x.toFixed(2),data={mode,steps:[],tasks:[]}
 const observer=new PerformanceObserver(list=>{
   for(const e of list.getEntries())data.tasks.push([round(e.startTime),round(e.duration)])
 })
 observer.observe({type:'longtask',buffered:true})
 while(!window.qa||document.readyState!=='complete'||!document.querySelector('[data-a=new]'))await frame()
 await document.fonts.ready
 const {g,stage}=qa
 if(g.v.run||g.page!=='home')throw Error('Fresh test profile required')
 data.version=document.querySelector('[name=application-version]').content
 data.mode=mode;data.quality=stage.quality;data.viewport=[innerWidth,innerHeight,devicePixelRatio]
 data.ready=round(stamp())
 const click=key=>{
  const button=document.querySelector('[data-a="'+key+'"]:not(:disabled)')
  if(!button?.getClientRects().length)throw Error('Missing button '+key+' on '+g.page)
  button.click()
 }
 let previous=await frame()
 const phase=async(label,action,time)=>{
  const began=stamp(),ms=[]
  action()
  const handler=round(stamp()-began)
  let first
  do{
   const t=await frame()
   ms.push(round(t-previous))
   first??=round(stamp()-began)
   previous=t
  }while(stamp()-began<time||ms.length<2)
  if(g.page!==label)throw Error('Screen '+g.page+' instead of '+label)
  data.steps.push({label,ms,handler,first,programs:stage.gl.info.programs.length,warmed:stage.warmed?.size||0,prepared:!!stage.preparing})
 }
 const fast=mode==='fast'
 await phase('home',()=>{},fast?100:1700)
 await phase('new',()=>{
  click('new')
  const e=document.querySelector('#seed')
  e.value='ПУЛЬС-13';e.dispatchEvent(new Event('input',{bubbles:true}))
 },fast?140:1150)
 await phase('map',()=>{
  click('start')
  document.querySelector('.node.active [title="Зачистка"]').click()
 },fast?135:900)
 await phase('battle',()=>click('enter'),440)
 data.seed=g.r.seed;data.kind=g.sim.kind;data.frames=g.sim.t*60
 data.hidden=document.hidden;data.lost=stage.gl.getContext().isContextLost()
 data.silent=!qa.bus.ctx||testOutputGain(qa.bus.ctx)===0
 observer.disconnect()
 return data
}
try{
 await size(1470,840,2)
 await send('Network.enable')
 await send('Network.setCacheDisabled',{cacheDisabled:true})
 for(let n=0;n<3;n++)for(const mode of n%2?['live','fast']:['fast','live']){
  // Only the two test keys owned by the current isolated loopback origin.
  await js(`for(const v of ['v6','v7','v8'])for(const tail of ['','.previous'])localStorage.removeItem('voidwake.rift.3d.'+v+tail)`)
  const {identifier}=await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.warmTrace7=(${observe.toString()})("${mode}").catch(e=>({error:String(e)}))`})
  await go('?qa')
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier})
  const row=await js('window.warmTrace7')
  assert.ok(!row.error,row.error)
  assert.ok(!row.hidden&&!row.lost&&row.silent)
  assert.equal(row.seed,'ПУЛЬС-13')
  assert.equal(row.kind,'battle')
  assert.ok(row.frames>5)
  console.log('WINDOW '+JSON.stringify(row))
 }
}finally{await close()}
