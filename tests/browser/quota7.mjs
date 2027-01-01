// Reach Chrome's real localStorage capacity in a disposable profile only.
// Leave room for migration and backup, then fail the primary write.
import {go,close,js,send,relaunch} from './chrome.mjs'
import {click,evaluate,page} from './actions5.mjs'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=fileURLToPath(new URL('../fixtures/pilot5.json',import.meta.url))
const text=readFileSync(file,'utf8')
const main='voidwake.rift.3d.v9',bak=main+'.previous',legacy=main+'.before-v5'
const slots=()=>evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[main,bak,legacy])
try{
 await go('?qa')
 assert.deepEqual(await slots(),[null,null,null])
 await click('settings');await click('flag:auto');await click('flag:numbers')
 const prior=await slots()
 assert.ok(prior[0]&&prior[1]&&prior[0]!==prior[1]&&prior[2]===null)
 const doc=await send('DOM.getDocument')
 const input=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#file'})
 await send('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[file]});await page('replace')
 const pressure=await evaluate((raw,legacy)=>{
  const test='voidwake.test.pad'
  if(localStorage.getItem(test)!==null||localStorage.length!==2)throw Error('Requires empty QA profile')
  localStorage.setItem(legacy,raw)
  const put=n=>{
    try{localStorage.setItem(test,'Ж'.repeat(n));return true}
    catch(e){if(e.name!=='QuotaExceededError')throw e;return false}
  }
  let lo=0,hi=8*1024*1024
  if(put(hi))throw Error('Unexpectedly large quota')
  while(hi-lo>4096){
   const mid=(lo+hi)>>1
   if(put(mid))lo=mid;else hi=mid
  }
  if(lo<100000||!put(lo-2048))throw Error('Unavailable storage')
  localStorage.removeItem(legacy)
  // Instrument actual writes without fabricating a single response.
  window.saves7=[]
  const set=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){
    try{const result=set.call(this,k,v);saves7.push([k,'ok']);return result}
    catch(e){saves7.push([k,e.name]);throw e}
  }
  return lo-2048
 },text,legacy)
 await click('install');await page('home')
 const result=await js('[saves7,document.querySelector("#game").hasAttribute("data-volatile"),qa.g.v.total,qa.g.v.data]')
 console.log('LIMIT',pressure,JSON.stringify(result))
 assert.deepEqual(result[0].slice(0,3),[[legacy,'ok'],[bak,'ok'],[main,'QuotaExceededError']])
 assert.ok(result[1]&&result[2]===JSON.parse(text).total&&result[3]===JSON.parse(text).data)
 assert.deepEqual(await slots(),prior)
 await js("localStorage.removeItem('voidwake.test.pad')")
 await click('settings');await click('flag:auto')
 const saved=await slots()
 assert.equal(saved[1],prior[0]);assert.equal(saved[2],text)
 assert.equal(JSON.parse(saved[0]).total,JSON.parse(text).total)
 assert.ok(await js('!document.querySelector("#game").hasAttribute("data-volatile")'))
 await relaunch();await go('?qa')
 assert.deepEqual(await slots(),saved)
 assert.deepEqual(await js('qa.g.v'),JSON.parse(saved[0]))
 console.log('PASS real quota refusal after migration and rotation, all old strings, retry, cold process')
}finally{await close()}
