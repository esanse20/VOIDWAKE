// Run for N seconds of real animation time, using one Chrome tab and WebGL context.
// Always runs on a temporary profile. Sampling GC explicitly between blocks only.
import {size,send,go,close,js,wait} from './chrome.mjs'
import assert from 'node:assert/strict'
const seconds=Number(process.argv[2]||1200)
const secondsPerRoom=Number(process.argv[3]||12)
const memory=async()=>{
 const pre=await send('Runtime.getHeapUsage')
 const start=performance.now()
 await send('HeapProfiler.collectGarbage')
 const gcWaitMs=+(performance.now()-start).toFixed(2)
 const mem=await send('Runtime.getHeapUsage')
 const dom=await send('Memory.getDOMCounters')
 return {preMiB:+(pre.usedSize/1048576).toFixed(2),gcWaitMs,heapMiB:+(mem.usedSize/1048576).toFixed(2),externalMiB:Math.round((mem.backingStorageSize||0)/1048576),nodes:dom.nodes,listeners:dom.jsEventListeners}
}
try{
 if(process.argv.includes('--retina'))await size(1470,840,2)
 await go('?dev&qa')
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter'})
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter'})
 await js(`(async()=>{
  const {weapons,roles}=await import('./data/gear.js')
  const {bench,stage,g,bus}=qa
  bus.unlock()
  const rooms=[['battle','precision'],['boss','boss'],['station','destroy'],['rescue','escort'],['elite','clear'],['battle','survive'],['mini','hunt'],['station','lasers']]
  const round=n=>+n.toFixed(2)
  window.collect=async(index,ms)=>{
   const [kind,task]=rooms[index%rooms.length],sector=index%5,depth=kind==='boss'?7:4
   const c={kind,task,sector,depth,auto:true,risk:kind==='battle'||kind==='elite',level:2,tech:true,ready:true,
    role:roles[index%6].id,weapon:weapons[index%weapons.length].id,
    seed:'СТРЕСС-'+(index%40),mods:['battery','drone','plate','coil','frost','halo','shatter','wing','link','prism','twin','lava']}
   const start=performance.now(),gl=stage.gl
   bench.load(c)
   let last=null,first=0,counts=[],previous=null,timings=[]
   await new Promise(resolve=>{
    const f=t=>{
     if(!first)first=performance.now()-start
     if(last)timings.push(t-last)
     last=t
     if(bench.sample&&bench.sample!==previous)counts.push(previous=bench.sample)
     if(!bench.frozen&&performance.now()-start<ms)requestAnimationFrame(f)
     else resolve()
    }
    requestAnimationFrame(f)
   })
   const s=g.sim
   const avg=k=>counts.length?round(counts.reduce((sum,v)=>sum+(Number(v[k])||0),0)/counts.length):null
   const peak=k=>Math.max(0,...counts.map(v=>v[k]))
   const wall=performance.now()-start
   return {
    index,kind,sector,weapon:c.weapon,role:c.role,
    device:[innerWidth,innerHeight,devicePixelRatio],viewport:[stage.renderWidth,stage.renderHeight],
    canvas:[gl.domElement.width,gl.domElement.height],quality:stage.quality,shadows:stage.shadows,antialias:gl.getContext().getContextAttributes().antialias,
    seconds:round(wall/1000),time:round(s.t),first:round(first),frozen:bench.frozen,done:s.done||'',
    // Retain every interval, rounded only after counting thresholds on the raw clock.
    deciMs:timings.map(n=>Math.round(n*10)),p99:round(timings.slice().sort((a,b)=>a-b)[Math.ceil(timings.length*.99)-1]),
    frames:timings.length,over25:timings.filter(t=>t>25).length,over50:timings.filter(t=>t>50).length,
    p95:round(timings.slice().sort((a,b)=>a-b)[Math.ceil(timings.length*.95)-1]),worst:round(Math.max(...timings)),
    fps:round(timings.length*1000/timings.reduce((a,t)=>a+t,0)),intervalMs:round(timings.reduce((a,t)=>a+t,0)),cpu:avg('cpu'),gpu:counts[0]?.gpu==='—'?null:avg('gpu'),
    calls:avg('draws'),tri:avg('tri'),fx:peak('fx'),units:peak('units'),bullets:peak('bullet'),zones:peak('zone'),warns:peak('warn'),
    geo:gl.info.memory.geometries,tex:gl.info.memory.textures,programs:gl.info.programs.length,cache:stage.actorPool.size,
    pool:[...stage.actorPool.values()].reduce((v,z)=>v+z.length,0),fxPool:stage.fx.length,active:stage.root.children.filter(x=>x.visible).length,
    lost:gl.getContext().isContextLost(),seen:[...s.seen],music:bus.name,shots:s.shots,hp:s.p.hp
   }
  }
 })()`)
 console.log(JSON.stringify({browser:await js('navigator.userAgent'),method:'real-time pilot',seconds,secondsPerRoom,...await memory()}))
 const start=Date.now()
 for(let n=0;(Date.now()-start)/1000<seconds;n++){
  const result=await js('collect('+n+','+Math.round(secondsPerRoom*1000)+')')
  if(n%8===7||!n)Object.assign(result,await memory())
  result.elapsed=Math.round((Date.now()-start)/1000)
  console.log(JSON.stringify(result))
  assert.ok(!result.lost&&result.frames>=10&&result.time>.1)
 }
 await js("document.querySelector('[data-lab=hold]').click()")
 console.log(JSON.stringify({end:true,elapsed:Math.round((Date.now()-start)/1000),...await memory()}))
}finally{await close()}
