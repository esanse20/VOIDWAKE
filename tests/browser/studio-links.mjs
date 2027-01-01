// Switching exhibits can be faster than Chrome can commit a same-document
// navigation. The visible selection must stay immediate, the deep link must
// settle on the most recent selection, and a real hash change must win.
import {go,js,send,close,wait} from './chrome.mjs'
import {at,evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
  window.recordLinks={attempts:0,skipped:0}
  const write=history.replaceState.bind(history)
  history.replaceState=(state,title,url)=>{
   recordLinks.attempts++
   write(state,title,url)
   if(location.hash!==url)recordLinks.skipped++
  }
 })()`})
 await go('studio/#signs/m1')
 const before=await js('JSON.stringify(localStorage)')
 await evaluate(()=>{
  const pick=id=>document.querySelector('[data-item="'+id+'"]').click()
  for(let i=0;i<232;i++){
   const id=i%2?'m2':'m3'
   pick(id)
   if(document.querySelector('#shelf button[aria-pressed=true]').dataset.item!==id)throw Error('Viewer did not change')
  }
  document.querySelector('[data-group="crew"]').click()
  pick('ghost')
 })
 await wait(350)
 const state=await js('({hash:location.hash,name:document.getElementById("name").textContent,...recordLinks})')
 console.log('Rapid selection',JSON.stringify(state))
 assert.equal(state.name,'Призрак')
 assert.equal(state.hash,'#crew/ghost')
 assert.equal(state.skipped,0)
 await js(`document.querySelector('[data-item="titan"]').click();document.querySelector('[data-item="sniper"]').click();location.hash='#crew/engineer'`)
 await at('document.getElementById("name").textContent==="Инженер"')
 await wait(350)
 assert.equal(await js('location.hash'),'#crew/engineer')
 for(const [role,name] of [['cryo','Крионик'],['marrow','Биоморф'],['diver','Водолаз'],['beacon','Связист']]){
  await js("location.hash='#crew/"+role+"'")
  await at('document.getElementById("name").textContent==='+JSON.stringify(name))
  await js("location.hash='#fx/res-"+role+"'")
  await at('document.querySelector("#shelf button[aria-pressed=true]")?.dataset.item==='+JSON.stringify('res-'+role))
 }
 assert.equal(await js('JSON.stringify(localStorage)'),before)
 console.log('PASS rapid selection and manual URL navigation')
}finally{await close()}
