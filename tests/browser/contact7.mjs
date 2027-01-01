import {go,js,send,close,wait,size,shot} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1152,720)
 await go('?qa')
 await js("qa.command('settings')")
 await wait(230)
 const settings=await evaluate(()=>{
  const ids=['flash','intensity','shake']
  return ids.map(id=>{
   const el=document.querySelector('[data-set="'+id+'"]')
   const box=el.getBoundingClientRect()
   el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}))
   const cap=el.nextElementSibling.textContent
   const out=el.nextElementSibling.getBoundingClientRect(),row=el.parentElement.getBoundingClientRect()
   return [id,cap,box.width>50&&box.right<=out.left+.1&&out.right<=row.right+.1&&box.right<=innerWidth,qa.g.v.settings[id]]
  })
 })
 console.log('SLIDERS',settings)
 assert.ok(settings.every(x=>x[1]==='0%'&&x[2]&&x[3]===0))
 await shot('light-settings.png')
 await go('?qa')
 assert.deepEqual(await js('["flash","intensity","shake"].map(id=>qa.g.v.settings[id])'),[0,0,0])
 await evaluate(setupControlled)
 await evaluate(async()=>{
   window.start7=async(weapon='rail',factor=1)=>{
    await take.startRoom({role:'sniper',weapon,sector:0,seed:'СЛЕД-71',kind:'battle',charge:0})
    const {s}=take,{stage,g}=qa
    const {isolated}=await import('./tests/relocate.js')
    const {makeEnemy}=await import('./src/ai.js')
    Object.assign(s.p,{x:0,z:3})
    isolated(s)
    const points=s.world.complex.current.tiles
    const site=points.find(t=>!s.blocked(t,.42)&&!s.blocked({x:t.x,z:t.z-1.9},.67)&&s.lineOfSight(t,{x:t.x,z:t.z-1.9}))
    if(!site)throw Error('Missing open lane in combat fixture')
    Object.assign(s.p,{x:site.x,z:site.z});isolated(s)
    const e=makeEnemy('suit',site.x,site.z-1.9)
    Object.assign(e,{hp:6000,max:6000,cd:99,speed:0})
    s.enemies=[e];s.wave=s.waves
    Object.assign(g.v.settings,{shake:factor,intensity:factor,flash:factor,auto:false,hold:false,numbers:true})
    take.paint();take.paint()
    window.aims7=()=>[[.5,.5],[.395,.422],[.674,.562],[.9,.26]].map(p=>stage.aim(...p))
   }
   await start7()
 })
 const mouse=(type,x,y,buttons=0)=>send('Input.dispatchMouseEvent',{type,button:type==='mouseMoved'?'none':'left',x,y,buttons,clickCount:1})
 await mouse('mousePressed',445,300,1);await mouse('mouseReleased',445,300);await mouse('mouseMoved',786,342)
 const clicks=await evaluate(()=>{
  const {input,stage}=qa,a=input(),b=input()
  return [a.fire,a.tapFire,a.aim,stage.aim(445/innerWidth,300/innerHeight),b.fire,b.tapFire,b.aim,stage.aim(786/innerWidth,342/innerHeight)]
 })
 assert.deepEqual(clicks,[true,true,clicks[3],clicks[3],false,false,clicks[7],clicks[7]])
 console.log('CLICK released before tick',clicks.slice(0,3))
 // Several hardware events can be waiting before the next slow frame.
 // Use the ordinary Chrome handlers, sample once and let recovery elapse.
 for(const primary of [true,false]){
  await evaluate(async()=>{
   await start7()
   const s=take.s;s.p.attack=.11;s.p.atkDur=.7;s.stop=.04
  })
  for(const [j,button] of (primary?['right','left']:['left','right']).entries()){
   const x=j?464:702,y=j?300:352
   for(const pressed of [true,false])await send('Input.dispatchMouseEvent',{type:pressed?'mousePressed':'mouseReleased',button,x,y,buttons:pressed?(button==='left'?1:2):0,clickCount:1})
  }
  await mouse('mouseMoved',783,342)
  const response=await evaluate(()=>{
   const {stage,input,tick}=qa,s=take.s,p=s.p
   const aim=stage.aim(464/innerWidth,300/innerHeight)
   const tap=input()
   tick(s,tap)
   for(let j=0;j<16&&!s.shots;j++)tick(s,input())
   const error=Math.abs(Math.sin(.5*(p.a-Math.atan2(aim.x-p.x,aim.z-p.z))))
   return {primary:tap.tapFire,alternate:tap.tapAlt,heavy:p.heavy,error,shots:s.shots,saved:!!s.buffer.point}
  })
  assert.equal(response.primary,primary)
  assert.equal(response.alternate,!primary)
  assert.equal(response.heavy,!primary)
  assert.ok(response.error<.00001&&!response.saved&&response.shots===1,JSON.stringify(response))
 }
 console.log('PASS ordered mouse taps through a hit pause and recovery, both directions')
 await evaluate(async()=>start7())
 const ray=await evaluate(()=>{
  const {stage,tick,g}=qa,{s}=take
  tick(s,{tapFire:true,aim:s.enemies[0]})
  take.paint(0)
  const a=aims7(),kick=Math.hypot(stage.kickX,stage.kickZ)
  g.v.settings.shake=0;take.paint(0)
  const off=aims7()
  return {kick,drift:Math.max(...a.map((p,i)=>Math.hypot(p.x-off[i].x,p.z-off[i].z))),off:Math.hypot(stage.kickX,stage.kickZ),hurt:s.dealt}
 })
 console.log('RAY',ray)
 assert.ok(ray.drift<1e-7&&ray.kick>.05&&ray.off===0&&ray.hurt>0)
 await shot('rail-contact.png')
 const rows=[]
 for(const gun of ['rail','hammer','scatter','plasma','disc'])for(const [factor,hz] of [[0,20],[1,60]]){
  const row=await evaluate(async (gun,factor,hz)=>{
   await start7(gun,factor)
   const {s}=take,{stage,tick}=qa,e=s.enemies[0]
   let lines=0,pulses=0
   for(let i=0;i<122;i++){
    tick(s,{fire:true,aim:e,skill:i===90,x:i>36&&i<47?1:0})
    if(i%(60/hz)===0){
     take.paint(1/hz)
     lines=Math.max(stage.radiance.count,lines)
     if(s.kick7)pulses++
    }
   }
   return {gun,factor,hz,lines,pulses,physics:[s.t,s.shots,s.dealt,s.hits,s.p.x,s.p.energy,s.p.charge,e.hp,s.enemies.length]}
  },gun,factor,hz)
  console.log('FRAME',JSON.stringify(row));rows.push(row)
  assert.ok(row.pulses>0&&row.lines>0)
  if(factor===1)assert.deepEqual(row.physics,rows.at(-2).physics)
 }
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'})
 await js('qa.g.sim.buffer.fire=999;window.dispatchEvent(new Event("blur"))')
 assert.deepEqual(await js('[qa.g.page,Object.keys(qa.g.sim.buffer),qa.input().skill]'),['pause',[],false])
 console.log('PASS blur clears tap and pending action')
}finally{await close()}
