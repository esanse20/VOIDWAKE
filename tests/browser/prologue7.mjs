// Fresh, isolated browser. Actual selector clicks. Fixed-step combat between
// screenshots, live game menus. Independent of the renderer soak test.
import {plate} from './bookShot7.mjs'
import {go,js,send,size,close,wait} from './chrome.mjs'
import {click,tap,shape,at,page,evaluate,capture} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 const range=process.argv.includes('--marksman')
 if(range){assert.ok(!process.argv.includes('--book'));await size(960,540,1)}
 else await size(1152,720,2)
 await go('?qa')
 assert.equal(await js('qa.g.v.total'),0)
 await click('new');await capture('crew');await plate('pilot-crew')
 if(range)await click('role:sniper')
 await click('_#seed');await send('Input.insertText',{text:'ВЕГА-1'});await click('start')
 const grid=process.argv.includes('--grid')
 await click(grid?'_.node.active button[title="Лаборатория"]':'_.node.active button[title="Зачистка"]')
 await capture('course');await plate('pilot-course');await click('enter');await page('battle')
 await evaluate(async()=>{
  const req=requestAnimationFrame
  window.requestAnimationFrame=f=>f.name==='frame'?0:req(f)
  await new Promise(resolve=>req(()=>req(resolve)))
  const {deliberate}=await import('./tests/choices.js'),{holdPosition}=await import('./tests/threshold7.js')
  const {refresh}=await import('./src/ui.js')
  const {g,stage,tick}=qa
  window.advance=(mode)=>{
   const s=g.sim,h=s.world.complex
   const frame=()=>{for(let j=0;j<4;j++)stage.draw(s,1/6,g.v.settings);refresh(g,stage)}
   const report=()=>({mode,time:s.t,door:s.nearestLock?.q,room:h.current.k,contacts:s.enemies.length,done:s.done,hint:document.querySelector('#hint').textContent})
   for(let j=0;j<9000&&!s.done;j++){
    if(mode==='begin'||mode==='hatch'&&s.nearestLock?.q>0||mode==='open'&&s.nearestLock?.q>=.99||mode==='combat'&&s.enemies.length||mode==='clear'&&s.complete)break
    tick(s,holdPosition(s,deliberate(s)))
   }
   frame();return report()
  }
 })
 for(const phase of ['begin','hatch','open','combat','clear','end']){
  const data=await js('advance("'+phase+'")');console.log(JSON.stringify(data))
  if(phase==='end')break
  if(phase==='begin')assert.match(data.hint,/WASD/)
  if(phase==='hatch'||phase==='open')assert.match(data.hint,/открывается сама/)
  if(phase==='combat'&&!grid)assert.match(data.hint,/ЛКМ|Рывок|Фронт/)
  if(phase==='combat'&&range){
   assert.match(data.hint,/на ходу.*ЛКМ/)
   assert.ok(await js('(()=>{const el=document.querySelector("#hint"),r=el.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>innerHeight*.55&&r.bottom<innerHeight&&el.scrollWidth<=el.clientWidth+1})()'))
  }
  await capture(phase);await plate('pilot-'+phase)
  if(phase==='clear'||phase==='begin'){await tap('KeyM');await page('survey');await capture(phase+'-map');await tap('KeyM')}
 }
 await js('qa.transition()');await page('reward');await capture('gift');await plate('pilot-gift')
 await click('_[data-a^="take:"]');await page('map');await capture('fork');await plate('pilot-fork')
 await click('enter');await page('battle')
 await tap('Escape','Escape');await click('abort');await click('retire')
 await page('report');await capture('end');await plate('pilot-end')
 const slip=await js('JSON.stringify(qa.g.result.receipt7)')
 await click('recTab:profile');await capture('payout');await plate('pilot-payout')
 await shape('Новые открытия','.details7 .new7,.profile7 article,footer button,.recTabs button')
 await click('academy');await click('course:hull');await click('learn:hull');await click('back')
 assert.equal(await js('JSON.stringify(qa.g.result.receipt7)'),slip)
 await click('home');await click('history');await capture('history');await plate('pilot-history')
 await click('inspect:0');await click('recTab:profile')
 assert.equal(await js('JSON.stringify(qa.g.v.history[0].receipt7)'),slip)
 assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0)
}finally{await close()}
