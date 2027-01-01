import {go,close,size,js,send,wait} from './chrome.mjs'
import {click,evaluate,page,shape,capture,at,tap} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1280,720);await go('?qa')
 const layouts=await evaluate(async()=>{
  const {start}=await import('./src/run.js'),{modules,weapons}=await import('./data/gear.js')
  const {reward}=await import('./src/routeUi.js'),{circuits}=await import('./data/circuits.js')
  const r=start('КОРПУС'),root=document.querySelector('main'),over=[]
  await document.fonts.ready
  let cases=0
  r.stage='reward';r.last={kills:11,seconds:98};r.prize=110;r.node={kind:'battle'}
  for(const id of [...modules.map(x=>x.id),...weapons.map(w=>'gun-'+w.id)]){
   for(const full of [0,1]){
    r.offers=[id]
    const c=circuits.find(q=>q.a.includes(id)||q.b.includes(id))
    const other=c?.a.includes(id)?c?.b:c?.a
    const list=[...(other||[]),...modules.map(x=>x.id)].filter(k=>modules.some(m=>m.id===k&&k!==id))
    r.mods=[...new Set(list)].slice(0,full?12:3)
    r.cargo=full?[...new Set(list)].slice(12,18):[]
    root.innerHTML=reward({r});cases++
    const a=root.querySelector('.lootCard'),b=a.querySelector('small'),d=a.querySelector('.lootDetail')||a.querySelector('p')
    const gap=b.getBoundingClientRect().top-d.getBoundingClientRect().bottom
    if(gap<2||a.scrollHeight>a.clientHeight+3||a.scrollWidth>a.clientWidth+3)over.push([id,full,gap,a.scrollHeight-a.clientHeight,a.scrollWidth-a.clientWidth])
   }
  }
  qa.render()
  return {cases,over}
 })
 console.log('cards',layouts.cases,'overflows',layouts.over.length,layouts.over.slice(0,9))
 const [initial,removed]=await evaluate(async()=>{
  const {start,route,enter}=await import('./src/run.js')
  const {modules}=await import('./data/gear.js')
  const r=qa.g.v.run=start('ПЛАТА')
  enter(r,route(r)[0].find(x=>x.kind==='battle').id)
  r.stage='reward';r.last={kills:14,seconds:57};r.prize=135
  r.mods=['notch',...modules.slice(0,11).map(x=>x.id)]
  r.cargo=modules.slice(11,17).map(x=>x.id)
  r.offers=['latch','clock','gun-rail'];r.credits=1550;r.parts=16
  qa.go('reward')
  return [JSON.stringify(r),r.cargo[1]]
 })
 await capture('offer')
 await tap('Tab','Tab')
 await at('!document.querySelector("#focusHelp").hidden')
 await capture('keyboard')
 await click('distribution');await page('distribution')
 await shape('weights','header,h1,.distributionGrid article,footer,footer button')
 await capture('weights');await tap('Escape','Escape');await page('reward')
 assert.equal(initial,await js('JSON.stringify(qa.g.r)'))
 await click('take:latch');await page('cargoChoice')
 await shape('choice');await capture('overflow')
 await tap('Escape','Escape');await page('reward')
 assert.equal(initial,await js('JSON.stringify(qa.g.r)'))
 await click('take:latch');await click('tradeIn:'+removed)
 await page('map');assert.equal(await js('qa.g.r.cargo[1]'),'latch')
 await click('supplies');await shape('stock');await capture('stock')
 await click('provision:tune');await click('stock:reserve');await click('reclaimPick:latch');await capture('recycle')
 await click('reclaim:latch')
 assert.deepEqual(await js('[qa.g.r.contour.keys,qa.g.r.honing.blade,qa.g.r.cargo.length]'),[1,'rip',5])
 await click('back')
 await evaluate(async()=>{
  const {route}=await import('./src/run.js')
  const {g}=qa,r=g.v.run
  r.sector=4;r.cleared=39;r.depth=7;r.path=[]
  for(const row of route(r).slice(0,-1))r.path.push(row[1].id)
  r.contour.grid=-2;r.hp=47
  r.weapon='rail';r.inventory.push('rail')
  qa.go('map')
 })
 await click('supplies');await shape('duel')
 await capture('duel')
 await click('provision:grid');await click('provision:guard')
 assert.equal(await js('document.querySelector(\'[data-a="provision:raid"]\').disabled'),true)
 await click('back');await click('ledger');await click('leaf:notes');await capture('expenses')
 await send('Page.reload',{ignoreCache:true});await at('window.qa&&qa.g.page==="home"')
 await click('resume');await page('map')
 assert.deepEqual(await js('[qa.g.r.depth,qa.g.r.support,qa.g.r.accounts.scrapped]'),[7,'guard',2])
 assert.deepEqual(layouts.over,[])
 console.log('PASS cancellation, replacement, tuning, salvage press, supply, guarding a boss and transfer after reload')
}finally{await close()}
