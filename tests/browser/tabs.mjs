// Two real tabs in the same disposable Chrome profile. The main tab stays
// foreground. Make changes by clicking controls and checking the resulting slots.
import assert from 'node:assert/strict'
import {js,send,close,go,size,wait,shot,quietTab} from './chrome.mjs'
import {mkdirSync,readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
const disk=`localStorage.getItem('voidwake.rift.3d.v9')`
const copies=`JSON.stringify(Object.entries(localStorage).sort(([a],[b])=>a.localeCompare(b)))`
async function until(condition,message){
 const end=Date.now()+8500
 while(Date.now()<end){
  if(await condition()){console.log('PASS',message);return}
  await wait(60)
 }
 throw Error('Timed out '+message)
}
const action=(client,id)=>client(`(()=>{
 const b=document.querySelector('[data-a="${id}"]:not(:disabled)')
 if(!b)throw Error('Missing ${id} on '+qa.g.page)
 b.click()
 return qa.g.page
})()`)
try{
 await size(1280,720)
 await go('?qa')
 const url=await js('location.href')
 const {targetId}=await send('Target.createTarget',{url:'about:blank',background:true})
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
 assert.ok(sessionId)
 const other=e=>js(e,sessionId)
 await send('Runtime.enable',{},sessionId)
 await send('Page.enable',{},sessionId)
 await send('Log.enable',{},sessionId)
 await quietTab(sessionId)
 await send('Page.navigate',{url},sessionId)
 await until(()=>other('!!window.qa && qa.g.page==="home"'),'second tab ready')
 assert.equal(await js(disk),null)
 await action(other,'new')
 await other(`qa.g.c.seed='БОРТ-7'`)
 await action(other,'start')
 await until(()=>js(`qa.g.r?.seed==='БОРТ-7'&&!!document.querySelector('[data-a="resume"]')`),'idle title receives new checkpoint')
 assert.equal(await action(js,'resume'),'map')
 await action(js,'back')
 if(await js('qa.g.page!=="home"'))await js("qa.go('home')")
 await action(js,'settings')
 await action(js,'reset')
 assert.equal(await js('qa.g.page'),'reset')
 await action(other,'enter')
 await until(()=>js('qa.g.conflict&&document.getElementById("game").hasAttribute("data-volatile")'),'active tab keeps its local checkpoint')
 const newer=await other(copies)
 const run=JSON.parse(await other(disk)).run
 assert.equal(run.stage,'battle')
 assert.equal(await js('qa.g.r.stage'),'map')
 // The old destructive confirmation was already open when the other tab moved.
 await action(js,'wipe')
 assert.equal(await js(copies),newer)
 assert.equal(await js('qa.g.page'),'reset')
 await action(js,'back')
 assert.equal(await js('qa.g.page'),'settings')
 await action(js,'flag:hold')
 await action(js,'flag:auto')
 assert.equal(await other(copies),newer)
 assert.ok(await js(`(()=>{
   const el=document.querySelector('footer .inMemory')
   return el.offsetWidth>0&&el.textContent.includes('вкладка')&&
    document.querySelector('[data-a="reset"]').disabled&&document.querySelector('[data-a="import"]').disabled&&
    !document.querySelector('[data-a="export"]').disabled
 })()`))
 console.log('PASS pending wipe, toggles, import, primary and backup')
 await wait(290)
 assert.ok(await js(`(()=>{
   const box=document.getElementById('toast').getBoundingClientRect()
   const targets=document.querySelectorAll('button,h1,.keys,.range')
   return ![...targets].some(q=>{
    const r=q.getBoundingClientRect()
    return r.left<box.right&&r.right>box.left&&r.top<box.bottom&&r.bottom>box.top
   })
 })()`))
 console.log('PASS conflict message leaves settings controls unobstructed')
 await shot('conflict.png')
 const dir=resolve('./export')
 mkdirSync(dir)
 await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir})
 await action(js,'export')
 await until(()=>readdirSync(dir).some(f=>f.endsWith('.json')),'export from stale tab is available')
 const raw=readFileSync(resolve(dir,readdirSync(dir).find(f=>f.endsWith('.json'))),'utf8')
 const local=JSON.parse(raw)
 assert.ok(local.settings.hold&&local.settings.auto&&local.run.stage==='map')
 assert.deepEqual(local,await js('qa.g.v'))
 assert.equal(await js(copies),newer)
 await action(js,'back')
 assert.ok(await js('!!document.querySelector(".homeFoot .inMemory").offsetWidth'))
 await go('?qa')
 assert.equal(await js('!!qa.g.conflict'),false)
 assert.deepEqual(await js('qa.g.r'),run)
 assert.equal(await js(copies),newer)
 console.log('PASS local export, disk unchanged and reload of newer battle')
 await send('Target.closeTarget',{targetId})
 // Simulate a change before a storage event reaches the handler.
 await action(js,'settings');await action(js,'reset')
 const safe=await js(`(()=>{
  const v=JSON.parse(${disk});v.data+=7
  localStorage.setItem('voidwake.rift.3d.v9',JSON.stringify(v))
  const before=${copies}
  document.querySelector('[data-a="wipe"]').click()
  return qa.g.conflict&&${copies}===before
 })()`)
 assert.ok(safe)
 console.log('PASS comparison runs before clearing a slot, without an event')
}finally{await close()}
