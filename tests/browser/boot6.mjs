// Use plain player URL. Record times inside each page, independent of go() polling.
import {go,js,send,size,wait,close} from './chrome.mjs'
import assert from 'node:assert/strict'
try{
 await size(1470,840,2)
 await send('Network.enable')
 await send('Network.setCacheDisabled',{cacheDisabled:true})
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`
 window.addEventListener('load',async()=>{
  while(!document.body.classList.contains('home')||!document.querySelector('[data-a=new]'))await new Promise(r=>requestAnimationFrame(r))
  await document.fonts.ready
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  window.firstMenu=performance.now()
 },{once:true})`})
 for(let n=0;n<5;n++){
  await go()
  for(let tries=0;tries<80&&!await js('window.firstMenu');tries++)await wait(60)
  const data=await js(`({
    version:document.querySelector('[name=application-version]').content,
    load:performance.getEntriesByType('navigation')[0].loadEventEnd,
    paint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    menu:window.firstMenu
  })`)
  assert.ok(data.menu>0&&data.load>0&&data.paint>0)
  console.log('BOOT '+JSON.stringify(data))
 }
}finally{await close()}
