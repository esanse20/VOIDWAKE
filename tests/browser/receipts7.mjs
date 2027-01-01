// Chrome quota7 covers a real quota failure on import. Here we inject
// one failure on the primary key *after* a purchase, keeping all other
// writes, storage handlers and the user's retry path in the browser.
import {go,close,size,send,js,shot} from './chrome.mjs'
import {click,evaluate,page,at} from './actions5.mjs'
import assert from 'node:assert/strict'
const status=async(name,expected,volatile=false)=>{
 const data=await evaluate(async()=>{
   await document.fonts.ready
   await Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{})))
   const q=document.querySelector('#toast'),box=q.getBoundingClientRect()
   const over=[]
   for(const e of document.querySelectorAll('header>div:first-child,.money,footer,button')){
    const b=e.getBoundingClientRect()
    if(b.width&&b.height&&Math.min(b.right,box.right)>Math.max(b.left,box.left)
       &&Math.min(b.bottom,box.bottom)>Math.max(b.top,box.top))over.push(e.dataset.a||e.className||e.tagName)
   }
   return {page:qa.g.page,visible:q.classList.contains('visible'),message:q.textContent,
    over,ink:getComputedStyle(q).color,clipped:q.scrollWidth>q.clientWidth+1||q.scrollHeight>q.clientHeight+1,
    volatile:document.querySelector('#game').hasAttribute('data-volatile'),live:q.getAttribute('role')}
 })
 console.log('NOTICE',name,JSON.stringify(data))
 await shot(name+'.png')
 assert.ok(data.visible&&!data.clipped)
 assert.equal(data.volatile,volatile)
 assert.equal(data.ink,volatile?'rgb(255, 192, 120)':'rgb(229, 255, 252)')
 assert.match(data.message,expected)
 if(data.page==='supply')assert.deepEqual(data.over,[])
 assert.equal(data.live,'status')
}
try{
 await size(1152,720,2);await go('?qa')
 await click('new');await click('start');await page('map')
 await evaluate(async()=>{
  const {key,bak,parse}=await import('./src/save.js')
  const original=Storage.prototype.setItem
  window.point7={key,bak,parse,original,refused:0}
  window.current7=()=>[key,bak].map(k=>localStorage.getItem(k))
  window.refuse7=()=>{
   Storage.prototype.setItem=function(k,v){
    if(k===key&&this===localStorage){
     point7.refused++
     throw new DOMException('Full','QuotaExceededError')
    }
    return original.call(this,k,v)
   }
  }
  window.restore7=()=>{Storage.prototype.setItem=original}
  Object.assign(qa.g.r,{credits:2350,parts:35,hp:58})
  qa.render()
 })
 await click('supplies');await click('provision:tune')
 await status('workbench',/Оружие/)
 const before=await js('current7()')
 assert.ok(before.every(Boolean))
 await js('refuse7()')
 await click('provision:report')
 await status('full',/Не удалось записать/,true)
 assert.deepEqual(await js('current7()'),before)
 assert.deepEqual(await js('[point7.refused,qa.g.r.sent,qa.g.r.research]'),[1,true,6])
 await click('back');await page('map')
 assert.ok(await js('document.querySelector("#toast.visible")?.textContent.includes("записать")'))
 await click('supplies');await page('supply')
 await js('restore7()')
 await size(960,600)
 await click('provision:aid')
 await status('retry',/Полевой ремонт/)
 const disk=await js('current7()')
 assert.equal(disk[1],before[0])
 assert.ok(await js('point7.parse(current7()[0]).run.research===6&&JSON.stringify(qa.g.v)===current7()[0]'))
 await send('Page.reload',{ignoreCache:true});await at('window.qa&&qa.g.page==="home"')
 await click('resume');await page('map')
 assert.deepEqual(await js('[qa.g.r.research,qa.g.r.sent,qa.g.r.hp]'),[6,true,106])
 await click('supplies')
 assert.equal(await js('document.querySelector(\'[data-a="provision:report"]\').disabled'),true)
 // An out-of-date page must not overwrite the other tab's local copy.
 await evaluate(async()=>{
  const {key}=await import('./src/save.js')
  const other=JSON.parse(localStorage.getItem(key))
  other.settings.numbers=!other.settings.numbers
  localStorage.setItem(key,JSON.stringify(other))
 })
 const external=await js('localStorage.getItem("voidwake.rift.3d.v9")')
 await click('provision:grid')
 await status('other-tab',/изменён в другой вкладке/,true)
 assert.equal(await js('localStorage.getItem("voidwake.rift.3d.v9")'),external)
 console.log('PASS supply notice bounds, failed sale write, retry, reload, stale tab')
}finally{await close()}
