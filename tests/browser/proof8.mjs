import {go,js,send,size,shot,close,wait} from './chrome.mjs'
import {click,evaluate,at} from './actions5.mjs'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const local=process.argv.includes('--file')
async function load(path){
 if(local){
  const res=await send('Page.navigate',{url:new URL('../../'+path,import.meta.url).href})
  assert.ok(!res.errorText)
  await at('location.pathname.endsWith("/'+path+'")&&document.readyState==="complete"')
 }else await go(path)
 await js('document.fonts.ready.then(()=>true)')
}
try{
 await size(1440,840);await load('report.html')
 const links=await js('[...document.querySelectorAll("a[href]")].map(b=>b.getAttribute("href"))')
 for(const url of links){
  if(url.startsWith('#'))assert.ok(await js('!!document.querySelector('+JSON.stringify(url)+')'))
  else if(url.startsWith('http'))assert.equal(url,'http://127.0.0.1:8800/')
  else assert.ok(existsSync(new URL('../../'+url,import.meta.url)),url)
 }
 assert.ok(await js('document.querySelectorAll("#selectors button").length===5&&document.querySelectorAll("#contracts tbody tr").length===6'))
 if(process.argv.includes('--final'))assert.ok(await js('document.querySelectorAll("#measure tbody tr").length>=5'))
 await shot('report8.png')
 for(const w of [1440,1024,768,390,320]){
  await size(w,820)
  for(let n=1;n<=5;n++){
   await click('_#selectors button:nth-child('+n+')',25)
   const result=await js('(async()=>{await Promise.all([...document.images].map(x=>x.decode()));const b=document.querySelector("#selectors [aria-pressed=true]");return [document.body.scrollWidth<=innerWidth,b.innerText.endsWith(document.querySelector("#results h3").innerText)]})()')
   const sectorPhoto=['quarantine.png','shaft.webp','nest.webp','cargo-deck.webp','reactor.webp'][n-1]
   assert.equal(await js('document.querySelector("#battle").currentSrc.split("/").pop()'),sectorPhoto)
   assert.deepEqual(result,[true,true],w+' sector '+n)
  }
 }
 await size(1440,840)
 await load('protocol8/navigation.html')
 assert.equal(await js('document.querySelectorAll("option").length'),3)
 for(let i=0;i<3;i++){
  const route=await evaluate(i=>{
   const choose=document.querySelector('select')
   choose.selectedIndex=i;choose.dispatchEvent(new Event('change'))
   return [choose.value,document.querySelector('input').max]
  },i)
  assert.ok(+route[1]>75)
  await wait(210);await shot('track'+i+'.png')
 }
 await click('_button')
 const frame=await js('document.querySelector("input").value');await wait(250)
 assert.equal(await js('document.querySelector("input").value'),frame)
 await load('protocol8/lessons.html')
 const count=await js('document.querySelectorAll("aside button").length')
 assert.ok(count>=12)
 for(let i=0;i<count;i++){
  await click('_aside button:nth-child('+(i+1)+')',30)
  assert.ok(await js('document.querySelector("aside [aria-pressed=true]").innerText===document.querySelector(".teach h2").innerText&&document.querySelector(".teach svg").getAnimations({subtree:true}).length>0'))
 }
 await size(375,780)
 assert.ok(await js('document.body.scrollWidth<=innerWidth'))
 console.log('PASS',local?'file':'HTTP',links.length,'links, 25 sector views, 3 recorded routes, '+count+' examples')
}finally{await close()}
