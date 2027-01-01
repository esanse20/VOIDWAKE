import {go,shot,js,send,size,wait,close} from './chrome.mjs'
const check=(x,name)=>{if(!x)throw Error(name);console.log('PASS',name)}
const click=a=>js(`document.querySelector('[data-a="${a}"]').click()`)
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code});await send('Input.dispatchKeyEvent',{type:'keyUp',code})}
const see=async n=>{await wait(180);await shot(n+'.png')}
const walk=async (expr,r=1.28)=>{
 const q=await js(`(()=>{const s=qa.g.sim,w=s.world,p=s.p,goal=${expr}
 const d=()=>Math.hypot(goal.x-p.x,goal.z-p.z)
 for(let n=0;n<2400&&d()>${r};n++)qa.tick(s,s.toward(p,goal))
 for(let i=0;i<36;i++)qa.tick(s,{aim:goal})
 return [d(),s.world?.floor(p.x,p.z),s.here?.zone]})()`)
 if(q[0]>r+.17)throw Error('walk '+expr+' '+q)
 return q
}
const use=async()=>{await key('KeyE');await wait(124)}
const site=kind=>`w.sites.find(q=>q.kind==='${kind}')`
try{
 await size(1600,900);await go('?qa')
 await click('new');await click('start');await click('back')
 const saved=await js("JSON.stringify(qa.g.v.run)")
 await see('home');await click('scout')
 await see('choose')
 await click('region:2')
 check(await js("document.querySelector('.chosen').textContent.includes('Сад прилива')"),'region')
 await click('region:0')
 await click('hike')
 for(let j=0;j<5;j++){
  await wait(300)
  console.log(await js("[qa.g.page,qa.g.sim?.sector,qa.g.sim?.world?.name,qa.g.sim?.world?.tiles?.length]"))
  check(await js('qa.g.sim?.sector==='+j+'&&qa.g.page==="battle"'),'sector '+j)
  await see('dock'+j)
  await use()
  check(await js('qa.g.sim.world.scanned&&!qa.g.sim.world.tiles.some(t=>t.hidden&&t.seen)'),'scanner')
  if(j===0){
   await key('KeyM');await wait(160)
   check(await js('qa.g.page==="survey"'),'M pause')
   if(await js('!!document.querySelector(".navSheet [tabindex]")')){
    const first=await js(`(()=>{const p=document.querySelector('.navSheet [tabindex="0"]');p.focus();return p.dataset.pin})()`)
    for(const dir of ['ArrowUp','ArrowDown','ArrowRight','ArrowLeft']){
     await key(dir)
     if(first!==await js('document.activeElement.dataset.pin'))break
    }
    const selected=await js('document.activeElement.dataset.pin')
    check(!!selected&&first!==selected,'arrow keys move focus')
    await key('Enter')
    check(await js(`document.activeElement.dataset.pin==='${selected}'&&document.activeElement.getAttribute("aria-pressed")==="true"&&!!document.querySelector("[data-unpin]")`),'keyboard marker')
    await key('Space')
    check(await js('!document.querySelector("[data-unpin]")'),'keyboard marker removed')
   }
   await js("document.querySelector('[data-pin=\"'+qa.g.sim.world.tiles.indexOf(qa.g.sim.world.exit)+'\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
   await see('route');check(await js("!!document.querySelector('[data-unpin]')"),'map marker')
   await key('Escape')
   check(await js("qa.g.page==='battle'"),'resume')
  }
  await walk('w.tiles.find(t=>t.j===2&&t.i===w.entry.i)',.4)
  await wait(1500);await see('slope'+j)
  if(j===0){
   check(await js('!!qa.g.sim.navigation'),'floor markers')
   await key('KeyM');await js("document.querySelector('[data-unpin]').click()");await key('KeyM')
   await wait(180);check(await js('!qa.g.sim.navigation'),'unpin')
  }
  await walk(site('relay'))
  if(j===0)await see('relay')
  await use()
  check(await js('!qa.g.sim.world.sites.find(a=>a.kind==="cache").locked'),'power')
  await walk(site('cache'),1.58)
  if(j===0||j===2)await see('cache'+j)
  // Reproduce the full bar seen in sector 5 on the real-time ЛАБ-2 expedition.
  if(j===4)await js('qa.g.sim.p.charge=100')
  await use();check(await js('qa.g.sim.discovery.secrets===1'),'safe')
  if(j===4){
   check(await js('qa.g.sim.notice.includes("Шкала заполнена")&&!qa.g.sim.notice.includes("+0%")&&qa.g.sim.discovery.credits===34&&qa.g.sim.p.charge===100'),'full bar cache message')
   await see('cache-full')
   check(await js('document.getElementById("hint").textContent.includes("Шкала заполнена")'),'cache caption visible')
  }
  check(await js('!!qa.g.sim.world.echo'),'annex')
  await walk('w.tiles.find(a=>a.annex)',.45)
  await see('bridge'+j)
  await walk('w.echo',1.45)
  await see('signal'+j)
  await use();check(await js('qa.g.sim.discovery.secrets===2'),'signal')
  if(j===0||j===4)await see('memo'+j)
  if(j===3||j===4){await key('KeyM');await see('map'+j);await key('KeyM')}
  await walk("w.sites.filter(q=>q.kind==='lift')[1]",.65)
  if(j===1||j===0)await see('lift'+j)
  await use();await wait(1250)
  check(await js("(()=>{const {p,world}=qa.g.sim,q=world.sites.find(t=>t.kind==='lift');return Math.hypot(p.x-q.x,p.z-q.z)<.4})()"),'lift')
  if(j===4||j===3)await see('above'+j)
  await walk(site('record'));await use()
  check(await js('qa.g.sim.discovery.log.length===2'),'log')
  if(j===3)await see('record')
  await walk('s.secret',1.64)
  await see('secret'+j)
  if(j===2){
   await key('KeyM');await see('notes');await key('KeyM')
  }
  await use();await wait(470)
  check(await js("qa.g.sim.kind==='vault'"),'archive')
  check(await js('!document.querySelector(".roamKeys").textContent.includes("Карта")&&document.getElementById("count").textContent.includes("Вскройте капсулу")'),'archive controls')
  if(j===0){
   await key('Escape')
   check(await js('!document.querySelector(".brief").textContent.includes("Карта палуб")&&document.querySelector(".brief").textContent.includes("Вскройте капсулу")'),'archive pause')
   await key('Escape')
  }
  await walk('s.terminal');await use();await wait(300)
  check(await js("qa.g.sim.complete"),'opened')
  await walk('s.door');await use();await wait(850)
  check(await js("qa.g.sim?.world!=null&&qa.g.sim.found"),'return')
  if(j===0||j===3){
   await walk('w.express',.64);await see('express'+j)
   await use();await wait(1050)
   check(await js("(()=>{const {p,world,leaving}=qa.g.sim;return !leaving&&Math.hypot(p.x-world.express.to.x,p.z-world.express.to.z)<.1})()"),'one-way return lift')
  }
  await walk('s.terminal',1.75)
  if(j===4||j===1)await see('gate'+j)
  await use();await wait(970)
 }
 await see('finished')
 check(await js("qa.g.page==='walkEnd'&&qa.g.explored.every(a=>a.secret===3)"),'five sectors / 15 secrets')
 await click('home')
 check(await js('JSON.stringify(qa.g.v.run)')===saved,'expedition preserved')
}finally{await close()}
