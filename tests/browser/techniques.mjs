// Illustrations for the field guide. These are isolated drills with stationary
// targets and a controlled clock. Only the normal simulation produces the FX.
import {go,size,shot,wait,close} from './chrome.mjs'
import {evaluate} from './actions5.mjs'
import {plate} from './bookShot7.mjs'
import {ids} from '../technique7.js'
import assert from 'node:assert/strict'
try{
 await go('?qa')
 await size(1600,900)
 await evaluate(async()=>{
  const request=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='frame'?0:request(f)
  await new Promise(ok=>request(()=>request(ok)))
  const {g,stage,go}=qa
  const {refresh}=await import('./src/ui.js')
  const {demo7}=await import('./tests/technique7.js')
  g.muted=true
  Object.assign(g.v.settings,{quality:2,shake:0,reduce:false,particles:2})
  stage.resize(2)
  window.lesson5=async(id,i)=>{
   go('home')
   const enter=s=>{g.sim=s;go('battle')}
   const draw=()=>{stage.draw(g.sim,1/60,g.v.settings);refresh(g,stage)}
   const data=demo7(id,i,enter,draw)
   await document.fonts.ready
   await Promise.all([...document.images].map(im=>im.decode().catch(()=>{})))
   return data
  }
 })
 const failures=[],only=process.argv.slice(2).filter(v=>!v.startsWith('--'))
 for(const [i,id] of ids.entries()){
  if(only.length&&!only.includes(id))continue
  const result=await evaluate((id,i)=>lesson5(id,i),id,i)
  if(!result.activated)failures.push(result)
  console.log(id,JSON.stringify(result))
  await wait(130);await shot('lesson-'+id+'.png');await plate('move-'+id)
 }
 assert.deepEqual(failures,[])
 console.log('PASS style and circuit contact sheets')
}finally{await close()}
