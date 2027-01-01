import {go,js,send,size,wait,shot,close} from './chrome.mjs'
import {click,tap,at,page,evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
const dialog='document.querySelector("#lesson8[open]")'
const until=async()=>at('!!'+dialog)
try{
 await size(1440,810);await go('?qa')
 await click('new');await click('role:sniper');await click('_#seed')
 await send('Input.insertText',{text:'ВЕГА-1'})
 await click('start');await page('map');await click('_.node.active button[title="Зачистка"]');await click('enter');await page('battle')
 await until()
 const head=await js(dialog+'.dataset.lesson')
 const frozen='[qa.g.sim.t,qa.g.sim.p.hp,qa.g.sim.p.shield,qa.g.sim.p.x,qa.g.sim.p.z,qa.g.sim.shots]'
 const ref=await js(frozen)
 const frames=await evaluate(async()=>{
  const cost=[],frame=()=>new Promise(r=>requestAnimationFrame(r))
  let t=await frame()
  for(let n=0;n<100;n++){const q=await frame();cost.push(q-t);t=q}
  return cost
 })
 await tap('KeyF');await tap('KeyW');await tap('KeyM')
 assert.deepEqual(await js(frozen),ref)
 assert.equal(await js("document.querySelectorAll('dialog[open]').length"),1)
 await shot('first8.png')
 await click('_[data-learn="ok"]')
 await at('qa.g.sim.t>'+ref[0])
 assert.ok(await js('qa.g.v.lessons8.seen.includes('+JSON.stringify(head)+')'))
 await go('?qa');await click('resume');await page('battle');await wait(700)
 assert.notEqual(await js(dialog+'?.dataset.lesson'),head)
 if(await js('!!'+dialog))await click('_[data-learn="skip"]')
 await tap('Escape','Escape');await page('pause')
 await click('fieldbook')
 await at("document.querySelector('#fieldbook iframe')?.contentDocument?.querySelector('[data-v=training]')")
 await js("document.querySelector('#fieldbook iframe').contentDocument.querySelector('[data-v=training]').click()")
 await wait(300)
 assert.ok(await js("!!document.querySelector('#fieldbook iframe').contentDocument.querySelector('.lessonFilm video')"))
 await shot('replay8.png')
 await js("document.getElementById('fieldbook').close()")
 await click('settings');await click('resetLessons');await click('back')
 assert.ok(await js('qa.g.v.lessons8.seen.length>0'))
 await click('resetLessons');await click('clearLessons')
 assert.ok(await js('!qa.g.v.lessons8?.seen.length'))
 console.log('CARDS',JSON.stringify({head,frames,ref}))
}finally{await close()}
