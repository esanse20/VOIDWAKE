// The interactive release note must work directly from the unpacked file.
import {send,close,js,size,wait,shot} from './chrome.mjs'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const hosted=process.argv.includes('--http')
const host='http://127.0.0.1:'+(process.env.VOIDWAKE3D_PORT||8790)
const url=hosted?new URL('/archive4.html',host):new URL('../../archive4.html',import.meta.url)
async function load(url,element){
 const doc=await send('Page.navigate',{url:url.href})
 assert.ok(!doc.errorText)
 for(let i=0;i<120;i++){
  if(await js(`location.href===${JSON.stringify(url.href)}&&document.readyState==='complete'&&!!document.querySelector(${JSON.stringify(element)})`))return
  await wait(50)
 }
 throw Error('Could not open '+element)
}
async function inspect(){
 await document.fonts.ready
 await Promise.all([...document.images].map(img=>img.decode()))
 const all=[...document.querySelectorAll('button,h1,h2,h3,a,.numbers span,.stats dd,.stats dt,.bar output,figcaption p')].filter(k=>k.offsetWidth)
 const bad=all.filter(el=>el.scrollWidth>el.clientWidth+3&&el.clientWidth>0).map(e=>e.innerText)
 const wide=all.filter(k=>k.getBoundingClientRect().left< -2||k.getBoundingClientRect().right>innerWidth+2)
 const outside=[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1)))
 const body=document.body.innerText
 return {w:innerWidth,h:innerHeight,dpr:devicePixelRatio,scroll:document.documentElement.scrollWidth,
  bad,wide:wide.map(el=>el.innerText),missing:outside.map(e=>e.hash),fonts:[...document.fonts].map(v=>v.status),
  stale:/@@|undefined|NaN|Infinity/.test(body),images:document.images.length}
}
async function change(){
 const get=id=>document.getElementById(id)
 const n=(id,i)=>get(id).children[i]
 const entries=new Set()
 for(let i=0;i<5;i++){
  n('list',i).click()
  for(let j=0;j<2;j++){
   n('version',j).click()
   await get('shot').decode()
   const frame=get('frame').hash.slice(1)
   const leaf=j?'frames/'+frame+'-40.webp':'aligned/'+frame+'.webp'
   if(!get('shot').src.endsWith(leaf)||!get('shot').naturalWidth)throw Error('Missing view')
   if(!get('shot').alt.endsWith((j+3)+'.0'))throw Error('Missing version')
   if(n('version',j).getAttribute('aria-pressed')!=='true')throw Error('Wrong version')
   entries.add(leaf)
  }
 }
 for(const pick of [1,0]){
 n('series',pick).click()
 const bars=document.querySelectorAll('#plot i')
 if(bars.length!==(pick?40:101))throw Error('Missing timeline')
 const slider=get('scrub')
 if(bars.length!=Number(slider.max)||!bars.length)throw Error('Missing stress blocks')
 const setSlider=n=>{
  slider.value=n;slider.dispatchEvent(new Event('input',{bubbles:true}))
  if(!bars[n-1].classList.contains('on')||!get('serial').textContent.endsWith('/ '+bars.length))throw Error('Selection '+n)
  return parseFloat(get('peakBlock').textContent.replace(',','.'))
 }
 const peaks=[...bars].map((e,i)=>setSlider(i+1))
 const selectPeak=()=>{
  get('maximum').click()
  if(peaks[Number(slider.value)-1]!==Math.max(...peaks))throw Error('Wrong maximum')
 }
 selectPeak()
 const limit=Number(get('thresholdMs').innerText.split(' ')[0])
 if(peaks.filter(n=>n>limit).length>1){
  const was=slider.value
  get('nextPeak').click()
  if(was===slider.value||peaks[Number(slider.value)-1]<=limit)throw Error('Incorrect long frame navigation')
 }
 selectPeak()
 }
 const captions=new Set()
 for(let i=0;i<3;i++){
  n('metric',i).click()
  captions.add(get('sceneName').textContent)
  const bars=[...document.querySelectorAll('.bar b')]
  if(!bars.every(b=>b.offsetWidth>0&&parseFloat(b.style.width)<=100))throw Error('Invalid bars')
  if(![...document.querySelectorAll('output')].every(e=>parseFloat(e.textContent)>0))throw Error('Empty indicator')
 }
 n('list',0).click();n('metric',0).click()
 return {entries:entries.size,metrics:captions.size}
}
const run=fn=>js('('+fn.toString()+')()')
try{
 await load(url,'#shot')
 const links=await js("Array.from(document.links,a=>a.href)")
 for(const href of links){
  const u=new URL(href)
  if(hosted){
   assert.equal(u.origin,host)
   const response=await fetch(u,{method:'HEAD',redirect:'error'})
   assert.equal(response.status,200,u.href)
   if(u.pathname.endsWith('.md'))assert.match(response.headers.get('Content-Type'),/^text\/plain; charset=utf-8$/)
  }
  else if(u.protocol==='file:')assert.ok(existsSync(fileURLToPath(u)),u.href)
  else assert.ok(['http://127.0.0.1:8775/','http://127.0.0.1:8775/studio/'].includes(href),u.href)
 }
 for(const [w,h,d]of [[320,676,1],[390,844,1],[600,882,1],[768,960,1],[810,960,1],[1024,768,1],[1280,720,1],[1470,840,2],[2160,1220,1],[1440,810,1]]){
  await size(w,h,d)
  const r=await run(inspect)
  console.log(JSON.stringify(r))
  assert.equal(r.w,r.scroll)
  assert.deepEqual([...r.bad,...r.wide,...r.missing],[])
  assert.deepEqual(r.fonts,['loaded','loaded'])
  assert.equal(r.stale,false)
  if(w===1440||w===390){
   await js("scrollTo(0,0)")
   await shot('cover-'+w+'.png')
   await js("document.querySelector('#decks').scrollIntoView()")
   await shot('decks-'+w+'.png')
   await js("document.querySelector('#timing').scrollIntoView()")
   await shot('cost-'+w+'.png')
   await js("document.querySelector('.history').scrollIntoView()")
   await shot('timeline-'+w+'.png')
   await js("document.querySelector('#series button:last-child').click()")
   await shot('retina-'+w+'.png')
   await js("document.querySelector('#series button:first-child').click()")
  }
  assert.deepEqual(await run(change),{entries:10,metrics:3})
 }
 await js("document.querySelector('#list button').focus()")
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'End',code:'End',windowsVirtualKeyCode:35})
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'End',code:'End',windowsVirtualKeyCode:35})
 assert.equal(await js("document.querySelector('#frame').hash"),'#4-elite-echo')
 assert.ok(await js("performance.getEntriesByType('resource').every(e=>new URL(e.name).origin===location.origin||e.name.startsWith('data:'))"))
 const clip=new URL(await js("document.querySelector('.trio a:last-child').href"))
 await load(clip,'#film')
 for(let n=0;n<80&&(await js("document.querySelector('#film').readyState<1"));n++)await wait(55)
 assert.equal(await js("document.querySelector('#film').videoWidth"),2560)
 assert.ok(await js("document.querySelector('#film').muted||document.querySelector('#film').paused"))
 console.log('PASS local report, 10 window sizes, aligned scenes, measurements, keyboard and movie',url.protocol)
}finally{await close()}
