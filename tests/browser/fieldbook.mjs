import {go,close,js,send,size,wait,shot} from './chrome.mjs'
import {click,tap,at,page,evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
const get=(k,v)=>'button[data-k="'+k+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')
const press=(k,v)=>click('_'+get(k,v),42)
const check=async(expr,msg)=>assert.ok(await js(expr),msg+': '+expr)
const flags=process.argv.slice(2)
const file=flags.includes('--file')
const snaps=!flags.includes('--fast')
const small=flags.includes('--fast')?[1280,390]:[1280,1440,1024,840,768,690,390,320]
const issues=[]
async function inspect(){
 await document.fonts.ready
 const errors=[]
 if(document.fonts.size!==2||[...document.fonts].some(f=>f.status!=='loaded'))errors.push(['font',...Array.from(document.fonts,f=>f.status)])
 const visibles=[...document.querySelectorAll('h1,h2,h3,p,strong,button,a,.num,li,.action,summary,footer,.tagline,.components,.caption,.legend,nav,#exit,.width')].filter(k=>k.offsetWidth)
 for(const x of visibles){
  const r=x.getBoundingClientRect()
  if(x.scrollWidth>x.clientWidth+3&&x.clientWidth||r.left<-2||r.right>innerWidth+2)
   errors.push([x.tagName,x.className,x.innerText.slice(0,20),x.scrollWidth-x.clientWidth,Math.round(r.right-innerWidth)])
 }
 if(document.documentElement.scrollWidth>innerWidth+1)errors.push(['page',document.documentElement.scrollWidth])
 if(/undefined|NaN|Infinity|\[object|\$\{/.test(document.body.innerText))errors.push(['stale'])
 return errors
}
async function stand(){
 if(file){
  const url=new URL('../../guide/index.html',import.meta.url)
  assert.ok(!(await send('Page.navigate',{url:url.href})).errorText)
  await at('!!document.querySelector("#pages h1")&&document.readyState==="complete"')
 }else await go('guide/index.html')
 const tabs=await js('[...document.querySelectorAll("nav button")].map(b=>b.dataset.v)')
 assert.deepEqual([...tabs].sort(),['training','station','jobs','suits','pairs','threats','abyss','help','photos'].sort())
 assert.equal(await js('BOOK.roles.length'),10)
 assert.equal(await js('BOOK.styles.length'),20)
 await check('document.querySelector(".edition").textContent==="9.1"','edition')
 let layouts=0
 for(const w of small){
  await size(w,w===1280?720:w===1440?896:844,w===1440?2:1)
  for(const name of tabs){
   await press('tab',name)
   await check('document.querySelector("nav [aria-pressed=true]").dataset.v==="'+name+'"','selection')
   const bad=await evaluate(inspect)
   if(bad.length)issues.push([w,name,bad.slice(0,4)])
   layouts++
   if(snaps&&(w===1280||w===390))await shot(name+'-'+w+'.png')
  }
 }
 console.log('LAYOUTS',layouts,JSON.stringify(issues.slice(0,10)))
 await size(1366,823)
 await press('tab','station')
 await press('sector','3');await press('route','bold');await press('phase','exit')
 await check('document.querySelector(".lcd").innerText.includes("+20%")','station')
 await check('document.querySelector("[data-route-note]").innerText.includes("резервный архив")','uplink choice')
 await press('route','shortcut')
 await check('document.querySelector("[data-route-note]").innerText.includes("секретов — 15")','detour finds')
 await press('route','safe')
 await check('document.querySelector(".lcd").innerText.includes("−10%")','supply')
 await press('learn','cache')
 await check('document.querySelector("#pages [data-k=help][aria-pressed=true]").dataset.v==="cache"&&document.querySelector("#pages").innerText.includes("медных полос")','trace help')
 await press('pic','mark-medic')
 await check('document.querySelector("#photo").src.endsWith("mark-medic.webp")','medical trace')
 await tap('Escape','Escape')
 await press('help','sale');await press('learn','training')
 for(let j=0;j<5;j++){
  await press('study',''+j)
  assert.equal(await js('document.querySelectorAll(".grid7 h3").length'),5)
  await check('!document.querySelector("#pages").innerText.includes("undefined")','training cost')
 }
 await press('tab','threats')
 for(const [i,unit] of [1,1,1,2,0].entries()){
  await press('wing',''+i);await press('unit',''+unit)
  await press('pic','watch-'+i)
  assert.ok(await js('document.querySelector("#photo").src.endsWith("watch-'+i+'.webp")'))
  await tap('Escape','Escape')
  await press('unit','4')
  await check('document.querySelector("#pages").innerText.includes("1,82")','guardian timing')
 }
 await press('tab','abyss');await press('reset')
 for(const v of ['hounds','salvage','outage','shift'])await press('rule',v)
 await press('duty','abyss')
 await check('document.querySelector(".bonus").innerText==="+18"','protocols')
 await press('shiftTasks')
 await press('task','echoes')
 await check('document.querySelector("#pages").innerText.includes(BOOK.missions.echoes.shift)','shift')
 await press('tab','suits');await press('suit','engineer');await press('style','skiff');await press('weapon','rail')
 await check('document.querySelector("#pages").innerText.includes("Караван")&&document.body.innerText.includes("Тихий берег")','alternative')
 await press('pic','move-skiff')
 await at('document.querySelector("dialog[open]")&&document.querySelector("#photo").complete')
 assert.ok(await js('document.querySelector("#photo").src.endsWith("move-skiff.webp")'))
 await tap('Escape','Escape')
 await press('try','lock')
 await press('pair','snare');await press('evolve','guard')
 await check('document.querySelector(".development").innerText.includes(BOOK.variations.guard[1])','link')
 await press('pic','move-snare')
 await at('document.querySelector("dialog[open]")&&document.querySelector("#photo").complete')
 assert.equal(await js('document.querySelector("#pictureTitle").innerText'),'Силок')
 await tap('ArrowRight','ArrowRight')
 assert.equal(await js('document.querySelector("#pictureTitle").innerText'),'Галс')
 await tap('Escape','Escape')
 await press('tab','help');await press('help','safe')
 await check('document.querySelector("#pages").innerText.includes("Формат профиля 5")','profile')
 await press('help','hull')
 await check('document.querySelector("#pages").innerText.includes("гермодвери")','doors')
 await press('tab','photos')
 assert.equal(await js('document.querySelectorAll("a[href*=pilots6],a[href*=fauna6]").length'),2)
 assert.equal(await js('document.querySelectorAll(".tile").length'),await js('BOOK.frames.filter(f=>f.edition==="7.0").length'))
 await press('group','Стили')
 assert.equal(await js('document.querySelectorAll(".tile").length'),20)
 await press('edition','5.0')
 assert.equal(await js('document.querySelectorAll(".tile").length'),63)
 await press('group','Костюмы')
 assert.equal(await js('document.querySelectorAll(".tile").length'),await js('BOOK.frames.filter(f=>f.group==="Костюмы").length'))
 assert.ok(await js('BOOK.contacts.flat().length===20&&BOOK.circuits.filter(x=>x.nine).length===8&&BOOK.styles.concat(BOOK.circuits.filter(x=>!x.nine)).every(x=>BOOK.frames.some(f=>f.id==="move-"+x.id&&f.edition==="7.0"))'))
 const decoded=await evaluate(async()=>{
  let n=0
  for(const f of BOOK.frames){
   for(const prefix of ['','small/']){
    const im=new Image()
    im.src='plates/'+prefix+f.id+'.'+(f.ext||'webp')
    await im.decode()
    if(im.naturalWidth>=(prefix?540:1024))n++
   }
  }
  return n
 })
 assert.equal(decoded,2*await js('BOOK.frames.length'))
 console.log('PASS direct controls, calculator, styles, tuning and album. Decoded',decoded)
 const defects=await evaluate(async()=>{
  let count=0,problems=[]
  for(const [tab,k] of [['station','route'],['jobs','task'],['suits','suit'],['pairs','pair'],['threats','enemy'],['abyss','rule'],['help','help']]){
   document.querySelector('nav [data-v="'+tab+'"]').click()
   const names=Array.from(document.querySelectorAll('#pages [data-k="'+k+'"]'),x=>x.dataset.v)
   for(const v of names){
    document.querySelector('#pages [data-k="'+k+'"][data-v="'+v+'"]').click()
    const imgs=Array.from(document.querySelectorAll('#pages img'))
    await Promise.all(imgs.map(im=>im.decode()))
    count++
    if(document.documentElement.scrollWidth>innerWidth+1||!document.querySelector('h1')||/undefined|NaN/.test(document.body.innerText))problems.push([tab,v])
   }
  }
  return {count,problems}
 })
 assert.deepEqual(defects.problems,[])
 console.log('PASS all main states',defects.count)
 for(const width of [1280,390]){
  await size(width,810)
  const study=await evaluate(async()=>{
   let cases=0,problems=[]
   const pick=(which,val)=>{
    const el=document.querySelector('[data-k="'+which+'"][data-v="'+val+'"]')
    if(!el)throw Error('Missing guide control '+which+'='+val+' on '+document.querySelector('h1')?.textContent)
    el.click()
   }
   const verify=async key=>{
    const images=[...document.querySelectorAll('#pages img')]
    await Promise.all(images.map(i=>i.decode()))
    const content=document.querySelector('#pages').innerText
    if(document.documentElement.scrollWidth>innerWidth+1||!content.includes(key)||/undefined|NaN|\[object/.test(content))problems.push(key)
    cases++
   }
   pick('tab','threats')
   for(let i=0;i<5;i++){
    pick('wing',i)
    for(let n=0;n<5;n++){
     pick('unit',n)
     await verify(n===4?BOOK.captains[i].plan[0]:BOOK.watches[i][n].call)
    }
   }
   pick('tab','suits')
   for(const w of BOOK.weapons){
    pick('weapon',w.id)
    await verify(BOOK.doctrine[w.id].job)
    for(const p of BOOK.doctrine[w.id].paths){
     if(!document.querySelector('#pages').textContent.includes(p.move))problems.push([w.id,p.title])
     pick('try',p.link)
     await verify(BOOK.circuits.find(x=>x.id===p.link).name)
     pick('tab','suits')
    }
   }
   pick('tab','help');pick('help','sale');pick('learn','training')
   for(const line of BOOK.branches){
    pick('study',line.group)
    await verify(line.nodes.at(-1).title)
    const cards=[...document.querySelectorAll('#pages .grid7>div')]
    if(cards.length!==5)problems.push([line.name,'cards',cards.length])
    for(const [j,node] of line.nodes.entries()){
     let total=node.cost,prior=node.previous
     for(let step=0;prior&&step<line.nodes.length;step++){
      const n=line.nodes.find(a=>a.id===prior)
      total+=n.cost;prior=n.previous
     }
     if(prior||!cards[j]?.querySelector('h3')?.textContent.includes(node.title)||
       cards[j]?.querySelector('small')?.textContent!=='Весь путь с нуля · '+total+' ед. данных')problems.push([line.name,node.title,total])
    }
   }
   return {cases,problems}
  })
  assert.equal(study.cases,63)
  assert.deepEqual(study.problems,[])
  console.log('PASS sectors, combat, weapons and career',width,study.cases)
 }
}
async function embed(){
 await size(1280,720)
 await go('?qa')
 const dlg='document.querySelector("#fieldbook iframe")'
 const read='JSON.stringify([qa.g.page,qa.g.v,qa.g.sim?.t,qa.g.sim?.p,localStorage.getItem("voidwake.rift.3d.v9")])'
 for(const phase of ['home','pause']){
  if(phase==='pause'){
   await click('new');await click('start');await page('map');await click('enter');await page('battle')
   await wait(500);await tap('Escape','Escape');await page('pause')
  }
  const before=await js(read)
  if(snaps)await shot(phase+'.png')
  await click('fieldbook')
  await at(dlg+'?.contentDocument?.querySelector("h1")')
  if(snaps)await shot('embedded-'+phase+'.png')
  if(phase==='home')await tap('Escape','Escape')
  else {
   const [x,y]=await js('(()=>{let f='+dlg+',r=f.contentDocument.querySelector("[data-k=close]").getBoundingClientRect(),p=f.getBoundingClientRect();return [p.x+r.x+5,p.y+r.y+6]})()')
   for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,button:'left',x,y,clickCount:1})
  }
  await at('!'+dlg)
  assert.equal(await js(read),before)
 }
 await click('resumeBattle');await page('battle')
 console.log('PASS separate iframe in menu and paused combat, Escape and return, frozen simulation and save')
}
try{
 if(!file)await embed()
 await stand()
 assert.deepEqual(issues,[])
 console.log('PASS fieldbook',file?'file':'HTTP')
}finally{await close()}
