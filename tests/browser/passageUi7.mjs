// The fade between lift decks is full-bleed, the HUD is letterboxed.
// Probe both with the desktop CSS as shipped, including an ultrawide view.
import {go,close,size} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await go('?qa')
 const info=await evaluate(setupControlled)
 const rows=[]
 for(const [w,h,dpr]of [[1470,840,2],[960,600,1],[1440,810,1],[1920,1080,1.5],[2280,980,1],[1024,768,1]]){
  await size(w,h,dpr)
  const data=await evaluate(async()=>{
   await take.startRoom({role:'vanguard',weapon:'blade',sector:0,kind:'battle',seed:'ВЕГА-1',node:{id:'0-0',kind:'battle',depth:0,task:'clear'}})
   const {s}=take
   const gap=()=>[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight,scrollX,scrollY]
   const read=o=>{const r=o.getBoundingClientRect();return [r.left,r.top,innerWidth-r.right,innerHeight-r.bottom].map(v=>+v.toFixed(2))}
   const over=()=>[...document.querySelectorAll('body *')].filter(o=>read(o).some(t=>t < -1)).map(o=>[o.id||o.className?.baseVal||o.getAttribute('class')||o.tagName,...read(o)]).slice(0,5)
   const inspect=()=>{
    const el=document.querySelector('#transit')
    const result={opacity:getComputedStyle(el).opacity,box:read(el),gap:gap(),over:over()}
    const prev=el.hidden
    try{el.hidden=true;result.without=gap()}finally{el.hidden=prev}
    return result
   }
   await take.settle(2)
   const idle=inspect()
   s.leaving=.13;take.paint()
   const fade=inspect()
   s.leaving=0;take.paint()
   return {size:[innerWidth,innerHeight,devicePixelRatio],idle,fade,restored:inspect()}
  })
  console.log('VIEW',JSON.stringify(data))
  assert.deepEqual(data.size,[w,h,dpr])
  assert.equal(+data.idle.opacity,0)
  assert.equal(+data.fade.opacity,.5)
  assert.ok(data.fade.box.every(n=>n<1))
  assert.equal(+data.restored.opacity,0)
  rows.push(data)
 }
 if(info.version==='8.0')for(const r of rows){
  for(const s of [r.idle,r.fade,r.restored])assert.ok(s.gap.every(n=>n<=1),JSON.stringify(r))
 }
 console.log('PASS',info.version,'fade and HUD',rows.length)
}finally{await close()}
