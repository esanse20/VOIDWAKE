// One continuous, real-time sample to the next safe checkpoint. Only ordinary
// browser inputs. A rehearsal stops after reaching the second map.
// Both edition folders can use this same driver, via VOIDWAKE3D_PORT.
import {go,js,send,size,wait,close,shot} from './chrome.mjs'
import {click,tap,at,page,evaluate} from './actions5.mjs'
import {installTrace} from './frameLog7.mjs'
import {pilotAt60} from './helmsman7.mjs'
import {holdPosition} from '../threshold7.js'
import {appendFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const trial=process.argv.includes('--trial'),switchTab=process.argv.includes('--visibility')
assert.ok(!switchTab||trial,'visibility drill is only valid during a rehearsal')
let checks=0,cover=null
const limit=Number(process.argv[2]||1800)
const path='soak91.jsonl',crew=[['vanguard','ЛАБ-1'],['sniper','ЛАБ-2'],['vanguard','ЛАБ-1'],['sniper','ЛАБ-2']]
const keys=new Set()
function write(name,record,print=true){
 appendFileSync(path,JSON.stringify({name,...record})+'\n')
 if(print)console.log(name,JSON.stringify(record))
}
const key=(code,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code==='Space'?' ':code.replace('Key','')})
const move=async codes=>{
 for(const k of [...keys])if(!codes.includes(k)){await key(k,false);keys.delete(k)}
 for(const k of codes)if(!keys.has(k)){await key(k,true);keys.add(k)}
}
const heap=async (label)=>{
 const pre=await send('Runtime.getHeapUsage')
 const start=performance.now()
 await send('HeapProfiler.collectGarbage')
 const gcWaitMs=+(performance.now()-start).toFixed(2)
 const mem=await send('Runtime.getHeapUsage'),d=await send('Memory.getDOMCounters')
 write('heap',{label,pre:pre.usedSize,gcWaitMs,heap:mem.usedSize,buffers:mem.backingStorageSize,nodes:d.nodes,listeners:d.jsEventListeners})
}
const record=async(final=false)=>{
 const data=await js('trace7.take('+final+')')
 if(data.silent===false||data.samples.some(q=>q.hidden))throw Error('output or visibility')
 write('frames',data,false)
 return {elapsed:Math.round(data.elapsed/1000),frames:data.drawn,gaps:data.slow.filter(d=>d.game&&d.duration>50).length}
}
async function recover(slot){
 const start=performance.now()
 const proof=await evaluate(async slot=>{
  const {g,stage}=qa,s=g.sim,store=localStorage.getItem(slot),gl=stage.gl.getContext(),reset=gl.getExtension('WEBGL_lose_context')
  if(!reset)throw Error('WEBGL_lose_context missing')
  const event=(type,trigger)=>new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error(type)),12000)
    stage.canvas.addEventListener(type,()=>{clearTimeout(t);resolve(performance.now())},{once:true})
    trigger()
  })
  const before=performance.now()
  const then=await event('webglcontextlost',()=>reset.loseContext())
  const frozen=()=>JSON.stringify([s.p.x,s.p.z,s.p.hp,s.shots,s.t,s.run.cleared])
  const state=frozen(),paused=g.page==='pause'&&gl.isContextLost()
  await new Promise(resolve=>setTimeout(resolve,220))
  const restored=await event('webglcontextrestored',()=>reset.restoreContext())
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  return {paused,recovered:!gl.isContextLost()&&s===g.sim&&g.page==='pause'&&state===frozen()&&localStorage.getItem(slot)===store,
    lostAfter:then-before,restoredAfter:restored-then,t:s.t}
 },slot)
 assert.ok(proof.paused&&proof.recovered,JSON.stringify(proof))
 await click('resumeBattle',140)
 await page('battle')
 await at('qa.g.sim.t>'+proof.t)
 write('recovery',{...proof,ms:performance.now()-start})
}
const start=performance.now()
let count=0,time=0,done=0,loss=false,stops=0,actions=0,doors=0,finished=0
try{
 await size(1470,840,2);await go('?qa')
 const testWindow=(await send('Target.getTargetInfo')).targetInfo.targetId
 await send('Target.activateTarget',{targetId:testWindow})
 await at('!document.hidden&&document.hasFocus()')
 await click('settings');await click('flag:auto');await click('back')
 assert.deepEqual(await js('[qa.g.v.total,qa.g.v.settings.auto,qa.stage.quality,devicePixelRatio]'),[0,true,1,2])
 const slot=await js('('+pilotAt60.toString()+')('+holdPosition.toString()+')')
 write('begin',{date:new Date().toISOString(),trial,slot,limit,...await evaluate(installTrace)})
 // A native focus loss may occur in the unattended Chrome process. Keep
 // the entire time series. Only resume a verified focus pause, never skip
 // a hidden tab, a renderer failure, or an unexplained in-game pause.
 await evaluate(()=>{
  window.focusEvents7=[]
  for(const name of ['blur','focus','visibilitychange','webglcontextlost','webglcontextrestored','pagehide']){
   const receiver=name==='visibilitychange'?document:name.startsWith('webgl')?qa.stage.canvas:window
   receiver.addEventListener(name,event=>{
    if(event.target!==receiver)return // exclude button/field blur inside the test page
    focusEvents7.push({name,hidden:document.hidden,at:performance.now(),focus:document.hasFocus(),t:qa.g.sim?.t,page:qa.g.page})
   },true)
  }
 })
 await heap('initial')
 session: while(time<limit||stops<12){
  if(count>5||time>3600)throw Error('Too many retries')
  const [role,seed]=crew[count%crew.length]
  await click('new');await click('role:'+role);await click('_#seed')
  await send('Input.insertText',{text:seed});await click('start')
  assert.equal(await js('qa.g.r.seed'),seed)
  count++;write('flight',{count,role,seed,time})
  let last,loops=0,entered=0,seq=0
  for(;;){
   const o=await js('dive7()')
   if(o.page==='battle'){
    if(!last){entered=performance.now();loops=0}
    assert.ok(!o.lost)
    if(performance.now()-entered>180000)throw Error('Timed out '+JSON.stringify(o))
    if(++loops%1000===0)console.log('progress',JSON.stringify(o))
    if(switchTab&&!cover&&last&&o.t>.45){
     // Only affect the two targets owned by this disposable Chrome.
     cover=(await send('Target.createTarget',{url:'about:blank',background:true})).targetId
     assert.ok(cover&&testWindow!==cover)
     await send('Target.activateTarget',{targetId:cover})
     await at('document.hidden&&qa.g.page==="pause"')
     continue
    }
    if(trial&&!loss&&o.safe&&o.t>1){
     await move([]);await recover(slot);loss=true;continue
    }
    await move(o.keys)
    for(const k of o.tap){await key(k,true);await key(k,false)}
    last=o;actions++
    await wait(36)
    continue
   }
   if(o.page==='pause'&&last){
    const focus=await evaluate(()=>({events:focusEvents7.splice(0),time:qa.g.sim.t,at:performance.now(),hidden:document.hidden,lost:qa.stage.gl.getContext().isContextLost()}))
    write('focusPause',focus)
    const reason=focus.events.findLast(e=>e.t===focus.time&&focus.at-e.at<2000&&
     (e.page==='battle'||e.page==='pause')&&(e.name==='blur'&&!e.focus||e.name==='visibilitychange'&&e.hidden))
    assert.ok(reason&&!focus.lost,'unexplained pause')
    const before=await js('probeSave()')
    assert.ok(before.ok&&!before.volatile)
    // Keep every real frame including the interruption. Never emulate
    // visibility, focus, game time or input by replacing browser APIs.
    if(focus.hidden||!await js('document.hasFocus()'))await send('Target.activateTarget',{targetId:testWindow})
    await at('!document.hidden&&document.hasFocus()&&qa.g.page==="pause"')
    if(switchTab&&checks===0){
     assert.ok(cover&&focus.hidden)
     assert.ok((await send('Target.closeTarget',{targetId:cover})).success)
    }
    await move([])
    assert.deepEqual(await js('probeSave()'),before)
    assert.equal(await js('qa.g.sim.t'),focus.time)
    const shown=await js('performance.now()')
    write('focusReturn',{checks:++checks,at:shown,pausedForMs:shown-reason.at,why:reason.name})
    await click('resumeBattle',140);await page('battle')
    await at('qa.g.sim.t>'+focus.time);continue
   }
   if(last){
    await move([]);stops++;seq=0;doors+=last.doors
    const saved=await js('probeSave()')
    if(!saved.ok||saved.volatile||!saved.length)throw Error('checkpoint '+JSON.stringify(saved))
    const {tap,keys,pos,...data}=last
    const block=await record()
    write('room',{count,stops,...data,...block,after:o.page,slot:saved.length})
    if(stops%4===0||stops===1)await heap('after '+count+'/'+last.at)
    time=(performance.now()-start)*.001
    if(time>=limit&&stops>=12&&doors>=8){await heap('final');break session}
    last=null
   }
   if(o.page==='report'){
    assert.equal(o.slots.total,count);assert.ok(o.slots.ok&&o.slots.history===count)
    if(o.win){assert.equal(o.cleared,40);assert.equal(o.bosses,5);finished++}
    done+=o.cleared
    write('report',{count,...o})
    await click('home');await page('home')
    await heap('menu '+count)
    break
   }
   if(trial&&stops&&o.page==='map')break
   assert.ok(++seq<32&&o.actions?.length,'unexpected page '+JSON.stringify(o))
   for(const action of o.actions)await click(action,70)
   if(o.page==='map')await page('battle')
  }
  time=(performance.now()-start)*.001
 }
 const focusLog=await js('focusEvents7.splice(0)')
 write('focusEvents',{events:focusLog})
 assert.ok(!focusLog.some(e=>e.hidden))
 await record(true)
 const summary=await js('trace7.summary()')
 write('end',{count,stops,doors,actions,cleared:done,win:finished,loss,seconds:time,...summary})
 if(switchTab)assert.ok(cover&&checks===1)
 assert.ok(doors>=8&&stops>=12&&summary.elapsed>=limit*1000)
 const data=await js('JSON.stringify(qa.g.v)')
 await go('?qa')
 assert.equal(await js('JSON.stringify(qa.g.v)')===data,true)
 console.log('PASS real clock, repeated doors, checkpoints and reload')
}catch(error){
 console.log('INTERRUPTED',count,stops,actions,String(error).slice(0,250))
 try{await record(true);await shot('interrupted.png')}catch{}
 throw error
}finally{await close()}
