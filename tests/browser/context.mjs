// Simulate tab-local hardware context loss through the standard WebGL
// extension. The test never changes the graphics settings of macOS or Chrome.
import {go,js,send,size,shot,wait,close} from './chrome.mjs'
import assert from 'node:assert/strict'
const probe=process.argv.includes('--probe')
const key=(code,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code})
const tap=async code=>{await key(code,true);await key(code,false)}
const state=()=>js('window.sampleLoss()')
const event=type=>js(`new Promise((resolve,reject)=>{
 const el=qa.stage.canvas,lost='${type}'==='lost',ctx=qa.stage.gl.getContext()
 if(lost)window.channel=ctx.getExtension('WEBGL_lose_context')
 const timer=setTimeout(()=>reject(Error('WebGL ${type} event timed out')),6500)
 el.addEventListener('webglcontext${type}',()=>{
  clearTimeout(timer)
  resolve(window.sampleLoss())
 },{once:true})
 if(lost)channel.loseContext()
 else channel.restoreContext()
})`)
function frozen(a,b){
 assert.equal(b.t,a.t)
 assert.equal(b.health,a.health)
 assert.deepEqual(b.pos,a.pos)
 assert.equal(b.shots,a.shots)
 assert.ok(b.saved&&b.same)
}
try{
 await size(1440,810,1)
 await go('?qa')
 await js(`(()=>{
   const {stage,g,command}=qa
   command('new')
   Object.assign(g.c,{seed:'ВЕГА-1',weapon:'rifle',role:'sniper'})
   command('start');command('node:0-0');command('enter')
   const s=g.sim,slot='voidwake.rift.3d.v9',raw=localStorage.getItem(slot)
   if(!s||!raw)throw Error('Missing battle or checkpoint')
   window.sampleLoss=()=>({
    page:g.page,t:g.sim.t,pos:[g.sim.p.x,g.sim.p.z],shots:g.sim.shots,health:g.sim.p.hp,
    same:g.sim===s,saved:localStorage.getItem(slot)===raw,lost:stage.gl.getContext().isContextLost(),
    paused:qa.bus.paused,warning:!!document.querySelector('#displayAlert:not([hidden])'),
    resume:!!document.querySelector('[data-a="resumeBattle"]:not(:disabled)')
   })
 })()`)
 await wait(1390)
 await key('KeyF',true);await wait(190)
 const start=await event('lost')
 await wait(610)
 const late=await state()
 console.log('loss',JSON.stringify({start,late}))
 if(!probe){
  assert.equal(late.page,'pause')
  assert.ok(late.lost&&late.warning&&late.paused&&!late.resume)
  frozen(start,late)
  await shot('lost.png')
  await tap('Escape')
  await tap('Enter')
  await wait(150)
  assert.equal((await state()).page,'pause')
  await js("qa.command('settings')")
  assert.equal(await js("!!document.querySelector('[data-a=export]:not(:disabled)')"),true)
  await js("qa.command('back')")
  await size(1312,867)
  frozen(start,await state())
 }
 const back=await event('restored')
 await wait(320)
 const after=await state()
 console.log('restore',JSON.stringify({back,after}))
 assert.ok(!after.lost&&after.saved&&after.same)
 if(!probe){
  frozen(start,after)
  assert.equal(after.page,'pause')
  assert.ok(after.resume&&after.paused&&!after.warning)
  await shot('restored.png')
  await tap('Escape')
  await wait(390)
  const playing=await state()
  console.log('resume',JSON.stringify(playing))
  assert.ok(playing.page==='battle'&&!playing.paused&&playing.saved&&playing.same&&playing.t>after.t)
  assert.equal(playing.shots,after.shots)
  assert.ok(await js("!document.querySelector('#toast.visible')"))
  assert.ok(await js('qa.stage.gl.info.render.calls>10'))
  await key('KeyF',false)
  await tap('KeyM')
  const map=await event('lost')
  assert.equal(map.page,'survey')
  await wait(350)
  await tap('KeyM')
  assert.equal((await state()).page,'pause')
  const again=await event('restored')
  frozen(map,again)
  assert.equal(again.page,'pause')
  await tap('Escape')
  await wait(330)
  assert.equal((await state()).page,'battle')
  await shot('playing.png')
  console.log('PASS two real WebGL interruptions, paused simulation, audio, resize, release of held input, map and checkpoint')
 }else console.log('PROBE clock delta',+(late.t-start.t).toFixed(3))
}finally{await close()}
