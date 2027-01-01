import {send,close,js,size} from './chrome.mjs'
import {click,evaluate,at,capture,tap} from './actions5.mjs'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const file=process.argv.includes('--file')
const final=process.argv.includes('--release')
const host='http://127.0.0.1:'+(process.env.VOIDWAKE3D_PORT||8790)
const url=file?new URL('../../archive5.html',import.meta.url):new URL('/archive5.html',host)
const metrics=['base-grid','five-grid','five-outfit'].map(tag=>JSON.parse(readFileSync(new URL('../balance5/results/'+tag+'.json',import.meta.url),'utf8')))
const logs=JSON.parse(readFileSync(new URL('../results/5.0/campaigns.json',import.meta.url),'utf8')).campaigns
const readings=final?JSON.parse(readFileSync(new URL('../results/5.0/performance.json',import.meta.url),'utf8')):null
const relief=final?JSON.parse(readFileSync(new URL('../results/5.0/crew.json',import.meta.url),'utf8')):null
let visits=0,comparisons=0,flights=0,studied=0
async function review(w){
 await click('_#crewBuild summary',20)
 for(const [i,c]of logs.entries()){
  await click('_button[data-pilot="'+i+'"]',12)
  const check=await js('[document.querySelector("#crewBrief").innerText,document.querySelector("#equipment").innerText,document.querySelectorAll("#routeGrid button").length,document.querySelectorAll("#crewTabs [aria-pressed=true]").length]')
  assert.ok(check[0].includes(c.seed)&&check[0].includes(String(c.result.progress)+' / '))
  assert.ok(check[1].length>50)
  assert.deepEqual(check.slice(2),[40,1])
  const indices=w===1280?Array.from({length:40},(_,i)=>i):[c.role==='engineer'?22:i===1?0:4]
  for(const j of indices){
   await click('_button[data-stop="'+j+'"]',w===1280?0:15)
   const observed=await js('({n:+document.querySelector("#routeGrid [aria-pressed=true]").dataset.stop,fields:Array.from(document.querySelectorAll("#routeStop .stopCells b"),n=>n.textContent),facts:Array.from(document.querySelectorAll("#routeStop li"),n=>n.textContent),head:document.querySelector("#routeStop h3").textContent,fail:!!document.querySelector("#routeStop .stopStatus.failed")})')
   const {contour}=c.result,t=contour.track[j]
   assert.equal(observed.n,j)
   assert.equal(observed.fail,t.failed)
   assert.equal(parseInt(observed.fields[1]),t.hp)
   assert.equal(parseInt(observed.fields[2].replace(/\s/g,'')),t.credits)
   if(!t.trial)assert.equal(observed.head,t.label)
   assert.deepEqual(observed.facts.map(x=>x.trim()),contour.changes.filter(([k])=>k===j).map(([,where,what])=>((where===observed.head?'':where+' ')+what).trim()))
   visits++
  }
  assert.deepEqual(await evaluate(inspect),[])
  if((w===1440||w===390)&&(i===1||i===2)){
   await js("document.querySelector('#crewTabs').scrollIntoView()")
   await capture('records-'+i+'-'+w)
  }
 }
 if(w===1280||w===320){
  await click('_button[data-stop="0"]')
  for(const [key,n] of [['ArrowDown',8],['ArrowRight',9],['ArrowUp',1],['ArrowLeft',0],['End',39],['Home',0]]){
   await tap(key,key)
   assert.equal(await js('+document.activeElement.dataset.stop'),n)
   assert.equal(await js('document.activeElement.getAttribute("aria-pressed")'),'true')
  }
 }
 await click('_#crewBuild summary',20)
 if(!final)return
 assert.ok((await js('document.querySelector("#thirdTrip").textContent')).includes('ЛАБ-3'))
 for(const {result:r,rooms,seconds,decisions}of relief){
  await click('_button[data-relief="'+r.role+'"]',12)
  const snap=await js('[document.querySelector("#lineup [aria-pressed=true]").dataset.relief,document.querySelector("#tagline").innerText,Array.from(document.querySelectorAll("#tagline dd"),q=>q.textContent)]')
  assert.equal(snap[0],r.role)
  assert.ok(snap[1].includes(r.seed)&&snap[1].includes('('+r.progress+' / '))
  assert.equal(snap[1].includes('не выполнен'),!r.fulfilled)
  assert.deepEqual(snap[2].flatMap(a=>a.replace(/\s/g,'').match(/\d+/g).map(Number)),[Math.floor(seconds/60),seconds%60,rooms.reduce((sum,t)=>sum+(t.account.effects[r.specialty]||0),0),r.contour.fails,r.contour.found,5,decisions])
  assert.deepEqual(await evaluate(inspect),[])
  if((w===1440||w===390)&&r.role==='engineer'){
   await js("document.querySelector('#relief').scrollIntoView()")
   await capture('relief-'+w)
  }
  flights++
 }
 for(const [i,mode]of readings.matrix.entries()){
  await click('_button[data-config="'+i+'"]',15)
  const rows=mode.scenes.length>1?[{key:'all',pair:mode.pair},...mode.scenes]:mode.scenes
  assert.equal(await js('document.querySelectorAll("#location button").length'),rows.length)
  for(const row of rows){
   await click('_button[data-scene="'+row.key+'"]',10)
   const data=await js('Array.from(document.querySelectorAll("#reading article"),a=>[a.querySelector("h3").textContent,...Array.from(a.querySelectorAll("dd"),q=>q.textContent)])')
   for(const [j,m] of row.pair.entries()){
    const parsed=data[j].flatMap(s=>s.replace(/[\u00a0\u202f]/g,"").match(/[0-9]+(?:,[0-9]+)?/g).map(x=>Number(x.replace(",","."))))
    assert.deepEqual(parsed,[m.fps,m.p95,m.p99,m.max,m.long25,m.frames,m.long50])
    comparisons++
   }
   assert.deepEqual(await evaluate(inspect),[])
  }
 }
 await click('_button[data-config="'+readings.matrix.findIndex(m=>m.size[2]===2&&m.size[3]===1)+'"]',25)
 const runs=[readings.long,readings.cruise,...readings.short].filter(Boolean)
 for(const [i,run]of runs.entries()){
  await click('_button[data-load="'+i+'"]',12)
  const detail=await js('[+document.querySelector("#readTime").max,document.querySelectorAll("#scenesChart i").length,window.getComputedStyle(document.querySelector("#scenesChart")).height]')
  assert.deepEqual(detail.slice(0,2),[run.cuts,run.cuts])
  assert.ok(parseInt(detail[2])>=90)
  const check=async n=>{
   const t=run.timeline[n-1]
   const [idx,trace,data]=await js('[+document.getElementById("readTime").value,Array.from(document.querySelectorAll("#scenesChart i")).findIndex(b=>b.classList.contains("chosen"))+1,Array.from(document.querySelectorAll("#readTimeData dd"),b=>b.textContent)]')
   assert.deepEqual([idx,trace],[n,n])
   const nums=data.map(s=>s==='нет замера'?null:parseFloat(s.replace(/\s/g,'').replace(',','.')))
   assert.deepEqual(nums,[t.fps,t.p99,t.peak,t.first,t.slow,t.mem])
   studied++
  }
  await check(i===0?29:1)
  await click('_#scenesChart',16)
  const middle=await js('Number(document.getElementById("readTime").value)')
  assert.ok(Math.abs(middle-run.cuts/2)<=1.5)
  await check(middle)
  await click('_#readTime',20)
  await tap('End','End');await check(run.cuts)
  await tap('Home','Home');await check(1)
  await tap('ArrowRight','ArrowRight');await check(2)
  assert.deepEqual(await evaluate(inspect),[])
 }
 await click('_button[data-load="0"]')
 if(w===1440||w===390){
  await js("document.querySelector('#chartArea').scrollIntoView()")
  await capture('cadence-'+w)
 }
}
async function inspect(){
 await document.fonts.ready
 await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}))
 const bad=[]
 const columns='h1,h2,h3,p,strong,button,a,.num,li,header,.width,.over,small,.scoreline,dt,dd,article'
 for(const n of document.querySelectorAll(columns)){
  if(!n.offsetWidth)continue
  const r=n.getBoundingClientRect()
  if(r.left< -2||r.right>innerWidth+2||n.clientWidth&&n.scrollWidth>n.clientWidth+3)
   bad.push([n.tagName,n.className,n.innerText.slice(0,40),n.scrollWidth-n.clientWidth])
 }
 if(document.documentElement.scrollWidth!==innerWidth)bad.push(['page',innerWidth,document.documentElement.scrollWidth])
 if(/NaN|undefined|Infinity|\[object|@@/.test(document.body.innerText))bad.push(['stale'])
 for(const a of document.querySelectorAll('a[href^="#"]'))if(!document.getElementById(a.hash.slice(1)))bad.push(a.hash)
 if([...document.fonts].filter(f=>f.status==='loaded').length!==2)bad.push(['fonts'])
 return bad
}
function score(){
 const els=document.querySelectorAll('.match')
 return [...els].map(m=>[m.querySelector('img').src.split('h-').at(-1).split('.')[0],...[...m.querySelectorAll('.outcome')].map(e=>{
  const w=parseInt(e.querySelector('b').textContent)
  const bar=e.querySelector('.scale')
  if(Math.abs(bar.clientWidth*w/16-bar.querySelector('i').clientWidth)>1.1)throw Error('Scale '+w)
  return w
 })])
}
try{
 assert.ok(!(await send('Page.navigate',{url:url.href})).errorText)
 await at('document.readyState==="complete"&&document.querySelectorAll(".match").length===6')
 assert.equal(await js("document.querySelectorAll('#overview article').length"),3)
 const links=await js('Array.from(document.links,a=>a.href)')
 for(const href of links){
  const u=new URL(href)
  if(!file){
   assert.equal(u.origin,host)
   const req=await fetch(u,{method:'HEAD',redirect:'error'})
   assert.equal(req.status,200,u.href)
  }else if(u.protocol==='file:')assert.ok(existsSync(fileURLToPath(u)),u.href)
  else assert.equal(href,'http://127.0.0.1:8775/')
 }
 if(final){
  assert.equal(await js("document.querySelectorAll('#counts .num').length"),6)
  assert.equal(await js("document.querySelectorAll('#perf article').length"),4)
 }
 let cells=0
 const sizes=[[320,676],[375,780],[390,844],[580,812],[640,870],[768,960],[951,720],[1024,768],[1280,720],[1440,810],[1470,840,2],[2160,1220]]
 for(const [w,h,d=1]of sizes){
  await size(w,h,d)
  console.log('Layout',w,h,d)
  const tall=w===390||w===1440
  if(tall){await js('scrollTo(0,0)');await capture('cover-'+w)}
  for(const l of [10,0,5]){
   await click('_button[data-level="'+l+'"]',20)
   for(const t of ['supply','breach']){
    await click('_button[data-tactic="'+t+'"]',20)
    const result=await evaluate(score)
    assert.equal(result.length,6)
    for(const [id,...row] of result){
     assert.deepEqual(row,metrics.map(m=>m.scores[[id,l,t].join('/')].wins))
     cells+=3
    }
    assert.equal(await js('document.querySelectorAll(".strip [aria-pressed=true]").length'),2)
    const bad=await evaluate(inspect)
    assert.deepEqual(bad,[],w+' '+l+' '+t+' '+JSON.stringify(bad))
    if(tall&&l===10&&t==='supply'){
     await js('document.querySelector(".strip").scrollIntoView()')
     await capture('matrix-'+w)
    }
   }
  }
  if(tall||w===320||w===1470){
   const names=['base-start','base-last','base-release','counter-release','counter-after']
   for(const [i,name] of names.entries()){
    if(i===2)await tap('ArrowRight','ArrowRight')
    else await click('_button[data-take="'+i+'"]',30)
    assert.equal(await js("document.querySelector('#samples [aria-pressed=true]').dataset.take"),String(i))
    await js("document.querySelector('#shot').decode()")
    const [frame,large,width,h]=await js("[document.getElementById('shot').src,document.getElementById('large').href,document.getElementById('shot').naturalWidth,document.getElementById('shot').naturalHeight]")
    assert.ok(frame.endsWith('/'+name+'.png')&&large===frame)
    assert.equal(width,1280);assert.equal(h,720)
    assert.deepEqual(await evaluate(inspect),[])
    if(i===3&&tall){await js('document.getElementById("episode").scrollIntoView()');await capture('episode-'+w)}
   }
  }
  await review(w)
  if(tall&&final){await js('document.getElementById("perf").scrollIntoView()');await capture('m3-'+w)}
 }
 assert.ok(await js("performance.getEntriesByType('resource').every(e=>new URL(e.name).origin===location.origin||e.name.startsWith('data:'))"))
 console.log('PASS',visits,'flight stops,',comparisons,'scene measurements,',flights,'extra flight records,',studied,'timings')
 console.log('PASS',url.protocol,links.length,'links',sizes.length,'sizes',cells,'values, final',final)
}finally{await close()}
