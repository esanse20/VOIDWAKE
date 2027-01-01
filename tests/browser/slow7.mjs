// Exercise main.frame with a variable input sampling interval. This is
// deterministic input QA with synthetic frame times, never a benchmark.
import {go,js,send,size,close} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
const key=(code,held)=>send('Input.dispatchKeyEvent',{type:held?'keyDown':'keyUp',code,key:code==='Space'?' ':code.slice(3).toLowerCase()})
const point=(button,pressed,buttons,x=417,y=279)=>send('Input.dispatchMouseEvent',{type:pressed?'mousePressed':'mouseReleased',button,x,y,buttons,clickCount:1})
try{
 await size(1152,720);await go('?qa')
 await evaluate(async()=>{
  const native=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>{
   if(f.name==='frame'){window.stepFrame=f;return 0}
   return native(f)
  }
  await new Promise(resolve=>native(()=>native(resolve)))
 })
 await evaluate(setupControlled)
 await evaluate(async()=>{
  const {isolated}=await import('./tests/relocate.js')
  const {makeEnemy}=await import('./src/ai.js')
  window.setupFrames=async()=>{
   await take.startRoom({role:'sniper',weapon:'rail',seed:'СЛЕД-71',sector:0,kind:'battle',charge:0})
   const s=take.s
   Object.assign(s.p,{x:0,z:3});isolated(s)
   const spot=s.world.complex.current.tiles.find(t=>!s.blocked(t,.42)&&!s.blocked({x:t.x,z:t.z-2},.62))
   Object.assign(s.p,{x:spot.x,z:spot.z});isolated(s)
   s.wave=s.waves;s.enemies=[Object.assign(makeEnemy('suit',spot.x,spot.z-2),{hp:6000,max:6000,cd:99,speed:0})]
   Object.assign(qa.g.v.settings,{shake:0,auto:false,hold:false,fpsLimit:0})
   stepFrame(0)
   // main.js resets last after the first scene. Stabilise it for all
   // call schedules with the minimum 1 ms frame, below one simulation step.
   window.originFrame=performance.now()+.25
   window.frameAt=0
   window.playFrames=(n,skip)=>{
    for(let i=0;i<n;i+=skip)stepFrame(originFrame+(frameAt+=skip)*1000/60)
    const p=s.p
    return [s.t,s.shots,p.x,p.z,p.dashCd,p.heavy,p.energy,p.attack,p.pending,s.tutorialDash,s.hits,s.dealt]
   }
   if(s.t)throw Error('warmup advanced '+s.t)
  }
 })
 let base
 for(const skip of [1,2,3,4]){
   await js('setupFrames()')
   const run=n=>js('playFrames('+n+','+skip+')'),rows=[]
   await key('KeyW',true)
   rows.push(await run(12))
   // The world under a fixed screen pixel changes with camera follow.
   // Hold the same world direction and tap the *same* visible enemy.
   const [x,y]=await evaluate(()=>{
     const e=take.s.enemies[0],u=qa.stage.screen(e.x,e.z)
     return [u.x*innerWidth,u.y*innerHeight]
   })
   await key('Space',true);await key('Space',false)
   await point('right',true,2,x,y);await point('right',false,0,x,y)
   await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:722,y:339,buttons:0})
   rows.push(await run(12));await key('KeyW',false);rows.push(await run(12))
   await key('KeyS',true);rows.push(await run(12));await key('KeyS',false)
   rows.push(await run(12))
   console.log('SCHEDULE',60/skip,JSON.stringify(rows.at(-1)))
   assert.ok(rows[1][9]&&rows[1][4]>0&&rows[1][1]===0)
   assert.ok(rows[2][1]===1&&rows[2][5]&&rows.at(-1)[1]===1&&rows.at(-1)[10]===1&&rows.at(-1)[11]>0)
   if(base)assert.deepEqual(rows,base)
   base=rows
 }
 console.log('PASS equal movement, dodge and one aimed heavy shot at 60, 30, 20, 15 samples per second')
 const sample=()=>js('((i)=>[i.fire,i.alt,i.tapFire,i.tapAlt])(qa.input())')
 for(const primary of [true,false])for(const forward of [true,false]){
   await js('setupFrames()')
   const a=primary?'left':'right',b=primary?'right':'left'
   await point(a,true,primary?1:2)
   const only=await sample()
   await point(b,true,3,734)
   const both=await sample()
   await point(forward?a:b,false,primary===forward?2:1,734)
   const rest=await sample()
   await point(forward?b:a,false,0)
   const end=await sample()
   console.log('BUTTONS',a,forward,JSON.stringify({only,both,rest,end}))
   assert.deepEqual(end,[false,false,false,false])
   assert.deepEqual(only,[primary,!primary,primary,!primary])
   assert.deepEqual(both,[true,true,!primary,primary])
   assert.deepEqual(rest,[primary!==forward,primary===forward,false,false])
 }
 console.log('PASS chords and overlapping releases in both orders')
}finally{await close()}
