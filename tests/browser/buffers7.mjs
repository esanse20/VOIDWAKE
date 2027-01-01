// The long flight takes a heap reading immediately on return to the menu.
// Isolate the same mixer transitions with no room, actor or combat timers.
// Read only the sizes of live buffers. No samples leave the audio graph.
import {go,js,send,size,wait,close} from './chrome.mjs'
import {at,evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
const rows=[]
async function observe(run,point){
 const started=Date.now()
 await send('HeapProfiler.collectGarbage')
 const mem=await send('Runtime.getHeapUsage')
 const value=await evaluate(()=>{
  const a=qa.bus
  const inspect=channel=>[...channel.live].map(s=>({
   current:channel.track?.src===s,
   bytes:s.buffer.length*s.buffer.numberOfChannels*4
  }))
  return {version:document.querySelector('[name="application-version"]').content,
   silent:window.testOutputGain(a.ctx)===0,rate:a.ctx.sampleRate,context:a.ctx.state,
   scene:a.name,track:a.score.track?.key,loading:a.score.loading?.key||'',
   music:inspect(a.score),air:inspect(a.ambience),effects:a.voices,visible:document.visibilityState}
 })
 const record={run,point,...value,ms:Date.now()-started,heap:mem.usedSize,buffers:mem.backingStorageSize}
 console.log('SAMPLE',JSON.stringify(record));rows.push(record)
 assert.ok(value.silent&&value.context==='running'&&value.visible==='visible')
 return record
}
const ready=()=>at('!qa.bus.score.loading&&!qa.bus.ambience.loading&&qa.bus.samples&&qa.bus.kit&&true')
async function switchTo(scene){
 await evaluate(scene=>{qa.bus.scene(scene,4)},scene)
}
const settled=async(i,point)=>{
 await ready()
 await wait(1350)
 const r=await observe(i,point)
 assert.ok(r.track==='menu'&&!r.loading&&r.music.length===1&&r.music[0].current)
 assert.equal(r.air.length,0)
 return r
}
try{
 await size(1470,840,2)
 await go('?qa')
 for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,button:'left',x:3,y:3,clickCount:1})
 await at('qa.bus.ctx?.state==="running"')
 await settled(0,'start')
 const stable=[]
 for(let i=1;i<=6;i++){
  await switchTo('boss');await ready();await wait(1120)
  const boss=await observe(i,'before')
  assert.ok(boss.track==='horizon'&&boss.music.length===1&&boss.air.length===1)
  await switchTo('victory');await ready();await wait(i%2?175:1100)
  const victory=await observe(i,'victory')
  assert.equal(victory.track,'victory')
  await switchTo('menu');await wait(90)
  await observe(i,'first')
  await ready();await wait(110)
  await observe(i,'decoded')
  stable.push((await settled(i,'rest')).buffers)
 }
 await wait(2200)
 stable.push((await observe(6,'idle')).buffers)
 const spread=Math.max(...stable)-Math.min(...stable)
 console.log('RANGE',JSON.stringify({stable,spread}))
 // Measure the remaining spread in bytes. Check against the size of one
 // full loop so a retained playback buffer cannot hide in this allowance.
 const one=rows[0].music[0].bytes
 assert.ok(spread<one,JSON.stringify({spread,one}))
 console.log('PASS six mixer cycles, exit after 175 or 1100 ms, one live menu source per settled sample')
}finally{await close()}
