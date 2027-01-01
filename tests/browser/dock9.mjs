// Splash plate and a blade contact, both rendered locally from production models.
import {go,close,size,send,wait,js} from './chrome.mjs'
import {at,evaluate} from './actions5.mjs'
import {setupControlled} from './controlled.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const capture=async name=>{
 const {data}=await send('Page.captureScreenshot',{format:'webp',quality:92,fromSurface:true})
 writeFileSync(name+'.webp',Buffer.from(data,'base64'))
}
try{
 await size(1920,1080);await go('?qa')
 await at('performance.getEntriesByType("resource").some(r=>r.name.endsWith("/assets/plates/alloys9.png"))')
 await evaluate(setupControlled)
 await evaluate(async()=>{
  const {makeStation}=await import('./src/orbit8.js')
  const {gl}=qa.stage,d=makeStation()
  document.getElementById('game').style.visibility='hidden'
  document.body.classList.remove('home')
  gl.domElement.style.visibility='visible'
  document.body.style.background="url('assets/art/orbit0.webp') center / cover"
  const preload=new Image();preload.src='assets/art/orbit0.webp';await preload.decode()
  d.camera.aspect=innerWidth/innerHeight
  d.camera.up.set(-.31,-.42,1)
  d.camera.position.set(13.9,6.6,6.1)
  d.camera.lookAt(7.7,.22,1.52)
  d.camera.updateProjectionMatrix()
  gl.setSize(1920,1080,false)
  gl.render(d.scene,d.camera)
  console.log("Dock geometry", gl.info.render.calls,gl.info.render.triangles)
  if(gl.getContext().isContextLost())throw Error('WebGL')
 })
 await wait(145);await capture('dock')
 if(!process.env.PLATE9){
 await go('?qa');await evaluate(setupControlled)
 const results=await evaluate(async()=>{
  const {forms}=await import('./data/beasts.js')
  const {localize}=await import('./src/compartments.js'),{observe}=await import('./src/discovery.js')
  const log=[]
  for(let sector=0;sector<5;sector++){
   await take.startRoom({role:'vanguard',weapon:'blade',sector,seed:'ПИК-2',kind:'elite',quality:2,infected:true,node:{id:'4-0',kind:'elite',depth:4,task:'clear'}})
   const {s}=take
   Object.assign(s.p,{x:0,z:4});s.move(s.p,0,0);s.resetCamera=true;localize(s);observe(s);take.paint()
   let hit=false,seen=new Set()
   for(let j=0;j<320&&!s.done;j++){
    const near=s.enemies.filter(e=>e.hp>0&&!e.death).sort((a,b)=>Math.hypot(s.p.x-a.x,s.p.z-a.z)-Math.hypot(s.p.x-b.x,s.p.z-b.z))[0]
    qa.tick(s,{aim:near||{x:0,z:-5},fire:!!near&&Math.hypot(s.p.x-near.x,s.p.z-near.z)<2.95})
    if(j%15===0||s.edgePause9)take.paint()
    for(const e of s.enemies)if(forms[e.type]?.dark)seen.add(e.name)
    if(s.edgePause9&&s.effects.some(e=>e.edge)){hit=true;break}
   }
   await take.settle(2)
   log.push({sector,hit,seen:[...seen],lost:qa.stage.gl.getContext().isContextLost()})
  }
  return log
 })
 console.log(JSON.stringify(results));await capture('edge')
 assert.ok(results.every(x=>!x.lost)&&results.some(x=>x.hit)&&results.filter(x=>x.seen.length).length>=4)
}
}finally{await close()}
