import {send,close,js,size,wait,shot} from './chrome.mjs'
import assert from 'node:assert/strict'
// Open the gallery exactly as the player would after unpacking both sibling folders.
const url=new URL('../../../VOIDWAKE-3D-3.0-Screenshots/index.html',import.meta.url).href
const key=async code=>{
 for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code,key:code,windowsVirtualKeyCode:({Escape:27,ArrowRight:39,ArrowLeft:37})[code]})
}
const click=selector=>js('document.querySelector('+JSON.stringify(selector)+').click()')
async function fit(label){
 await wait(60)
 const state=await js(`(async()=>{
  await document.fonts.ready
  const frames=[...document.querySelectorAll('img:not(#detailImage)')].filter(k=>k.getBoundingClientRect().width>0)
  return [innerWidth,document.documentElement.scrollWidth,
    ['Wake','Mark'].map(name=>document.fonts.check('16px '+name)),
    frames.filter(v=>Math.abs(v.clientWidth/v.clientHeight-16/9)>.03).length]
 })()`)
 console.log(label,state)
 assert.deepEqual(state,[state[0],state[0],[true,true],0])
}
async function drag(from,to){
 const r=await js(`(()=>{const b=document.getElementById('view').getBoundingClientRect();return [b.x,b.y,b.width,b.height]})()`)
 const pointer=async (type,frac)=>send('Input.dispatchMouseEvent',{type,x:Math.round(r[0]+r[2]*frac),y:Math.round(r[1]+r[3]*.54),button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1})
 await pointer('mousePressed',from)
 await pointer('mouseMoved',to)
 await pointer('mouseReleased',to)
 const value=await js('document.getElementById("split").valueAsNumber')
 console.log('drag',from,to,value)
 assert.ok(Math.abs(value-100*to)<2)
}
try{
 await size(1440,900)
 const nav=await send('Page.navigate',{url})
 assert.ok(!nav.errorText)
 await wait(620);await fit('desktop')
 assert.equal(await js('document.querySelectorAll("#tabs button").length'),12)
 await shot('desktop.png')
 await drag(.5,.31)
 await key('ArrowRight')
 assert.equal(await js('document.querySelector("#split").valueAsNumber'),32)
 for(const i of [100,0,50]){
  await click('[data-show="'+i+'"]')
  assert.equal(await js('document.querySelector("#split").valueAsNumber'),i)
 }
 console.log('pairs',await js(`(async()=>{
  for(const button of document.getElementById('tabs').children){
   button.click()
   await Promise.all(['past','now'].map(key=>document.getElementById(key).decode()))
   if(document.getElementById('past').naturalWidth!==1600||document.getElementById('now').naturalWidth!==1600)throw Error('wrong size')
  }
  return document.querySelectorAll('#tabs button').length
 })()`))
 await click('#tabs button:nth-child(3)')
 await shot('duel.png')
 await js('document.querySelector("#gallery").scrollIntoView()');await wait(180)
 await shot('tiles.png')
 await click('.photo')
 await key('ArrowLeft')
 assert.equal(await js('document.querySelector("#detailPos").textContent'),'23 / 23')
 await key('ArrowRight')
 assert.equal(await js('document.querySelector("#detailPos").textContent'),'01 / 23')
 await key('Escape')
 assert.ok(!await js('document.querySelector("dialog").open'))
 assert.equal(await js('document.querySelectorAll("details").length'),2)
 await click('summary')
 await click('details .photo')
 assert.equal(await js('document.querySelector("#detailPos").textContent'),'24 / 28')
 await click('#next')
 await shot('dialog.png')
 await click('#close')
 await click('summary')
 await click('details:last-child summary')
 await click('details:last-child .photo')
 assert.equal(await js('document.querySelector("#detailPos").textContent'),'24 / 29')
 await click('#close')
 await click('summary')
 await click('details:last-child .photo')
 assert.equal(await js('document.querySelector("#detailPos").textContent'),'29 / 34')
 await click('#close')
 assert.equal(await js(`(async()=>{
 const images=Array.from(document.querySelectorAll('.photo img'))
 for(const im of images){im.loading='eager';await im.decode();if(im.naturalWidth<1280)throw Error(im.src)}
 return images.length
 })()`),34)
 await js('scrollTo(0,0)')
 for(const [w,h] of [[1280,720],[1024,768],[820,1180],[390,844],[320,680],[760,400]]){
  await size(w,h);await fit(w)
  if(w===390){await shot('phone.png');await drag(.5,.78)}
  await click('.photo')
  const box=await js('(()=>{const d=document.querySelector("dialog");return [d.clientWidth,d.scrollWidth,d.clientHeight,d.scrollHeight]})()')
  console.log('dialog',box)
  assert.ok(box[1]<=box[0]+1)
  await click('#close')
 }
 console.log('PASS local gallery, 58 original frames, keyboard, mouse, spoiler isolation, responsive screens')
}finally{await close()}
