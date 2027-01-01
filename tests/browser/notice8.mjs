import {go,close,js,size,shot} from './chrome.mjs'
import {click,at,page,evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
const marks=()=>js('[...document.querySelectorAll("button[data-notice]")].map(b=>b.dataset.a).sort()')
try{
 await size(1440,810);await go('?qa');await page('home')
 assert.deepEqual(await marks(),[])
 await evaluate(()=>{
  const v=qa.g.v
  v.data=4;v.medals=[0]
  v.settings.cards=false
  v.lessons8={seen:['beacon'],waiting:[]}
  localStorage.setItem('voidwake.rift.3d.v9',JSON.stringify(v))
 })
 await go('?qa');await page('home')
 assert.deepEqual(await marks(),['academy','codex','fieldbook','hangar'])
 await shot('attention8.png')
 await click('hangar');await click('back');await click('academy');await click('back')
 assert.deepEqual(await marks(),['codex','fieldbook'])
 await click('codex');await click('tab:2');await click('back')
 await click('fieldbook')
 const guide="document.querySelector('#fieldbook iframe')?.contentDocument"
 await at(guide+"?.querySelector('[data-v=training][data-new]')")
 await js(guide+".querySelector('[data-v=training]').click()")
 await at("!document.querySelector('[data-a=fieldbook][data-notice]')")
 await js("document.querySelector('#fieldbook').close()")
 await go('?qa');await page('home')
 assert.deepEqual(await marks(),[])
 console.log('4 sections viewed, acknowledged and persisted across reload')
}finally{await close()}
