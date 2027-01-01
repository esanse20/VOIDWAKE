import {size,go,close,js,send,wait} from './chrome.mjs'
import {evaluate,at,click} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1440,810);await go('report.html')
 for(let i=1;i<=5;i++){
  await click('_nav button:nth-child('+i+')')
  const row=await evaluate(async()=>{
   await Promise.all([...document.images].map(x=>x.decode()))
   return [...document.querySelectorAll('figure img')].map(x=>[x.naturalWidth,x.naturalHeight])
  })
  console.log('Pair',i,row)
  assert.deepEqual(row,[[1600,900],[1600,900]])
 }
 const r=await js('document.querySelector("figure").getBoundingClientRect().toJSON()')
 for(const [type,buttons] of [['mousePressed',1],['mouseReleased',0]])await send('Input.dispatchMouseEvent',{type,buttons,button:'left',clickCount:1,x:r.left+.26*r.width,y:r.top+10})
 assert.equal(await js('document.querySelector("#pos").value'),'26')
 await size(390,768);assert.ok(await js('document.documentElement.scrollWidth===390'))
 await size(1440,810);await go('')
 await at('!document.querySelector("#wake9")&&!!document.querySelector("[data-a=new]")')
 assert.ok(await js('performance.getEntriesByType("resource").some(r=>r.name.endsWith("/assets/art/dock9.webp")&&r.decodedBodySize>100000)'))
 console.log('Dock preload, active menu, pointer drag and comparison files')
}finally{await close()}
