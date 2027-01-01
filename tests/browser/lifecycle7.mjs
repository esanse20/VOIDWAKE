// Foreground changes and page destruction in a single throwaway profile.
// Only the two target IDs allocated by this test are ever used.
import {go,close,js,send,quietTab,wait,relaunch} from './chrome.mjs'
import {click,at,page} from './actions5.mjs'
import assert from 'node:assert/strict'
const disk="localStorage.getItem('voidwake.rift.3d.v9')"
const base="JSON.stringify(Object.entries(localStorage).sort(([a],[b])=>a.localeCompare(b)))"
async function until(test,label){
 const stop=Date.now()+10000
 while(Date.now()<stop){if(await test())return;await wait(45)}
 throw Error(label)
}
try{
 await go('?qa')
 const home=(await send('Target.getTargetInfo')).targetInfo.targetId
 const url=await js('location.href')
 await send('Page.navigate',{url:'about:blank'})
 await until(async()=>await js('location.href')==='about:blank','Cannot clear the first test tab')
 const {targetId}=await send('Target.createTarget',{url:'about:blank',background:true})
 assert.ok(home&&targetId&&home!==targetId)
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
 assert.ok(sessionId)
 const game=code=>js(code,sessionId)
 const act=async id=>{
  const result=await game(`(()=>{
   const el=document.querySelector('[data-a="${id}"]:not(:disabled)')
   if(!el)return false
   el.click();return true
  })()`)
  assert.ok(result,id)
 }
 for(const channel of ['Runtime.enable','Page.enable','Log.enable'])await send(channel,{},sessionId)
 await quietTab(sessionId)
 await send('Target.activateTarget',{targetId})
 await send('Page.navigate',{url},sessionId)
 await until(()=>game('!!window.qa && qa.g.page==="home" && document.hasFocus()'),'Cannot foreground the game')
 assert.equal(await game(disk),null)
 await act('new')
 await game('qa.g.c.seed="ВОЗВРАТ-11"')
 await act('start')
 await act('enter')
 await until(()=>game('qa.g.page==="battle" && qa.g.sim.t>.25'),'Entry')
 const saved=await game(base),primary=await game(disk)
 assert.equal(JSON.parse(primary).run.stage,'battle')
 for(const code of ['KeyW','KeyF']){
  const key=code.at(-1)
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:key.toLowerCase(),code,windowsVirtualKeyCode:key.charCodeAt(0)},sessionId)
 }
 await until(()=>game('qa.g.sim.shots>0 || qa.g.sim.stats?.shots>0 || qa.g.sim.p.attack>0'),'Attack')
 assert.equal(await game('testOutputGain(qa.bus.ctx)'),0)
 await send('Target.activateTarget',{targetId:home})
 await until(()=>game('qa.g.page==="pause"&&!document.hasFocus()'),'No pause on real tab switch')
 const snapshot='JSON.stringify([qa.g.sim.t,qa.g.sim.p.x,qa.g.sim.p.z,qa.g.sim.p.hp,qa.g.sim.shots,qa.g.sim.timers])'
 const paused=await game(snapshot)
 await wait(555)
 assert.equal(await game(snapshot),paused)
 await send('Target.activateTarget',{targetId})
 await until(()=>game('document.hasFocus()&&document.visibilityState==="visible"'),'Focus')
 assert.equal(await game(snapshot),paused)
 assert.ok(await game('(()=>{const i=qa.input();return !i.fire&&!i.x&&!i.z&&!i.dash&&!Object.keys(qa.g.sim.buffer).length})()'))
 assert.equal(await game(base),saved)
 console.log('PASS Chrome blur, stopped simulation, released movement and attack, checkpoint untouched')
 await act('resumeBattle')
 await until(()=>game('qa.g.sim.t>'+JSON.parse(paused)[0]+'+.32'),'No resume')
 assert.equal(await game(base),saved)
 assert.ok((await send('Target.closeTarget',{targetId})).success)
 await until(async()=>!(await send('Target.getTargets')).targetInfos.some(q=>q.targetId===targetId),'Game tab did not close')
 await go('?qa')
 assert.equal(await js(base),saved)
 await click('resume');await page('battle')
 assert.equal(await js('qa.g.r.seed'),'ВОЗВРАТ-11')
 assert.equal(await js('qa.g.sim.shots'),0)
 assert.equal(await js(disk),primary)
 console.log('PASS active page closed, room replayed from the saved entrance without extra costs')
 await relaunch();await go('?qa')
 assert.equal(await js(base),saved)
 await click('resume');await page('battle')
 assert.equal(await js(disk),primary)
 assert.equal(await js('testOutputGain(qa.bus.ctx)'),0)
 console.log('PASS fresh Chrome process, preserved all slots and muted output')
}finally{await close()}
