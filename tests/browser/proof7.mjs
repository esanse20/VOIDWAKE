import {go,js,send,size,shot,close,wait} from './chrome.mjs'
import {click,evaluate,at} from './actions5.mjs'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
try{
 const local=process.argv.includes('--file')
 await size(1440,840)
 if(local){
  const res=await send('Page.navigate',{url:new URL('../../archive7.html',import.meta.url).href})
  assert.ok(!res.errorText)
  await at("location.protocol==='file:'&&document.readyState==='complete'")
 }else await go('archive7.html')
 const ready=async()=>{
  await at('document.querySelector("#split")?.getAttribute("aria-busy")==="false"')
  await js('document.fonts.ready.then(()=>true)')
 }
 await ready()
 const test=await evaluate(async()=>{
   await Promise.all([...document.images].map(x=>x.decode()))
   const links=[...document.querySelectorAll('a[href]')].map(a=>a.href)
   if(location.protocol!=='file:')for(const url of links){
    if(new URL(url).origin!==location.origin)throw Error('non-local '+url)
    if(!(await fetch(url,{method:'HEAD'})).ok)throw Error(url)
   }
   return {links,rows:document.querySelectorAll('#results tr').length,options:[...document.querySelectorAll('button[data-scene]')].map(b=>b.dataset.scene)}
 })
 assert.ok(test.rows===8&&test.options.length===7,JSON.stringify(test))
 const data=JSON.parse(readFileSync(new URL('../results/7.0/performance.json',import.meta.url)))
 const cells=await js('[...document.querySelectorAll("#results tr")].map(r=>[...r.cells].map(c=>c.textContent))')
 const fmt=(n,d=1)=>n.toFixed(d).replace('.',',')
 for(const [col,tag]of [[1,'6.0'],[2,'7.0']]){
  const {gates,session,reverse,soak}=data[tag]
  const sec=Math.round(soak.summary.elapsed/1000)
  assert.deepEqual(cells.map(r=>r[col]),[
   fmt(gates.walk.first.median),fmt(gates.walk.returnTrip.median),fmt(session.fps,2),
   fmt(session.gpu,2)+' / '+fmt(reverse.gpu,2),
   Math.floor(sec/60)+' мин '+String(sec%60).padStart(2,'0')+' с',
   fmt(soak.combat.p99),String(soak.combat.over50),String(soak.total.over100)
  ],tag)
 }
 console.log('PASS table read from visual report matches both 102 s pairs and full flights')
 if(local)for(const url of test.links)assert.ok(statSync(new URL(url)).isFile())
 for(const w of [1440,1280,1051,960,765,547,393,320]){
  await size(w,820)
  const frame=await evaluate(async()=>{
   await new Promise(resolve=>requestAnimationFrame(resolve))
   const range=document.querySelector('#compare')
   range.value='71';range.dispatchEvent(new Event('input'))
   const targets=[...document.querySelectorAll('a,button')].map(b=>b.getBoundingClientRect()).filter(b=>b.width*b.height)
   const overlaps=targets.flatMap((b,i)=>targets.slice(i+1).filter(t=>Math.min(t.right,b.right)-Math.max(t.left,b.left)>.2&&Math.min(t.bottom,b.bottom)-Math.max(b.top,t.top)>.2)).length
   return [document.documentElement.scrollWidth,overlaps,document.querySelector('#split').style.getPropertyValue('--at')]
  })
  assert.ok(frame[0]<=w&&frame[1]===0&&frame[2]==='71%',w+' '+JSON.stringify(frame))
  console.log('PASS report',w,frame)
  if(w===393)await shot('report-mobile.png')
 }
 await size(1440,880)
 for(const scene of test.options){
  await click('_button[data-scene="'+scene+'"]')
  await ready()
  const ok=await evaluate(async key=>{
   const images=[document.querySelector('#before'),document.querySelector('#after')]
   await Promise.all(images.map(x=>x.decode()))
   return images.every((x,j)=>x.src.endsWith(key+(j+6)+'.webp')&&x.naturalWidth===2940&&x.naturalHeight===1680&&document.querySelector('#open'+(j+6)).href===x.src)
  },scene)
  assert.ok(ok,scene)
 }
 await evaluate(()=>{
  const btns=[...document.querySelectorAll('button[data-scene]')]
  for(const b of btns.slice().reverse())b.click()
 })
 await ready()
 assert.ok(await js('document.querySelector("#after").src.endsWith("'+test.options[0]+'7.webp")'))
 for(const v of [100,0,50]){
  await click('_button[data-pos="'+v+'"]')
  assert.deepEqual(await js('[Number(document.querySelector("#compare").value),document.querySelector("#line").hidden]'),[v,v!==50])
 }
 await js('window.scrollTo({top:0,behavior:"instant"})')
 await wait(100)
 const pos=await js('((r)=>[r.x+r.width*.36,r.y+r.height*.51])(document.querySelector("#compare").getBoundingClientRect())')
 for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{x:pos[0],y:pos[1],type,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1})
 const p=await js('Number(document.querySelector("#compare").value)')
 assert.ok(Math.abs(p-36)<=1,p+'%')
 for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code:'ArrowRight',key:'ArrowRight',windowsVirtualKeyCode:39})
 assert.equal(await js('Number(document.querySelector("#compare").value)'),p+1)
 await js('document.querySelector("#compare").blur()')
 await shot('proof7.png')
 await js('document.querySelector("#test").scrollIntoView()')
 await shot('stats7.png')
 console.log('PASS',test.options.length,'pairs, fast switching, keyboard, mouse, links, frame timings',local?'file':'HTTP')
}finally{await close()}
