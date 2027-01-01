import {plate} from './bookShot7.mjs'
import {go,close,size,shot} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1366,768,1);await go('?qa');await evaluate(setupControlled)
 await evaluate(async()=>{
  const {observe}=await import('./src/discovery.js'),{largeMap}=await import('./src/navigator.js')
  const {tickDoors,localize}=await import('./src/compartments.js')
  window.audit=()=>{
   const q=[],c=take.s.world.complex.current
   qa.stage.root.traverseVisible(o=>{if(o.userData.room)q.push(o.userData.room)})
   if(q.length!==1||q[0]!==c.id)throw Error('adjacent view '+q+' '+c.id)
   const t=document.querySelector('.navMiniTop span')
   if(t.textContent!==c.title)throw Error('wrong title '+t.textContent)
   if(qa.stage.gl.getContext().isContextLost())throw Error('context lost')
   return c.id
  }
  window.read7=async (id,ambient=false,seed='ТУМАН-4')=>{
   const depth=3
   await take.startRoom({role:'ghost',weapon:'twins',sector:1,kind:'shop',node:{id:'3-0',kind:'shop',depth},seed,quality:2,condition:{grid:ambient?2:-2,spores:ambient?0:3,trail:{id,stage:1,at:0}}})
   const s=take.s
   s.run.cleared=11
   const {layTrace}=await import('./src/traces7.js')
   layTrace(s)
   const w=s.world,h=w.complex,t=w.trace
   const map=largeMap(s)
   const hidden=w.tiles.some((a,i)=>a.hidden&&map.includes('data-pin="'+i+'"'))
   s.sound=(name,at)=>{if(name==='tapping')window.tapCount++}
   window.tapCount=0
   window.step7=async(stop,pass)=>{
    let steps=0
    for(;steps<2700&&!stop();steps++){
     qa.tick(s,s.toward(s.p,pass))
     if(steps%5===0){take.paint();audit()}
    }
    await take.settle(3)
    if(steps===2700)throw Error('stuck '+[s.p.x,s.p.z,pass.x,pass.z])
    return {steps,id:audit(),here:h.current.k,found:t.found,taps:tapCount,read:s.readout}
   }
   window.run7=()=>step7(()=>t.found,t.point)
   window.back7=()=>step7(()=>h.current.k==='out',s.door)
   window.sign7=()=>step7(()=>h.current===t.root&&Math.hypot(s.p.x-t.way[0].x,s.p.z-t.way[0].z)<4.03,t.way[0])
   return {id,seed,hidden,steps:t.way.length,trail:map.includes(id==='coil'?'медные полосы':'белый крест')}
  }
  window.gate7=async (sector,kind)=>{
   for(let j=0;j<20;j++){
    await take.startRoom({role:'ghost',weapon:'twins',sector,kind:'shop',node:{id:'6-0',kind:'shop',depth:6},seed:'КОРДОН-'+j,quality:2})
    const s=take.s,h=s.world.complex,d=h.doors.find(d=>d.kind===kind)
    if(!d)continue
    const u=d.di?'x':'z',v=d.di?'z':'x'
    const pos=(n)=>{s.p[u]=d[u]+n;s.p[v]=d[v];localize(s);observe(s);s.resetCamera=true}
    const draw=async()=>{
     await take.settle(4)
     const id=audit()
     let box
     qa.stage.root.traverseVisible(o=>{if(o.userData.seal===d.id)box=o})
     if(!box)throw Error('missing door')
     return {id,q:d.q,panels:box.children.filter(o=>o.visible).length}
    }
    pos(3.47)
    window.airlock=async mode=>{
     if(mode==='part'){
      pos(2.96)
      for(let n=0;n<6;n++)tickDoors(s,1/60)
     }
     if(mode==='open')for(let n=0;n<16;n++)tickDoors(s,1/60)
     if(mode==='cross'||mode==='back'){
      const input={[u]:mode==='cross'?-1:1}
      const original=h.current
      for(let n=0;n<100&&h.current===original;n++){qa.tick(s,input);take.paint();audit()}
      if(h.current===original)throw Error('no change '+mode)
     }
     return draw()
    }
    return draw()
   }
   throw Error('missing kind '+kind)
  }
 })
 for(const id of ['medic','coil']){
  // For the gallery, approach a camera-facing door by walking to it in a
  // medical or coolant bay. The default exercise covers the opposite wall.
  const seed=process.argv.includes('--book')?(id==='medic'?'ТУМАН-25':'ТУМАН-26'):'ТУМАН-4'
  const start=await evaluate((id,seed)=>read7(id,id==='coil',seed),id,seed)
  assert.ok(!start.hidden&&start.trail)
  const first=await evaluate(()=>sign7());await shot('mark-'+id+'.png');await plate('mark-'+id)
  const found=await evaluate(()=>run7());await shot('cache-'+id+'.png');await plate('cache-'+id)
  assert.ok(found.found&&found.taps>0&&found.read.length)
  const end=await evaluate(()=>back7())
  console.log('TRACE',id,JSON.stringify({start,first,found,end}))
  assert.equal(end.here,'out')
 }
 for(const kind of [5,2,4,0,1,3]){
  const cold=await evaluate(kind=>gate7(kind%5,kind),kind)
  assert.equal(cold.q,0)
  if(kind===5){await shot('closed.png');await plate('gate-closed')}
  const middle=await evaluate(()=>airlock('part'))
  assert.ok(middle.q>0&&middle.q<1&&middle.panels>0)
  if(kind===5){await shot('latching.png');await plate('gate-latching')}
  const open=await evaluate(()=>airlock('open'))
  assert.ok(open.q===1&&!open.panels)
  const b=await evaluate(()=>airlock('cross')),a=await evaluate(()=>airlock('back'))
  assert.notEqual(b.id,cold.id);assert.equal(a.id,cold.id)
  console.log('PORT',kind,JSON.stringify({cold,middle,open,b,a}))
 }
}finally{await close()}
