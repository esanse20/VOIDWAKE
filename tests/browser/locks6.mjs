import {go,js,send,close,size,shot} from './chrome.mjs'
import {click,evaluate} from './actions5.mjs'
import {setupControlled} from './controlled.mjs'
import assert from 'node:assert/strict'
try{
 await size(1440,840,1.5)
 await go('?qa')
 await click('settings')
 const flag=k=>click('flag:'+k)
 for(const name of ['quality','quality','fpsLimit','scale','shadows','bloom','reflections'])await flag(name)
 const get=()=>js('Object.fromEntries(["quality","fpsLimit","scale","shadows","bloom","reflections"].map(k=>[k,qa.g.v.settings[k]]))')
 let cfg=await get()
 assert.deepEqual(cfg,{quality:3,fpsLimit:30,scale:.75,shadows:1,bloom:1,reflections:1})
 await shot('graphics.png')
 await go('?qa')
 assert.deepEqual(await get(),cfg)
 await click('settings')
 await flag('quality');assert.equal((await get()).quality,0)
 await flag('quality');await flag('fpsLimit');await flag('fpsLimit')
 await click('back')
 await evaluate(setupControlled)
 await evaluate(async()=>{
   window.deck=await import('./src/compartments.js')
   const {observe}=await import('./src/discovery.js')
   window.put6=(x,z)=>{
    const s=take.s
    Object.assign(s.p,{x,z,a:Math.PI,vx:0,vz:0})
    observe(s);s.resetCamera=true
    for(let i=0;i<3;i++)take.paint()
   }
   window.audit6=()=>{
    const s=take.s,{stage}=qa,c=s.world.complex.current,rooms=[]
    stage.root.traverseVisible(o=>{if(o.userData.room)rooms.push(o.userData.room)})
    if(rooms.length!==1||rooms[0]!==c.id)throw Error('Visible: '+rooms+', active: '+c.id)
    if(!stage.center.toArray().every(Number.isFinite)||stage.gl.getContext().isContextLost())throw Error('camera')
    return c.id
   }
 })
 for(let sector=0;sector<5;sector++){
  const plan=await evaluate(async sector=>{
   await take.startRoom({role:['vanguard','sniper','engineer','vanguard','sniper'][sector],weapon:['blade','rifle','gravity','hammer','rifle'][sector],sector,seed:'ГРАНИТ-'+sector,kind:'battle',node:{id:'6-0',kind:'battle',depth:6,task:'clear'}})
   const {s}=take
   await take.settle(5);audit6()
   const h=s.world.complex
   const plan=[]
   for(const c of h.rooms){
    const t=c.tiles.find(t=>!t.gx&&!t.gz&&!s.blocked(t,.45))||c.tiles[0]
    plan.push({id:c.id,style:c.style,x:t.x,z:t.z,title:c.title,k:c.k})
   }
   return plan
  },sector)
  console.log('SECTOR',sector,plan.map(p=>p.style).join(' '))
  await shot('entry-'+sector+'.png')
  for(const [j,item]of plan.entries()){
   const id=await evaluate(({x,z,k})=>{
     const s=take.s
     if(k==='core'){x=s.world.ring?6:0;z=s.world.ring?1:-2.2}
     put6(x,z)
     return audit6()
   },item)
   assert.equal(id,item.id)
   if(['core','spine','port','out'].includes(item.k))await shot(item.k+'-'+sector+'.png')
  }
  if(sector===0){
   const list=await evaluate(()=>{
    const h=take.s.world.complex
    return Array.from(new Set(h.doors.map(d=>d.kind))).map(kind=>{
     const d=h.doors.find(d=>d.kind===kind)
     return {id:d.id,kind}
    })
   })
   for(const item of list){
    await evaluate(id=>{
     const d=take.s.world.complex.seams.get(id)
     put6(d.x+Math.abs(d.di)*3.9,d.z+Math.abs(d.dj)*4.3)
     deck.tickDoors(take.s,.016);take.paint();audit6()
    },item.id)
    await shot('door-'+item.kind+'.png')
   }
  }
  const check=await evaluate(async()=>{
   const s=take.s,{stage}=qa,h=s.world.complex
   for(const q of h.rooms)if(!stage.env.cache.has(q))throw Error('cache')
   const resources=()=>[stage.gl.info.memory.geometries,stage.gl.info.memory.textures,stage.gl.info.programs.length]
   const before=resources()
   for(let z=0;z<4;z++)for(const c of h.rooms){
    const t=c.tiles[0];put6(t.x,t.z);audit6()
   }
   return {before,after:resources(),changes:h.changes,cache:stage.env.cache.size}
  })
  console.log('CYCLE',JSON.stringify(check))
  assert.ok(check.after[0]<=check.before[0]+10&&check.after[1]<=check.before[1]+4)
  await send('HeapProfiler.collectGarbage')
  console.log('HEAP',(await send('Runtime.getHeapUsage')).usedSize)
 }
 console.log('PASS geometry + graphics')
}finally{await close()}
