import {go,close,size,js,send,wait} from './chrome.mjs'
import {click,evaluate,page,shape,capture,at,tap} from './actions5.mjs'
import assert from 'node:assert/strict'
async function reloadAtHome(){
 const old=await js('performance.timeOrigin')
 await send('Page.reload',{ignoreCache:true})
 await at('performance.timeOrigin!=='+old+'&&window.qa&&qa.g.page==="home"&&document.readyState==="complete"')
 await settleHome()
}
async function settleHome(){
 // A menu button can still be moving when scripts finish during a hard reload.
 await evaluate(async()=>{
  await document.fonts.ready
  await Promise.all(document.getAnimations().filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished.catch(()=>{})))
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 })
}
try{
 await size(1280,720);await go('?qa')
 await click('new');await capture('hangar5')
 await click('brief');await page('brief');await capture('config');await shape('start')
 await click('style:runner');await click('btab:rules')
 assert.equal(await js('document.querySelectorAll(\'[data-a^="rule:"]:enabled\').length'),0)
 await click('btab:duty');await click('duty:tuner')
 await click('back');await click('start');await page('map')
 assert.deepEqual(await js('[qa.g.r.specialty,qa.g.r.contract,qa.g.r.protocols]'),['runner','tuner',[]])
 await reloadAtHome()
 await click('resume');await page('map')
 assert.equal(await js('qa.g.r.specialty'),'runner')
 const {faults,states}=await evaluate(async()=>{
  let states=0
  const {roles,weapons,modules}=await import('./data/gear.js')
  const {matching}=await import('./data/styles.js')
  const {dossiers}=await import('./src/briefing.js')
  const {protocols}=await import('./data/expedition.js')
  const {v,c}=qa.g,root=document.querySelector('main'),over=[]
  await document.fonts.ready
  const save={...v,wins:1}
  for(const hero of roles)for(const m of matching(hero.id))for(const tab of ['style','duty','rules','book']){
   states++
   root.innerHTML=dossiers({v:save,c:{...c,role:hero.id,weapon:hero.weapon,specialty:m.id,contract:'abyss',protocols:Object.keys(protocols),brief:tab}})
   for(const node of root.querySelectorAll('.briefTiles,button,h1,h2,.briefSide')){
    if(node.clientWidth&&node.scrollWidth>node.clientWidth+4||node.clientHeight&&node.scrollHeight>node.clientHeight+6)over.push([m.id,tab,node.className,node.scrollWidth-node.clientWidth,node.scrollHeight-node.clientHeight])
   }
   const info=root.querySelector('.briefSide')
   if(info.querySelector('p:last-of-type').getBoundingClientRect().bottom>=info.querySelector('button').getBoundingClientRect().top)over.push([m.id,'reset'])
  }
  qa.render()
  return {faults:over,states}
 })
 assert.equal(states,10*2*4)
 console.log('layout',faults.length,faults.slice(0,5))
 await evaluate(async()=>{
  const {g}=qa
  g.v.wins=1;g.v.total=1
  g.v.roles=(await import('./data/gear.js')).roles.map(o=>o.id)
  g.v.run=null;qa.go('home')
 })
 await settleHome()
 // The day preview must not leak the previous configuration into a
 // custom seed. Exercise both cancellation and switching by editing text.
 await click('new');await click('role:sniper')
 await click('_#seed');await send('Input.insertText',{text:'СЕВЕР-3'})
 await click('level');await click('brief');await click('style:plot')
 await click('btab:rules');await click('rule:shift')
 await click('btab:duty');await click('duty:tuner');await click('back')
 const preset=()=>js('[qa.g.c.daily,qa.g.c.role,qa.g.c.weapon,qa.g.c.level,qa.g.c.seed,qa.g.c.specialty,qa.g.c.contract,qa.g.c.protocols,document.querySelector("[data-a=brief]").disabled]')
 const before=await preset()
 assert.deepEqual(before,[false,'sniper','rifle',1,'СЕВЕР-3','plot','tuner',['shift'],false])
 await click('daily')
 const code=await js('qa.g.c.seed')
 assert.match(code,/^\d{4}-\d{2}-\d{2}$/)
 assert.deepEqual(await preset(),[true,'vanguard','blade',0,code,'','',[],true])
 await click('daily');assert.deepEqual(await preset(),before)
 await click('daily');await click('_#seed')
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'a',code:'KeyA',modifiers:4,commands:['selectAll']})
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',modifiers:4})
 await send('Input.insertText',{text:'ЯДРО'})
 await send('Input.insertText',{text:'-7'})
 assert.equal(await js('document.activeElement.id'),'seed')
 assert.deepEqual(await preset(),[false,'vanguard','blade',0,'ЯДРО-7','','',[],false])
 await click('brief');await page('brief');await click('back');await click('start')
 await page('map')
 assert.deepEqual(await js('[qa.g.r.daily,qa.g.r.seed,qa.g.r.specialty,qa.g.r.contract,qa.g.r.protocols]'),[false,'ЯДРО-7','','',[]])
 console.log('PASS day preview round trip, manual seed edit, keyboard focus and clean launch')
 await js('qa.g.v.run=null;qa.go("home")');await settleHome()
 await click('new');await click('role:engineer');await click('brief');await click('style:skiff')
 await capture('caravan')
 await click('btab:duty');await click('duty:medic');await capture('contracts')
 await click('btab:rules')
 for(const id of ['outage','shift','salvage','hounds'])await click('rule:'+id)
 await capture('abyss');await click('back');await capture('equipped');await click('start')
 await page('map')
 assert.equal(await js('qa.g.r.protocols.length'),4)
 await click('ledger');await capture('log');await click('back')
 await evaluate(async()=>{
  const {g}=qa,r=g.v.run
  r.mods=['notch','latch','clock','tuner','moor','scrim']
  r.uses.snare=3;r.stats.links.snare=3
  qa.render()
 })
 await click('journal');await capture('active')
 await click('tune:snare-pulse')
 await capture('tuned')
 assert.equal(await js('qa.g.r.evolutions.snare'),'pulse')
 await click('kit:on');await capture('reliefs');await click('back')
 await reloadAtHome()
 await click('resume')
 assert.deepEqual(await js('[qa.g.r.evolutions.snare,qa.g.r.specialty,qa.g.r.protocols.length,qa.g.r.contract]'),['pulse','skiff',4,'medic'])
 assert.deepEqual(faults,[])
 console.log('PASS',states,'loadout states, fresh and completed profiles, mod icons, style, contract, protocols, evolution after reload')
}finally{await close()}
