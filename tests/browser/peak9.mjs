import {go,close,size,send,shot} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
async function battle(i){
 const {stage,tick}=qa,renderer=stage.gl,web=renderer.getContext()
 const {localize}=await import('./src/compartments.js')
 const frame=()=>new Promise(r=>requestAnimationFrame(r))
 const seed='ПИК-'+i
 const entry=performance.now()
 await take.startRoom({role:'titan',weapon:'hammer',seed,sector:4,kind:'elite',quality:1,infected:true,node:{id:'3-0',kind:'elite',depth:3,task:'clear'}})
 const s=take.s,h=s.world.complex
 const core=h.rooms.find(c=>c.k==='core')
 const step=h.current.ports.find(o=>o.a===core||o.b===core)
 const sign=step.a===core?1:-1
 Object.assign(s.p,{x:step.x+step.di*sign*2.7,z:step.z+step.dj*sign*2.7})
 localize(s);s.resetCamera=true
 const load=performance.now()-entry,history=[]
 let t=await frame(),peak=0,total=0
 const {deliberate}=await import('./tests/choices.js')
 for(let j=0;j<390&&!s.done;j++){
  const now=await frame(),begin=performance.now()
  const input=h.current!==core?{x:-sign*step.di,z:-sign*step.dj}:total<90?{x:.22*Math.sin(s.t),z:-.15}:deliberate(s)
  if(h.current===core)total++
  if(total===91)Object.assign(input,{skill:true,res:true,alt:true,fire:true})
  tick(s,input)
  const sim=performance.now()
  take.paint()
  const work=performance.now()-begin
  const gl=renderer.info.render
  const live=s.enemies.filter(e=>!e.death&&e.hp>0).length
  peak=Math.max(peak,live)
  history.push([now-t,work,sim-begin,gl.calls,gl.triangles,live,s.spawns.length,s.bullets.length,s.effects.length,s.warns.length,step.passages])
  t=now
 }
 return {seed,peak,load,history,lost:web.isContextLost(),webgl:renderer.info.memory,scale:[web.drawingBufferWidth,web.drawingBufferHeight],programs:renderer.info.programs.length,passes:step.passages}
}
try{
 await size(1470,840,2);await go('?qa');await evaluate(setupControlled)
 const rows=[]
 for(const i of [2,5,27,11]){
  const row=await evaluate(battle,i)
  rows.push(row)
  await send('HeapProfiler.collectGarbage')
  row.heap=await send('Runtime.getHeapUsage')
  console.log('PEAK',row.seed,row.peak,row.passes,row.history.length)
  writeFileSync('peak9.json',JSON.stringify(rows))
  assert.ok(row.passes&&row.peak===14&&!row.lost)
 }
}finally{await close()}
