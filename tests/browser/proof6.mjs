import {go,js,send,size,shot,close,wait} from './chrome.mjs'
import {click,evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 const local=process.argv.includes('--file')
 await size(1440,840)
 if(local){
  const res=await send('Page.navigate',{url:new URL('../../archive6.html',import.meta.url).href})
  assert.ok(!res.errorText)
  for(let n=0;n<100&&!await js("location.protocol==='file:'&&document.readyState==='complete'");n++)await wait(60)
  assert.ok(await js("location.protocol==='file:'"))
 }else await go('archive6.html')
 for(const w of [1440,960,393]){
  await size(w,820)
  const frame=await evaluate(async()=>{
   await Promise.all([...document.images].map(x=>{x.loading='eager';return x.decode()}))
   const range=document.querySelector('#compare')
   range.value='71';range.dispatchEvent(new Event('input'))
   for(const a of document.querySelectorAll('a[href]')){
    if(location.protocol==='file:'||a.hostname!==location.hostname||a.port!==location.port)continue
    const response=await fetch(a.href,{method:'HEAD'})
    if(!response.ok)throw Error(a.href)
   }
   return [document.documentElement.scrollWidth,document.images.length,document.querySelector('#split').style.getPropertyValue('--at')]
  })
  assert.ok(frame[0]<=w&&frame[1]>=20&&frame[2]==='71%')
  console.log('PASS report',w,frame)
 }
 await size(1440,900)
 for(const scene of ['boss','effects','wave','normal']){
  await click('_button[data-scene="'+scene+'"]')
  const ok=await evaluate(async key=>{
   const images=[document.querySelector('#before'),document.querySelector('#after')]
   await Promise.all(images.map(x=>x.decode()))
   return images.every((x,j)=>x.src.endsWith(key+(j+5)+'.png')&&x.naturalWidth===1470*2&&x.naturalHeight===840*2)
  },scene)
  assert.ok(ok)
 }
 await js('window.scrollTo({top:0,behavior:"instant"})')
 await shot('proof.png')
 console.log('PASS 4 pairs')
}finally{await close()}
