// Cold path microbenchmark. Fixed input on the *same* 5 bulkheads, followed
// by normal (different) encounters from each release. Each simulation step
// has its own real animation frame. The long session exercises the stock clock.
import {go,js,size,close} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {installTrace} from './frameLog7.mjs'
import {evaluate} from './actions5.mjs'
import {meter} from './glCosts7.mjs'
import {appendFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const trial=process.argv.includes('--trial')
const write=(name,record)=>appendFileSync('gates7.jsonl',JSON.stringify({name,...record})+'\n')
async function measure(i,gate){
 const {localize}=await import('./src/compartments.js')
 const {deliberate}=await import('./tests/choices.js')
 const {tick}=qa
 const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const start=performance.now()
 if(gate)await take.startRoom({role:'sniper',weapon:'rifle',sector:i,kind:'shop',
     seed:'ВОРОТА-'+i,node:{id:'6-1',kind:'shop',depth:6}})
 else await take.startRoom({role:'vanguard',weapon:'blade',sector:i,kind:'battle',
     seed:'ВСТРЕЧА-'+i,node:{id:'0-0',kind:'battle',depth:0,task:'clear'}})
 const s=take.s,h=s.world.complex
 let d,steps=0,loop=0,walk=[]
 const step=async input=>{
   const time=await next(),start=performance.now()
   tick(s,input)
   const draw=performance.now()
   take.paint();steps++
   if(gate)walk.push([steps,time,+s.p.z.toFixed(3),+d.q.toFixed(3),d.passages,qa.stage.env.cache.size,Math.round((performance.now()-draw)*1000),Math.round((draw-start)*1000)])
 }
 if(gate){
   d=h.doors.find(d=>d.kind===5)
   if(d.x!==0||d.z!==(i===2?-21:-15))throw Error('Different bulkhead')
   Object.assign(s.p,{x:0,z:d.z+4.9})
   localize(s);s.resetCamera=true
 }
 trace7.watch(d)
 await step({})
 const entry=performance.now()-start
 if(gate){
   for(let f=1;f<18;f++)await step({})
   for(const z of [-1,1,-1,1]){
    let n=0
    while(z<0?s.p.z>d.z-1.6:s.p.z<d.z+4.9){
     if(++n>120)throw Error('Blocked at '+JSON.stringify([i,z,s.p.z,d.z,d.q]))
     await step({x:0,z})
    }
    if(z>0){
     for(let f=0;f<74;f++){
      // Identical burst after the crossing (visible and decay in the normal
      // render path). Repeat after a full close with the assets resident.
      if(f===2||f===18||f===34||f===50){
       const {x,z}=s.p
       const kind=['spark','wave','shatter','beam'][(f-2)/16]
       for(let j=0;j<4;j++)s.fx(kind,x+.32*j-.5,z-1.35,kind==='beam'?.07:1.04,0xffdb9c,{X:x+1.4-j,Z:z-2.7})
      }
      await step({})
     }
     if(d.q!==0)throw Error('Latch did not close')
     loop++
    }
   }
 }else for(let f=1;f<360&&!s.done;f++)await step(deliberate(s))
 await next();await next()
 return {i,gate,entry,loop,walk,passages:d?.passages,steps,active:document.visibilityState,
  lost:qa.stage.gl.getContext().isContextLost(),...trace7.take()}
}
try{
 await size(1470,840,2);await go('?qa')
 await evaluate(setupControlled)
 const detail=process.argv.includes('--detail')
 if(detail)await evaluate(meter)
 const start=await evaluate(installTrace)
 console.log('begin',JSON.stringify(start))
 write('begin',start)
 for(let i=0;i<(trial?1:5);i++)for(const gate of [true,false]){
  const r=await evaluate(measure,i,gate)
  write('frames',r)
  const filter=tag=>r.events.filter(e=>e.tags.some(t=>t.startsWith(tag))).map(e=>e.cpu)
  console.log('scene',JSON.stringify({i,gate,steps:r.steps,entry:+r.entry.toFixed(2),open:filter('target-open'),reopen:filter('target-reopen'),
   prepare:filter('prepared'),cross:filter('cross'),enemy:filter('enemy-'),fx:filter('fx-'),max:Math.max(...r.intervals)/1000,slow:r.all.filter(n=>n>50000).map(n=>n/1000)}))
  assert.equal(r.steps,r.drawn)
  assert.ok(r.intervals.length>=r.steps-4,'rAF trace')
  assert.ok(!r.lost&&r.active==='visible'&&r.silent!==false)
  if(gate){
   assert.equal(r.passages,4);assert.equal(r.loop,2)
   assert.equal(filter('target-open').length,1);assert.equal(filter('target-reopen').length,1)
  }
 }
 const end=await js('trace7.take(true);trace7.summary()')
 if(detail)write('detail',await js('glReport7'))
 write('end',end)
 console.log('PASS',JSON.stringify(end))
}finally{await close()}
