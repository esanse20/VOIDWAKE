// The same driver runs once on each loopback origin. Plates are captured
// in Chrome. No overlay, image reconstruction or injected interface.
import {go,close,js,size,wait,send} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {plate} from './bookShot7.mjs'
import {evaluate,click,tap,page} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1470,840,2)
 await go('?qa')
 const version=await js('document.querySelector("[name=application-version]").content')
 assert.ok(['6.0','7.0'].includes(version))
 const wide=[]
 const capture=async (name,meta={})=>{
   const state=await evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].filter(im=>im.getClientRects().length&&im.src).map(im=>im.decode()))
    const {g,stage}=qa,s=g.sim
    return {screen:g.page,viewport:[innerWidth,innerHeight,devicePixelRatio],quality:g.v.settings.quality,
     hp:s?.p.hp,t:s?.t,room:s?.world?.complex?.current?.id,lost:stage.gl.getContext().isContextLost(),
     hidden:document.hidden,overflow:document.documentElement.scrollWidth>innerWidth+1,
     liftOpacity:document.querySelector('#transit')?.style.opacity,
     scroll:[document.documentElement.scrollWidth,innerWidth,getComputedStyle(document.documentElement).overflow,getComputedStyle(document.body).overflow],
     outside:[...document.querySelectorAll('body *')].filter(o=>o.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(o=>[o.tagName,o.id,o.getAttribute('class'),o.getBoundingClientRect().right])}
   })
   assert.ok(!state.hidden&&!state.lost,JSON.stringify(state))
   if(state.overflow){
    // 6.0 has a known oversized transparent lift layer. The separate
    // passageUi7 fixture proves exactly which layer causes its extent.
    if(version==='6.0'&&state.liftOpacity==='0'&&state.outside.some(row=>row[1]==='transit')&&state.scroll[2]==='hidden'&&state.scroll[3]==='hidden'){
      // A scissored fixed canvas can be larger than the window without
      // adding any scroll area. Isolate the hidden lift for one layout.
      state.legacyFade=await evaluate(()=>{
       const el=document.querySelector('#transit'),saved=el.hidden
       try{
        el.hidden=true
        return document.documentElement.scrollWidth===innerWidth&&document.documentElement.scrollHeight===innerHeight
       }finally{el.hidden=saved}
      })
    }
    if(!state.legacyFade)wide.push([name,state.scroll,state.outside])
   }
   assert.deepEqual(state.viewport,[1470,840,2])
   await wait(180)
   if(name==='reward'){
    // Both editions stagger their three cards. Do not compare a readable
    // caption with a card that is still fading in.
    const all=await evaluate(async()=>{
     const cards=[...document.querySelectorAll('.card')]
     await Promise.all(cards.flatMap(c=>c.getAnimations()).map(a=>a.finished))
     return cards.map(c=>getComputedStyle(c).opacity)
    })
    assert.deepEqual(all,['1','1','1'])
   }
   await plate('compare-'+name+version[0],'compare')
   console.log('PLATE',JSON.stringify({name,version,...meta,...state}))
 }
 // Follow the same controls on a fresh save and an unmodified starting suit.
 await capture('home')
 await click('new');await wait(390);await capture('outfit')
 await click('_#seed');await send('Input.insertText',{text:'ВЕГА-1'})
 await click('start')
 await click('_.node.active button[title="Зачистка"]')
 await capture('route',{seed:'ВЕГА-1'})
 await click('enter');await page('battle')
 await evaluate(async()=>{
  const next=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='frame'?0:next(f)
  await new Promise(resolve=>next(()=>next(resolve)))
  const {g,stage,tick}=qa,s=g.sim
  const {deliberate}=await import('./tests/choices.js')
  const {refresh}=await import('./src/ui.js')
  window.advancePlate=(point)=>{
   for(let n=0;n<8000&&!s.done;n++){
    if(point==='threshold'&&s.nearestLock?.q>0)break
    if(point==='encounter'&&s.enemies.some(e=>!e.death&&e.hp>0))break
    if(point==='clear'&&s.complete)break
    tick(s,deliberate(s))
   }
   for(let k=0;k<6;k++)stage.draw(s,1/12,g.v.settings)
   refresh(g,stage)
   return {door:s.nearestLock?.q,active:s.enemies.length,done:s.done,complete:s.complete}
  }
 })
 for(const phase of ['threshold','encounter','clear','end']){
  const info=await js('advancePlate("'+phase+'")')
  if(phase==='end'){assert.equal(info.done,'reward');break}
  if(phase==='threshold')assert.ok(info.door>0)
  if(phase==='encounter')assert.ok(info.active)
  if(phase==='clear')assert.ok(info.complete)
  await capture(phase,info)
  if(phase==='clear'){
   await tap('KeyM');await page('survey');await capture('deck');await tap('KeyM');await page('battle')
  }
 }
 await js('qa.transition()');await page('reward')
 await capture('reward',{seed:'ВЕГА-1'})
 await click('_[data-a^="take:"]');await page('map');await click('enter');await page('battle')
 await tap('Escape','Escape');await click('abort');await click('retire')
 await page('report');await capture('report',{seed:'ВЕГА-1'})
 assert.equal(await js('testOutputGain(qa.bus.ctx)'),0)
 // A second document isolates comparison drills from the previous clock.
 await go('?qa')
 await evaluate(setupControlled)
 for(const [name,index] of [['reactor',24],['med',11],['dorm',57],['canteen',52],['ice',21],['coolant',46],['storage',226],['cargo',23],['nest',12],['workshop',103]]){
  const row=await evaluate(async index=>{
   const {localize}=await import('./src/compartments.js'),{observe}=await import('./src/discovery.js')
   const plan=await take.startRoom({seed:'СМЕНА-'+index,sector:index%5,kind:'battle',role:'vanguard',weapon:'blade',quality:2})
   const {s}=take
   Object.assign(s.p,{x:0,z:3.72});s.move(s.p,0,0);s.resetCamera=true;localize(s);observe(s)
   const c=s.world.complex.current
   await take.settle(5)
   return {seed:plan.seed,sector:s.sector,role:plan.role,kind:plan.kind,
     pos:[s.p.x,s.p.z],title:c.title,style:c.style,plan:c.plan,
     props:s.obstacles.filter(o=>s.world.complex.at(o)===c).length}
  },index)
  await capture(name,row)
 }
 for(const i of [0,4]){
   const plan=await evaluate(async sector=>{
    const row=await take.startRoom({seed:'ШТОРМ-04',sector,kind:'boss',role:'sniper',weapon:'rifle',quality:2,charge:0})
    take.advance(126,6);await take.settle(3)
    return {seed:row.seed,sector,role:row.role,kind:row.kind,obstacles:take.s.obstacles.length}
   },i)
   await capture('boss'+i,plan)
 }
 assert.deepEqual(wide,[])
 console.log('PASS paired frames',version)
}finally{await close()}
