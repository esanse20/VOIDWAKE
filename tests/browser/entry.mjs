// Smoke-test the player's URLs, without ?qa, without game hooks, and without
// touching storage or executing page commands. Input goes through Chrome.
import {go,js,send,close,wait,size,shot} from './chrome.mjs'
import assert from 'node:assert/strict'
const check=async(expr,label)=>{
 assert.ok(await js(expr),label)
 console.log('PASS',label)
}
const site=async name=>{
 for(let tries=0;tries<70;tries++){
  if(await js(`document.body.classList.contains("${name}")`)){
   await wait(340)
   return
  }
  await wait(65)
 }
 throw Error('Expected '+name+', got '+await js('document.body.className'))
}
const key=(code,up=false)=>send('Input.dispatchKeyEvent',{type:up?'keyUp':'keyDown',key:code.replace('Key',''),code})
const tap=async code=>{await key(code);await key(code,true)}
const mouse=(type,x,y,buttons=0)=>send('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',buttons,clickCount:1})
async function click(id){
 const sel=id==='path'?'.node.active button[title="Зачистка"]':id.startsWith('#')?id:'[data-a="'+id+'"]:not(:disabled)'
 const pos=await js(`(()=>{
   const el=document.querySelector(${JSON.stringify(sel)})
   if(!el)return null
   const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
   return el.contains(document.elementFromPoint(x,y))?[x,y]:null
 })()`)
 assert.ok(pos,'No clickable '+id)
 await mouse('mouseMoved',...pos)
 await mouse('mousePressed',...pos,1)
 await mouse('mouseReleased',...pos)
 await wait(85)
}
const origin=`performance.getEntriesByType('resource').every(e=>new URL(e.name).origin===location.origin||e.name.startsWith("data:")||e.name.startsWith("blob:"))`
try{
 await size(1470,840,2)
 await go()
 await site('home')
 await check(`document.querySelector('meta[name=application-version]').content==='9.1'&&!window.qa&&!document.querySelector('#workbench')&&
 document.getElementById('world').getContext('webgl2')&&!document.querySelector('[data-a=resume]')`,'fresh 9.1 menu without test instrumentation, WebGL 2')
 await check('Array.from(document.querySelectorAll(".homeBody nav button,.homeBody img")).length>=6&&Array.from(document.querySelectorAll(".homeBody nav button,.homeBody img"),b=>b.getBoundingClientRect()).every(r=>r.width>0&&Math.abs(r.x+r.width/2-innerWidth/2)<3)','centred wordmark and primary menu')
 await check(origin,'all menu resources are local')
 await shot('menu.png')
 await click('new');await site('new');await click('role:sniper')
 await click('#seed');await send('Input.insertText',{text:'ВЕГА-1'})
 await click('start');await site('map')
 await check('document.body.innerText.includes("ВЕГА-1")','entered Cyrillic seed by keyboard')
 await click('path');await click('enter');await site('battle')
 const first='document.querySelector("#lesson8[open]")'
 for(let i=0;i<60&&!await js('!!'+first);i++)await wait(70)
 await check(first+'?.querySelector(".lessonFilm video")&&'+first+'?.querySelector("[data-learn=skip]")?.innerText.includes("Отключить")','first real contact opens its own film on ordinary URL')
 console.log('LESSON',await js(first+'.dataset.lesson'))
 await wait(250);await shot('first-contact.png')
 await click('#lesson8 [data-learn=skip]')
 await check('!'+first,'disabled automatic cards with the visible button')
 await wait(250)
 const ammo=await js('document.querySelector("#ammoCount").textContent')
 await key('KeyW');await mouse('mouseMoved',840,345);await mouse('mousePressed',840,345,1)
 await wait(670);await mouse('mouseReleased',840,345);await key('KeyW',true)
 await check(`document.querySelector('#ammoCount').textContent!==${JSON.stringify(ammo)}&&!document.getElementById('sight').hidden`,'visible sights and ammunition decrease while moving')
 await shot('combat.png')
 await tap('Escape');await site('pause')
 await size(1340,790,2);await wait(120)
 await click('settings');await site('settings')
 await click('flag:quality');await click('back');await site('pause')
 await shot('pause.png')
 await click('leave');await site('home')
 await go();await site('home')
 await check('document.querySelector("nav [data-a=resume]")&&document.querySelector(".beacon[data-a=resume]")?.innerText.toLowerCase().includes("карантин")','continuation button and matching sector card after reload')
 await click('resume');await site('battle')
 await check('!!document.querySelector("#ammoCount")&&document.body.innerText.toLowerCase().includes("вектор")','resumed the same room and weapon')
 await wait(860)
 await check('!'+first,'same automatic lesson stays closed on reload')
 await check(origin,'all expedition resources are local')
 await go('?scout');await site('scout')
 await go('?lab');await site('lab')
 await go('fonts/')
 await check('document.fonts.check("18px VOIDGLYPH")&&document.body.innerText.includes("Ё")','local font specimen with Cyrillic')
 await go('?dev')
 await check('document.getElementById("workbench")&&!window.qa','developer URL separate from the QA bridge')
 await go();await site('home')
 await check('!!document.querySelector("[data-a=resume]")&&!window.qa&&!document.getElementById("workbench")','normal menu retained its expedition')
}finally{await close()}
