// Estimate the browser's delivery of animation frames without game simulation.
// Run alongside an FPS comparison if fast and heavy scenes have the same ceiling.
import {go,send,close,js,wait} from './chrome.mjs'
import assert from 'node:assert/strict'
async function sample(page){
 const stats=await js(`(async()=>{
  const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const first=await tick(),start=performance.now(),dt=[]
  let last=first
  do{
   const next=await tick()
   dt.push(next-last)
   last=next
  }while(last-first<3000)
  const wall=performance.now()-start
  dt.sort((a,b)=>a-b)
  const digit=v=>Math.round(v*100)/100
  const p=q=>digit(dt[Math.ceil(q*dt.length)-1])
  return {blank:location.href==='about:blank',visibility:document.visibilityState,
    elements:document.body.childElementCount,frames:dt.length,wall:digit(wall),fps:digit(1000*dt.length/wall),
    p05:p(.05),median:p(.5),p95:p(.95),max:p(1)}
 })()`)
 assert.equal(stats.blank,page==='blank')
 assert.equal(stats.visibility,'visible')
 if(stats.blank)assert.equal(stats.elements,0)
 assert.ok(stats.wall>2900&&stats.frames>0)
 console.log(JSON.stringify({page,...stats}))
}
try{
 await sample('menu')
 await send('Page.navigate',{url:'about:blank'})
 await wait(340)
 await sample('blank')
 await go()
 await sample('menu-repeat')
}finally{await close()}
