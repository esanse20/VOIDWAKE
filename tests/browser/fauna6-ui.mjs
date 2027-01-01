import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {js,send,size,go,close,shot,wait} from './chrome.mjs'

async function verify(){
 const id=k=>document.getElementById(k)
 const buttons=[...id('list').querySelectorAll('button')]
 const modes=[...document.querySelectorAll('[data-mode]')]
 const cv=document.createElement('canvas'),p=cv.getContext('2d',{willReadFrequently:true})
 cv.width=cv.height=128
 function extract(img){
  if(img.naturalWidth!==640||img.naturalHeight!==640)throw Error('Missing '+img.src)
  p.clearRect(0,0,128,128);p.drawImage(img,0,0,128,128)
  const pixels=p.getImageData(0,0,128,128).data
  let body=0,edge=0
  for(let i=3;i<pixels.length;i+=4)if(pixels[i]>60){
   body++
   const x=(i>>2)%128,y=i>>9
   if(x<2||y<2||x>125||y>125)edge++
  }
  if(body<1400||edge)throw Error('Coverage '+img.src+' '+body+' '+edge)
  return pixels
 }
 let count=0,minDiff=128*128
 for(const button of buttons){
  button.click()
  for(const mode of modes){
   mode.click()
   if(mode.getAttribute('aria-pressed')!=='true'||id('name').textContent!==button.title)throw Error('Switch')
   const both=[id('old'),id('current')]
   await Promise.all(both.map(img=>img.decode()))
   const [a,b]=both.map(extract)
   let changed=0
   for(let j=0;j<a.length;j+=4){
    const value=(buf,i)=>buf[i]*(buf[j+3]/255)
    if([0,1,2].some(k=>Math.abs(value(a,j+k)-value(b,j+k))>28))changed++
   }
   if(changed<108)throw Error('Similar images '+both[0].src+' '+changed)
   minDiff=Math.min(changed,minDiff);count++
  }
 }
 return {count,minDiff}
}
const fits='document.documentElement.scrollWidth<=innerWidth+1'
try{
 await go('fauna6/')
 await shot('hound.png')
 const report=await js('('+verify.toString()+')()')
 assert.equal(report.count,63)
 console.log('Gallery',JSON.stringify(report))
 assert.equal(await js(fits),true)
 await js("document.getElementById('overlay').click()")
 await js("document.getElementById('range').value=37;document.getElementById('range').dispatchEvent(new Event('input'))")
 assert.equal(await js("getComputedStyle(document.getElementById('compare')).getPropertyValue('--pct')"),'37%')
 await shot('aligned.png')
 await js("document.getElementById('overlay').click()")
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight'})
 assert.equal(await js('location.hash'),'#hound/2')
 await js("document.getElementById('group').click()")
 assert.equal(await js('location.hash'),'#sentinel/2')
 await js("document.getElementById('prev').click()")
 assert.equal(await js('location.hash'),'#maw/2')
 for(const [w,h] of [[1024,728],[780,720],[393,852],[320,680]]){
  await size(w,h);await wait(100)
  assert.equal(await js(fits),true,'Overflow '+w)
  if(w===393){
   assert.equal(await js("(()=>{const r=document.querySelector('[aria-current=true]').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})()"),true)
   await shot('phone.png')
  }
 }
 await size()
 await go('fauna6/index.html#heart/1')
 assert.equal(await js("document.getElementById('name').textContent"),'Сердце мёртвой планеты')
 await shot('heart.png')
 await go('studio/#boss/heart')
 assert.equal(await js("location.hash.startsWith('#boss/heart')"),true)
 const path=new URL('../../fauna6/index.html',import.meta.url)
 await send('Page.navigate',{url:path.href})
 await wait(660)
 assert.equal(await js('location.protocol'),'file:')
 assert.equal(await js("document.getElementById('current').naturalWidth"),640)
 await js("document.getElementById('next').click()")
 assert.equal(await js('location.hash'),'#orb/1')
 console.log('UI OK',fileURLToPath(path).split('/').slice(-2).join('/'))
}finally{await close()}
