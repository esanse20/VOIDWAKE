import {go,js,send,size,wait,close} from './chrome.mjs'
import {click,evaluate,page,tap,capture,at,shape} from './actions5.mjs'
import {hold,use} from './footsteps.mjs'
import assert from 'node:assert/strict'
const raw=()=>js('JSON.stringify({ ...localStorage })')
const bounds=()=>shape('practice','header,h1,h2,.lessons button,.lessonNotes,.drillWon,.training p,footer,footer button')
try{
 await size(1280,720);await go('?qa')
 await click('new');await click('start');await page('map')
 await go('?qa');const old=await raw();assert.ok(old.length>250)
 await capture('home');await click('practice');await bounds()
 await capture('reload')
 await click('rehearse');await page('battle')
 await tap('Escape','Escape');await click('retire');await page('practice')
 for(const id of ['reload','res','dash','link','cache']){
  if(id!=='reload')await click('study:'+id)
  await bounds()
  if(id==='link'){
   assert.equal(await js('document.querySelector("[data-a=rehearse]").disabled'),true)
   await click('mate:plate');await bounds()
   assert.equal(await js('document.querySelector("[data-a=rehearse]").disabled'),true)
   await click('mate:latch');await capture('link')
  }
  await click('rehearse');await page('battle')
  await at('qa.g.sim.t>.25')
  if(id==='reload'){
   await tap('KeyX');await tap('KeyX')
   await at('qa.g.sim.kit.loading===0')
   for(let j=0;j<4&&await js('!qa.g.sim?.stats.quick');j++){
    await tap('KeyX')
    await at('qa.g.sim.p.loading>.46');await tap('KeyX')
    await at('qa.g.sim.kit.loading===0')
   }
  }else if(id==='res'){
   await tap('KeyF');await at('qa.g.sim.ready');await capture('charge')
   await tap('KeyR');await tap('KeyF')
  }else if(id==='dash'){
   await at('qa.g.sim.warns.length===1')
   await capture('danger')
   for(let j=0;j<4&&await js('!qa.g.sim?.perfect');j++){
    await at('qa.g.sim.warns[0]?.time<.155')
    await tap('Space',' ');await wait(375)
   }
  }else if(id==='link'){
   await tap('KeyF');await wait(260);await tap('KeyC')
   await capture('vortex')
  }else{
   await evaluate(async()=>{
    const {yaw}=await import('./src/view.js'),{steering}=await import('./tests/fieldwork.js')
    const pick=steering(yaw)
    window.seekSite=label=>{
     const s=qa.g.sim,p=s.p,q=s.world.sites.find(q=>q.kind===label)
     const [x,z]=pick(s.toward(p,q)),keys=[]
     if(x)keys.push(x<0?'KeyA':'KeyD')
     if(z)keys.push(z<0?'KeyW':'KeyS')
     return {d:Math.hypot(p.x-q.x,p.z-q.z),keys,x:p.x,z:p.z,to:[q.x,q.z]}
    }
   })
   await tap('KeyE');await tap('KeyM');await page('survey');await capture('survey')
   await tap('KeyM')
   await use('relay');assert.equal(await js('qa.g.sim.world.sites.find(q=>q.kind==="cache").locked'),false)
   await capture('safe');await use('cache')
  }
  await page('debrief');await bounds()
  assert.equal(await raw(),old)
  await capture('done-'+id)
  console.log('PASS',id,await js('qa.g.c.solved[qa.g.c.lesson]'))
 }
 await click('home');await click('resume');await page('map')
 assert.equal(await raw(),old)
 assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0)
 console.log('PASS five drills protected active checkpoint')
}catch(e){
 await capture('fault');console.log(await js('[qa.g.page,qa.g.sim?.lesson,qa.g.sim?.p.x,qa.g.sim?.p.z]'));throw e
}finally{await hold();await close()}
