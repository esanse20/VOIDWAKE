import {send,close,js,size,wait,shot} from './chrome.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
// The same controls must work from disk and via the loopback server.
const hosted=process.argv.includes('--http')
const host='http://127.0.0.1:'+(process.env.VOIDWAKE3D_PORT||8790)
const url=hosted?host+'/gallery/':new URL('../../gallery/index.html',import.meta.url).href
const key=async (code,value=code)=>{
 for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code,key:value,windowsVirtualKeyCode:({Escape:27,ArrowRight:39,ArrowLeft:37,Enter:13,Tab:9})[code]})
}
async function until(test){
 for(let j=0;j<130;j++){
  if(await js(test))return
  await wait(60)
 }
 throw Error('Timed out '+test+' '+await js('document.body.innerText.slice(0,200)'))
}
const click=selector=>js('document.querySelector('+JSON.stringify(selector)+').click()')
async function pointer(selector,from=.5,to=from){
 const pos=await js(`(()=>{
 const t=document.querySelector(${JSON.stringify(selector)})
 t.scrollIntoView({block:'center',behavior:'instant'})
 const r=t.getBoundingClientRect()
 return [r.left,r.width,r.y+r.height*.5]})()`)
 for(const [type,frac] of [['mousePressed',from],['mouseMoved',to],['mouseReleased',to]]){
  await send('Input.dispatchMouseEvent',{type,x:Math.round(pos[0]+frac*pos[1]),y:Math.round(pos[2]),button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1})
 }
 await wait(75)
}
async function checkFit(){
 const r=await js(`(async()=>{
  await document.fonts.ready
  const controls=[...document.querySelectorAll('button,.reader h1,.row,.reader>p')].filter(k=>k.offsetWidth>0)
  const bad=controls.filter(k=>k.scrollWidth-k.clientWidth>3||k.scrollHeight-k.clientHeight>4)
  const board=document.getElementById('board').getBoundingClientRect()
  return {width:innerWidth,scroll:document.documentElement.scrollWidth,bad:bad.map(v=>v.innerText),
   fonts:[...document.fonts].map(f=>f.status),
   ratio:board.width?Math.round(board.width/board.height*100):0}
 })()`)
 console.log(JSON.stringify(r))
 assert.equal(r.width,r.scroll);assert.deepEqual(r.bad,[])
 assert.deepEqual(r.fonts,['loaded','loaded'])
 assert.ok(!r.ratio||Math.abs(178-r.ratio)<=1)
}
async function images(){
 const every=photos.flatMap(o=>[o.old,o.now,o.thumb,o.aligned].filter(Boolean)).concat(sheets.flatMap(o=>[o.now,o.old,o.thumb]).filter(Boolean),movies.map(m=>m.thumb))
 const seen=new Set()
 for(const path of every){
  if(seen.has(path))throw Error('Repeated '+path)
  const photo=new Image()
  photo.src=path;await photo.decode()
  if((path.startsWith('frames/')||path.startsWith('aligned/'))&&(photo.naturalWidth!==1600||photo.naturalHeight!==900))throw Error(path)
  if(photo.naturalWidth<300)throw Error(path)
  seen.add(path)
 }
 for(const v of photos){
  pick(v.id)
  await Promise.all([$('old').decode(),$('new').decode()])
  const button=$('frameCam')
  if(v.aligned){
    if(button.hidden||!$('old').src.endsWith(v.aligned)||!$('open3').href.endsWith(v.aligned))throw Error('Missing matching camera '+v.id)
    button.click()
    await $('old').decode()
    if(!$('open3').href.endsWith(v.old)||button.getAttribute('aria-pressed')!=='false')throw Error('Original camera '+v.id)
    button.click()
    await $('old').decode()
  }else if(!button.hidden)throw Error('Inapplicable camera '+v.id)
  if($('name').textContent!==v.title||!$('open4').href.endsWith(v.now)||$('data').textContent.includes('undefined'))throw Error(v.id)
 }
 return {images:seen.size,pairs:photos.length,movies:movies.length,prints:sheets.length,aligned:photos.filter(v=>v.aligned).length}
}
async function movieRanges(){
 const clips=await js('movies.map(item=>item.video)')
 assert.equal(clips.length,4)
 for(const path of clips){
  assert.match(path,/^films\/[a-z-]+\.mp4$/)
  const data=readFileSync(new URL('../../gallery/'+path,import.meta.url))
  const len=data.length
  const get=range=>fetch(new URL(path,url),{headers:{Range:'bytes='+range},redirect:'error'})
  for(const [range,start,last] of [['0-63',0,63],['615-266666',615,266666],['-107',len-107,len-1],[(len-128)+'-',len-128,len-1]]){
   const response=await get(range)
   assert.equal(response.status,206)
   assert.equal(response.headers.get('Accept-Ranges'),'bytes')
   assert.equal(response.headers.get('Content-Range'),'bytes '+start+'-'+last+'/'+len)
   assert.equal(Number(response.headers.get('Content-Length')),last-start+1)
   assert.ok(Buffer.from(await response.arrayBuffer()).equals(data.subarray(start,last+1)),path+' '+range)
  }
  const eof=await get(len+'-')
  assert.equal(eof.status,416)
  assert.equal(eof.headers.get('Content-Range'),'bytes */'+len)
  assert.equal((await eof.arrayBuffer()).byteLength,0)
 }
 console.log('PASS 16 byte ranges and four end-of-file checks')
}
async function moviesTest(){
 const rows=[]
 const waitFrame=async f=>{
  for(let i=0;i<200;i++){
    if(f())return
    await new Promise(resolve=>setTimeout(resolve,30))
  }
  throw Error('video load '+$('film').error?.message)
 }
 for(const row of movies){
  pick(row.id)
  const film=$('film')
  await waitFrame(()=>film.readyState>=2&&!$('board').classList.contains('loading'))
  const D=film.duration
  if(!film.muted||film.videoWidth!==2560||film.videoHeight!==720||D<6||D>15)throw Error('Movie '+row.id)
  await film.play();await waitFrame(()=>film.currentTime>.38)
  film.pause()
  $('seek').value=650;$('seek').dispatchEvent(new Event('input'))
  await waitFrame(()=>!film.seeking&&Math.abs(film.currentTime-D*.65)<.07)
  if($('movie3').width!==1280||$('movie4').height!==720)throw Error('Canvas dimensions')
  rows.push([row.id,D,film.currentTime,film.videoWidth])
 }
 return rows
}
try{
 await size(1470,840,1)
 const doc=await send('Page.navigate',{url})
 assert.ok(!doc.errorText)
 await until("location.protocol==='"+new URL(url).protocol+"'&&document.readyState==='complete'&&document.getElementById('board')&&!document.querySelector('#board.loading')")
 await checkFit()
 await shot('reader.png')
 await pointer('#split',.5,.23)
 const pct=await js('+split.value')
 assert.ok(Math.abs(pct-230)<8)
 await key('ArrowRight')
 assert.equal(await js('+split.value'),pct+10)
 await pointer('#next')
 assert.equal(await js('activeItem.id'),'suit-0')
 await key('KeyC','c')
 assert.ok(await js("!aligned&&$('old').src.endsWith(activeItem.old)"))
 await key('KeyC','c')
 assert.ok(await js("aligned&&$('old').src.endsWith(activeItem.aligned)"))
 await key('ArrowLeft')
 assert.equal(await js('activeItem.id'),'home')
 for(const [k,n] of [['1',1000],['2',500],['3',0]]){await key('Digit'+k,k);assert.equal(await js('+split.value'),n)}
 await click('[data-show="500"]')
 await pointer('#expand')
 await until("document.body.classList.contains('lightbox')")
 await key('Escape')
 await until("!document.body.classList.contains('lightbox')")
 await click('#browse')
 assert.deepEqual(await js("[document.getElementById('inventory').open,document.querySelectorAll('#grid .thumb').length]"),[true,55])
 await shot('index.png')
 await js("$('search').value='подлёд';$('search').dispatchEvent(new Event('input'))")
 assert.ok(await js("document.querySelectorAll('#grid .thumb').length>0"))
 // Chrome's first Escape clears a nonempty native search input.
 await key('Escape')
 await until("!$('inventory').open||(!$('search').value&&document.querySelectorAll('#grid .thumb').length===55)")
 if(await js("$('inventory').open"))await key('Escape')
 await until("!document.querySelector('dialog[open]')")
 await click('#groups button:last-child')
 assert.ok(await js("$('caution').open&&!revealed&&location.hash==='#home'"))
 await click('#unlock')
 await until("revealed&&location.hash==='#core'&&document.querySelector('#new').complete")
 await click('#next')
 assert.equal(await js('activeItem.id'),'ending-0')
 const counts=await js('('+images.toString()+')()')
 console.log(JSON.stringify(counts))
 assert.equal(counts.pairs,60);assert.equal(counts.aligned,42);assert.equal(counts.movies,4);assert.ok(counts.prints>=15)
 for(const [w,h,dpr] of [[320,650,2],[390,844,2],[688,900,1],[920,600,1],[1024,690,1],[1280,720,1],[1470,840,2],[1920,1080,1],[2260,980,1]]){
  await size(w,h,dpr)
  await js("pick('boss-3');scrollTo(0,0)")
  await wait(100)
  await checkFit()
  if([390,1280,1470].includes(w))await shot('reader-'+w+'.png')
 }
 await size(1470,840)
 await click('[data-tab="sheets"]')
 await checkFit();await shot('atlas.png')
 await click('[data-tab="movies"]')
 console.log(JSON.stringify(await js('('+moviesTest.toString()+')()')))
 await shot('movie.png')
 if(hosted)await movieRanges()
 await click('[data-tab="photos"]')
 await js("pick('storm-1');slider(485)")
 await checkFit();await shot('combat.png')
 assert.ok(await js("performance.getEntriesByType('resource').every(e=>new URL(e.name).origin===location.origin||e.name.startsWith('data:'))"))
 console.log('PASS local pairs, full screen, keyboard, search, hidden endings, sheets and films',new URL(url).protocol)
}finally{await close()}
