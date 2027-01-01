import {js,send,close,go,size} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const fixture=n=>JSON.parse(readFileSync(new URL('../fixtures/'+n+'.json',import.meta.url)))
const cases=[...fixture('figures7').map(p=>({...p,kind:'elite',n:p.tick,charge:0})),...fixture('storm7')]
function inspect(end){
 const {stage}=qa,s=take.s
 const hits=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
 const rect=(x,y,w,h)=>({left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2})
 const W=innerWidth,H=innerHeight,unit=Math.min(W/1440,H/810),pool=document.getElementById('numbers')
 let nearBar=0,nearVisor=0,overlap=0,popups=0,frames=0,bars=0,numbers=0,high=0,highSeen=0,max=0
 while(take.n<end&&!s.done){
  take.step();take.paint()
  const b=stage.barAnchors.map(a=>rect((1+a.x)*W/2,(1-a.y)*H/2,a.width*W/2,a.height*H/2))
  const p=stage.screen(s.p.x,s.p.z,1.52),visor=rect(p.x*W,p.y*H,39*unit,40*unit)
  const seen=[]
  for(const n of pool.children)if(!n.hidden&&+n.style.opacity>.16){
   const box=n.getBoundingClientRect()
   nearBar+=Number(b.some(v=>hits(box,v)))
   nearVisor+=Number(hits(box,visor))
   overlap+=Number(seen.some(v=>hits(box,v)))
   seen.push(box)
   if(!n.classList.contains('secondary'))highSeen++
   numbers++
  }
  for(const h of s.popups)if(h.amount>=1&&(h.until-s.t)*4.7>.16){
   const p=stage.screen(h.x,h.z,h.height)
   if(p.x<.025||p.x>.975||p.y<.068||p.y>.93)continue
   popups++
   if(h.crit||h.primary)high++
  }
  bars+=b.length;frames++
  max=Math.max(max,seen.length)
 }
 return {nearBar,nearVisor,overlap,popups,numbers,high,highSeen,bars,frames,max}
}
try{
 await size(1600,900)
 await go('?qa')
 await js('('+setupControlled.toString()+')()')
 const rows=[]
 for(const p of cases){
  await js('take.startRoom('+JSON.stringify(p)+')')
  await js('take.advance('+Math.max(p.n-104,0)+');take.advance('+(p.n-78)+',2)')
  const measure=stop=>js('('+inspect.toString()+')('+stop+')')
  const a=await measure(p.n)
  await js('take.settle()')
  const {data}=await send('Page.captureScreenshot',{format:'png'})
  writeFileSync(p.seed+'.png',Buffer.from(data,'base64'))
  const b=await measure(p.n+78)
  rows.push({seed:p.seed,a,b})
 }
 const totals={}
 for(const r of rows)for(const m of [r.a,r.b])for(const k in m)totals[k]=k==='max'?Math.max(totals[k]||0,m[k]):(totals[k]||0)+m[k]
 console.log(JSON.stringify(totals))
 writeFileSync('figures.json',JSON.stringify({rows,totals},null,2))
 assert.equal(totals.frames,17*156)
 assert.ok(totals.numbers>=11200&&totals.highSeen>=3000)
 assert.ok(totals.nearBar<totals.numbers*.005&&totals.nearVisor<totals.numbers*.002&&totals.overlap<10)
}finally{await close()}
