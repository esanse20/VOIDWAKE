// Isolate the first draw after a boss. Identical destinations are loaded
// from two distinct sources, with and without the idle work of the map.
// We measure only existing calls and never request an extra WebGL readback.
import {go,close,js} from './chrome.mjs'
import assert from 'node:assert/strict'

async function route(warm){
 const {stage,g}=qa
 const {normalize,deploy,scenario}=await import('./src/labScenario.js')
 const {encounter}=await import('./src/sim.js')
 const {roles,weapons}=await import('./data/gear.js')
 const gl=stage.gl.getContext()
 const ms=()=>performance.now(),round=n=>Math.round(n*100)/100
 const raf=()=>new Promise(ok=>requestAnimationFrame(ok))
 g.muted=true
 g.page='freeze'
 stage.canvas.style.visibility='visible'
 const watch=['linkProgram','getProgramParameter','useProgram','texImage2D','texSubImage2D','bufferData','deleteProgram']
 let calls={}
 for(const key of watch){
  const original=gl[key]
  gl[key]=function(...args){
   const t=ms(),r=original.apply(this,args)
   const metric=calls[key]??={n:0,ms:0}
   metric.n++;metric.ms+=ms()-t
   return r
  }
 }
 if(warm)for(let sector=0;sector<5;sector++){
  const started=ms()
  stage.prepareSector(sector,()=>true)
  while(!stage.warmed?.has(sector)){
   if(ms()-started>8000)throw Error('Missing preparation '+sector)
   await raf()
  }
 }
 const landed=[]
 function next(index,kind,task){
  const v=normalize({kind,task,sector:index%5,depth:kind==='boss'?7:4,auto:true,risk:kind==='battle'||kind==='elite',level:2,tech:true,ready:true,
   role:roles[index%6].id,weapon:weapons[index%weapons.length].id,seed:'СТРЕСС-'+(index%40),
   mods:['battery','drone','plate','coil','frost','halo','shatter','wing','link','prism','twin','lava']})
  const s=encounter(scenario(v),()=>{})
  deploy(s,v)
  return s
 }
 async function run(s){
  const t=await raf()
  calls={}
  const a=ms()
  stage.draw(s,1/60,g.v.settings)
  const first=round(ms()-a)
  const b=await raf()
  const profile=calls
  calls={}
  for(const item of Object.values(profile))item.ms=round(item.ms)
  const tail=[]
  for(let n=0;n<3;n++){
   const k=ms()
   stage.draw(s,1/60,g.v.settings)
   tail.push(round(ms()-k))
   await raf()
  }
  if(gl.isContextLost()||gl.getError())throw Error('WebGL error')
  return {first,next:round(b-t),tail,profile,programs:stage.gl.info.programs.length}
 }
 // Exercise each sector and compile ordinary model/lighting combinations once.
 for(let i=0;i<5;i++)await run(next(i,'battle','clear'))
 for(let i=0;i<5;i++){
  const index=i*8+2,sector=index%5
  const sources=i%2?['boss','elite']:['elite','boss']
  const choices=i%2?[['station','destroy'],['battle','precision']]:[['battle','precision'],['station','destroy']]
  for(const [kind,task] of choices)for(const prev of sources){
   const src=await run(next(index-1,prev,prev==='boss'?'boss':'clear'))
   const s=next(index,kind,task)
   const to=await run(s)
   landed.push({index,sector,kind,task,prev,sourceMs:src.first,plan:s.world.id,tiles:s.world.tiles.length,x:s.p.x,z:s.p.z,role:s.run.role,weapon:s.run.weapon,...to})
  }
 }
 return {warm,version:document.querySelector('[name="application-version"]')?.content,quality:stage.quality,landed}
}
try{
 for(const prepared of [false,true]){
  await go('?qa')
  const s=await js('('+route.toString()+')('+prepared+')')
  assert.equal(s.quality,1)
  assert.equal(s.landed.length,20)
  for(let k=0;k<20;k+=2){
   const a=s.landed[k],b=s.landed[k+1]
   for(const name of ['plan','tiles','sector','index','x','z','task','role','weapon'])assert.equal(a[name],b[name],name)
   assert.notEqual(a.prev,b.prev)
  }
  console.log(JSON.stringify(s))
 }
 console.log('PASS 20 pairs of transitions to equal destinations')
}finally{await close()}
