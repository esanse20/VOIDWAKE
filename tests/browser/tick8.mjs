// Control: measure rAF in a completely blank document with no game loop.
import {send,js,size,close,wait} from './chrome.mjs'
import assert from 'node:assert/strict'
try{
 await size(1470,840,2)
 await send('Page.navigate',{url:'about:blank'})
 await wait(240)
 const result=await js(`(async()=>{
  const next=()=>new Promise(r=>requestAnimationFrame(r))
  for(let i=0;i<5;i++)await next()
  let t=await next(),read=[]
  for(let i=0;i<90;i++){const u=await next();read.push(Math.round(1000*(u-t))/1000);t=u}
  return {page:location.href,visible:document.visibilityState,read}
 })()`)
 assert.equal(result.page,'about:blank')
 assert.equal(result.visible,'visible')
 console.log('CONTROL',JSON.stringify(result))
}finally{await close()}
