// Independent visual fixture. Uses the real choices and never consumes a run.
import assert from 'node:assert/strict'
import {js,send,close,shot,wait,go,size} from './chrome.mjs'
const expect=async fn=>assert.equal(await js(fn),true,fn)
const esc=async()=>{
 for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code:'Escape',key:'Escape',windowsVirtualKeyCode:27})
 await wait(60)
}
async function setup(){
 const {g,go}=qa
 const [{start},{events},{weapons,modules},{fragments}]=await Promise.all(['src/run','data/events','data/gear','data/transmissions'].map(name=>import('./'+name+'.js')))
 const failures=[]
 const inspect=(list,key)=>{
   for(const a of document.querySelectorAll(list)){
    const b=a.getBoundingClientRect()
    if(b.left<-.6||b.right>innerWidth+.6||b.top<-.6||b.bottom>innerHeight+.6||a.clientHeight+4<a.scrollHeight||a.clientWidth+4<a.scrollWidth)failures.push([key,a.className,a.scrollHeight-a.clientHeight,a.scrollWidth-a.clientWidth])
   }
 }
 const settle=async()=>{
  for(const a of document.querySelectorAll('main img'))await a.decode()
  await document.fonts.ready
  for(const a of document.querySelector('main').getAnimations({subtree:true}))if(a.effect.getTiming().iterations!==Infinity)a.finish()
 }
 g.v.run=start('ПАМЯТЬ-15')
 const r=g.r
 Object.assign(r,{stage:'event',node:{kind:'cache'},find:'capacitor',gunFind:'rail',depth:3})
 window.checkLog=failures
 window.testMemo=async(i,poor=0)=>{
   const e=events[i]
   Object.assign(r,{stage:e?'event':'repair',node:{kind:e?.kind||'repair'},sector:e?.sector??i%5,event:e?.id,credits:poor?0:86,parts:poor?0:5,hp:poor?2:68,mods:poor?modules.slice(1,13).map(m=>m.id):[]})
   go(r.stage);await settle()
   const memo=document.querySelector('.viewFrame img'),plate=e?(e.plate??i):27
   if(memo.naturalWidth<1200||!memo.classList.contains('shot'+plate%4)||!memo.src.endsWith('tape'+Math.floor(plate/4)+'.webp'))failures.push(['wrong image',i])
   inspect('.story,.storyPanel,.answer,.answer small,.story p,.incident h1,.story figcaption','memo '+i)
   if(document.querySelector('.storyPanel').getBoundingClientRect().bottom>=document.querySelector('footer').getBoundingClientRect().top)failures.push([i,'footer'])
 }
 window.testGuns=async()=>{
   const before=JSON.stringify(g.v)
   g.c.weapon='blade';g.c.range=false;go('armory');await settle()
   for(const w of weapons){
     const piece=document.querySelector('[data-preview="'+w.id+'"]')
     const target=piece.hasAttribute('tabindex')?piece:piece.querySelector('button')
     target.focus()
     const j=document.querySelector('.armFocus:not([hidden])')
     if(j.id!=='compare-'+w.id||g.c.weapon!=='blade')failures.push([w.id,'select'])
     inspect('.armFocus:not([hidden]),.armFocus:not([hidden]) h2,.armMatrix,.armFocus aside,.armEntry,.armRack aside,.armFocus:not([hidden]) p',w.id)
     if(j.querySelector('p').getBoundingClientRect().bottom>=j.querySelector('.armMatrix').getBoundingClientRect().top)failures.push([w.id,'description overlap'])
     if(j.querySelector(':scope>span').getBoundingClientRect().bottom>=j.querySelector('aside').getBoundingClientRect().top)failures.push([w.id,'comparison overlap'])
   }
   if(JSON.stringify(g.v)!==before)failures.push(['preview mutated save'])
 }
 window.testCore=async on=>{
   Object.assign(r,{stage:'victory',log:on?[...fragments]:[],secrets:+on,rescued:+on,records:on?3:0})
   go('core');await settle()
   inspect('.decision,.iris h1,.answers button','epilogue')
   if(document.querySelectorAll('.answers button:enabled').length!==(on?4:1))failures.push(['ending access',on])
 }
}
try{
 await go('?qa')
 await js('('+setup.toString()+')()')
 for(const [w,h,d] of [[1024,690,1],[1440,810,1],[1470,840,2],[2150,900,1]]){
  await size(w,h,d)
  await js('testGuns()')
  if(w===1440){
    await shot('gun-locked.png')
    const list=await js(`[...document.querySelectorAll('[data-preview]')].map(a=>{const r=a.getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.5,a.dataset.preview]})`)
    for(const [x,y,id] of list){
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y})
      await wait(32)
      if(id==='scatter'||id==='plasma')await shot('gun-'+id+'.png')
      assert.equal(await js(`document.querySelector('.armFocus:not([hidden])').id`),'compare-'+id)
    }
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:10,y:15})
  }
  await js('(async()=>{for(const poor of [0,1])for(let i=0;i<40;i++)await testMemo(i,poor)})()')
  await js('testMemo(0)')
  const key=await js('JSON.stringify(qa.g.v)')
  await js('document.querySelector(".viewFrame").click()')
  await expect('document.querySelector("dialog").open')
  if(w===1470)await shot('large.png')
  await esc()
  await expect('!document.querySelector("dialog").open && qa.g.page==="event"')
  assert.equal(await js('JSON.stringify(qa.g.v)'),key)
  for(const value of [false,true])await js('testCore('+value+')')
  if(w===1440)await shot('core.png')
  console.log(w,h,d,'checked')
 }
 await size()
 for(const i of [0,1,4,8,14,16,19,21,23,26,27,30,31,34,38,39]){
   await js('testMemo('+i+')')
   await shot('log'+i+'.png')
 }
 const failures=await js('checkLog')
 console.log(failures.slice(0,8))
 assert.equal(failures.length,0)
 console.log('PASS 320 event and clinic layouts, 44 previews, 8 core layouts, held items, modal and profile')
}finally{await close()}
