// Follow explicit WebGL allocations while repeatedly replacing the exhibit.
// The counter uses weak references. A difference is a prompt to investigate
// caches or missing disposal, not a byte estimate of driver memory.
import {go,js,send,close,wait} from './chrome.mjs'
import assert from 'node:assert/strict'
function countObjects(){
 if(!location.pathname.startsWith('/studio/'))return
 const totals={},api=WebGL2RenderingContext.prototype
 for(const kind of ['Buffer','Texture','Program','VertexArray','Renderbuffer','Framebuffer']){
  const create='create'+kind,free='delete'+kind
  const add=api[create],remove=api[free]
  const seen=new WeakSet()
  const v=totals[kind]={made:0,freed:0,peak:0,inUse:0}
  api[create]=function(...args){
   const value=add.apply(this,args)
   if(value){
    seen.add(value)
    v.inUse=++v.made-v.freed
    v.peak=Math.max(v.peak,v.inUse)
   }
   return value
  }
  api[free]=function(item){
   if(item&&seen.delete(item))v.inUse=v.made-++v.freed
   return remove.call(this,item)
  }
 }
 Object.defineProperty(window,'gpuCounters',{value:()=>structuredClone(totals)})
}
async function inspect(){
 const $=n=>document.getElementById(n)
 const names=['crew','arms','beasts','boss','parts','signs','fx','decks']
 const gl=$('plate').getContext('webgl2')
 const tick=()=>new Promise(ok=>requestAnimationFrame(ok))
 const validate=async id=>{
  await tick();await tick()
  const err=gl.getError()
  if(err||gl.isContextLost()||!$('error').hidden||!$('stats').textContent)throw Error('Studio '+id+' / '+err)
 }
 const show=k=>document.querySelector('[data-group="'+k+'"]').click()
 const counts={}
 for(const name of names){
  show(name)
  const list=[...$('shelf').querySelectorAll('button')]
  for(const button of list){
   button.click()
   $('frameSlide').value='24'
   $('frameSlide').dispatchEvent(new Event('input',{bubbles:true}))
   await validate(button.dataset.item)
  }
  counts[name]={items:list.length,resources:gpuCounters()}
 }
 show('crew')
 await validate('return')
 await new Promise(ok=>setTimeout(ok,350))
 await validate('idle')
 if(!location.hash.startsWith('#crew/vanguard'))throw Error('Did not return to first suit')
 return {counts,idle:gpuCounters()}
}
try{
 await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+countObjects.toString()+')()'})
 const before=await js('JSON.stringify(localStorage)')
 await go('studio/#crew/vanguard')
 await js("if(document.querySelector('#run').title==='Пауза')document.querySelector('#run').click()")
 await wait(350)
 const rows=[]
 for(let round=0;round<4;round++){
  const result=await js('('+inspect.toString()+')()')
  await send('HeapProfiler.collectGarbage')
  const mem=await send('Runtime.getHeapUsage')
  const dom=await send('Memory.getDOMCounters')
  const n=Object.values(result.counts).reduce((a,c)=>a+c.items,0)
  assert.equal(n,202) // 192 from 5.0 plus four suits, four resonances and two HUD icons
  const record={round:round+1,n,heapMiB:+(mem.usedSize/1048576).toFixed(2),nodes:dom.nodes,listeners:dom.jsEventListeners,...result}
  rows.push(record)
  console.log(JSON.stringify(record))
 }
 assert.equal(await js('JSON.stringify(localStorage)'),before)
 const changes=Object.fromEntries(Object.keys(rows[0].idle).map(k=>[k,rows[3].idle[k].inUse-rows[1].idle[k].inUse]))
 console.log(JSON.stringify({changes,checked:rows.reduce((n,r)=>n+r.n,0)}))
 assert.ok(Object.values(changes).every(delta=>delta<=2),'Inspect unreleased studio resources')
 console.log('PASS repeated catalog switch and return, idle counters stable')
}finally{await close()}
