import {go,close,size,js,send,wait} from './chrome.mjs'
import {click,evaluate,page,shape,capture,at,tap} from './actions5.mjs'
import {plate} from './bookShot7.mjs'
import assert from 'node:assert/strict'
try{
 await size(1280,720);await go('?qa')
 await evaluate(async()=>{
  const {start,enter,options,advance}=await import('./src/run.js')
  const r=qa.g.v.run=start('КОММУТАТОР','sniper','rifle',3)
  for(let i=0;i<5;i++){enter(r,options(r)[0].id);advance(r)}
  Object.assign(r,{hp:10,credits:0,parts:0,mods:['rapid','dry','mine']})
  qa.go('map')
 })
 assert.match(await js('document.querySelector(\'[data-a="supplies"]\').innerText'),/Помощь/)
 await click('supplies');await shape('SOS');await capture('sos');await plate('cargo-sos')
 await click('provision:aid');assert.equal(await js('qa.g.r.hp'),34)
 assert.ok(await js('document.querySelector(\'[data-a="provision:aid"]\').disabled'))
 await send('Page.reload',{ignoreCache:true});await at('window.qa&&qa.g.page==="home"')
 await click('resume');await page('map')
 assert.deepEqual(await js('[qa.g.r.credits,qa.g.r.hp,qa.g.r.aid7]'),[0,34,true])
 await evaluate(()=>{
  const r=qa.g.r;Object.assign(r,{parts:10,credits:670})
  qa.render()
 })
 await click('supplies');await page('supply');await click('forge')
 await click('plan:volley');await shape('Усиление')
 await capture('freight');await plate('cargo-freight')
 await click('order:volley')
 assert.ok(await js('qa.g.r.dispatch7&&qa.g.r.mods.includes("focus")&&qa.g.r.parts===2'))
 await click('back');await click('back');await page('map')
 await click('journal');await click('kit:links');await capture('onboard');await plate('cargo-onboard')
 assert.ok(await js('Array.from(document.querySelectorAll(".reaction.live")).some(k=>k.textContent.includes("Короткая очередь"))'))
 await click('back')
 await evaluate(async()=>{
  const r=qa.g.r,{enter,options}=await import('./src/run.js')
  enter(r,options(r)[0].id)
  Object.assign(r,{stage:'reward',node:{...r.node,kind:'battle',task:'clear'},last:{kills:6,seconds:42,perfect:2},prize:76,offers:['sweep','wake','gun-scatter']})
  qa.go('reward')
 })
 await shape('Варианты')
 await capture('links');await plate('cargo-links')
 const card=await evaluate(()=>{
  const el=document.querySelector('.lootCard[data-a="take:sweep"]')
  const b=el.getBoundingClientRect()
  return {x:b.x+b.width/2,y:b.y+b.height/2,tip:el.dataset.tip}
 })
 assert.match(card.tip,/Клинч/)
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:card.x,y:card.y})
 await at('document.querySelector(\'.lootCard[data-a="take:sweep"]\').getAttribute("aria-describedby")==="focusHelp"&&document.querySelector("#focusHelp.forCard:not([hidden])")?.offsetHeight>0')
 const tip=await evaluate(()=>{
  const el=document.querySelector('#focusHelp'),b=el.getBoundingClientRect()
  return {text:el.innerText,clear:b.top>=0&&b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1}
 })
 assert.equal(tip.text,card.tip)
 assert.ok(tip.clear)
 await capture('links-hover')
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0})
 const checks=await evaluate(async()=>{
  const {reward}=await import('./src/routeUi.js'),{modules,weapons,roles}=await import('./data/gear.js')
  const {circuits}=await import('./data/circuits.js')
  let count=0
  const root=document.querySelector('main'),over=[]
  for(const [j,w]of weapons.entries()){
   const r={...qa.g.r,weapon:w.id,role:roles[j%roles.length].id}
   const ids=[...modules.map(m=>m.id),...weapons.filter(v=>v!==w).map(v=>'gun-'+v.id),'energy','care','funds','tools','tech','pact-voltage','pact-haste']
   for(const full of [0,1])for(let i=0;i<ids.length;i+=3){
    r.offers=ids.slice(i,i+3)
    const relevant=circuits.filter(c=>[...c.a,...c.b].some(k=>r.offers.includes(k)||k===w.id))
    const pool=[...new Set(relevant.flatMap(c=>c.a.concat(c.b)).concat(modules.map(q=>q.id)))].filter(id=>!r.offers.includes(id)&&modules.some(m=>m.id===id))
    r.mods=pool.slice(0,full?12:2);r.cargo=full?pool.slice(12,18):[]
    root.innerHTML=reward({r})
    for(const a of root.querySelectorAll('.lootCard')){
     count++
     const b=a.querySelector('small'),d=a.querySelector('.lootDetail')||a.querySelector('p')
     const gap=b.getBoundingClientRect().top-d.getBoundingClientRect().bottom
     if(gap<2||a.scrollHeight>a.clientHeight+3||a.scrollWidth>a.clientWidth+3||/NaN|undefined|«»/.test(a.innerText+a.dataset.tip))over.push([a.dataset.a,w.id,full,Math.floor(gap),a.scrollWidth-a.clientWidth])
    }
   }
  }
  qa.render();return {count,bad:over.length,first:over.slice(0,12)}
 })
 console.log('cards',JSON.stringify(checks))
 assert.equal(checks.bad,0)
 await evaluate(async()=>{
  const {start,enter,options,advance}=await import('./src/run.js')
  const r=qa.g.v.run=start('ДОСЫЛКА')
  for(let i=0;i<39;i++){enter(r,options(r)[0].id);advance(r)}
  r.credits=2350;r.parts=25;qa.go('map')
 })
 await click('supplies');await click('provision:report')
 await shape('Последняя передача');await capture('archive');await plate('cargo-archive')
 const note=await evaluate(()=>{
   const el=document.querySelector('#toast.visible'),b=el.getBoundingClientRect()
   return {msg:el.textContent,clear:[...document.querySelectorAll('header>div:first-child,.money,button')].every(e=>{
    const f=e.getBoundingClientRect()
    return !f.width||!f.height||f.top>=b.bottom||f.left>=b.right||f.right<=b.left||f.bottom<=b.top
   })}
 })
 assert.match(note.msg,/\+6 дан/)
 assert.ok(note.clear)
 const old=await js('[qa.g.r.credits,qa.g.r.research,qa.g.r.parts]')
 await click('provision:archive')
 assert.deepEqual(await js('[qa.g.r.credits,qa.g.r.research,qa.g.r.parts]'),[old[0]-1200,old[1]+6,old[2]-6])
 assert.equal(await js('document.querySelector(\'[data-a="provision:archive"]\')'),null)
 console.log('PASS emergency, shipment in lieu of store, link count, reward descriptions')
}finally{await close()}
