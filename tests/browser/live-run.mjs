// Default mode uses Chrome keyboard and mouse events at normal game speed.
// --mixed is restricted to supplemental crew runs. It plays rooms 9–39
// through the fixed-step QA pilot. Menus, the first sector and the last
// guardian stay on native input. Record the mode of every chamber.
import {expected5} from '../upgrade5.js'
import {go,shot,js,send,size,wait,close} from './chrome.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {at} from './actions5.mjs'
import assert from 'node:assert/strict'
const seed=process.argv[2]||'ЛАБ-1',manual=process.argv.includes('--mouse')
const retina=process.argv.includes('--retina'),signals=process.argv.includes('--signals')
const style=process.argv.includes('--style')
const crewId=process.argv.find(q=>q.startsWith('--crew='))?.split('=')[1]
const crew=crewId?(await import('../relief5.js')).relief(crewId):null
const graduate=process.argv.includes('--graduate')
if(graduate)assert.ok(manual&&!crew&&!signals&&!style&&!retina)
const mixed=process.argv.includes('--mixed')
assert.ok(!mixed||crew)
async function restoreCrew(){
 const file=fileURLToPath(new URL(graduate?'../fixtures/pilot7.json':'../fixtures/pilot5.json',import.meta.url))
 const earned=JSON.parse(readFileSync(file,'utf8'))
 assert.ok(earned.wins===6&&earned.total===6&&earned.roles.length===(graduate?7:6)&&earned.run===null)
 if(graduate){
  assert.equal(earned.data,407)
  assert.deepEqual(earned.training,{owned:[],mode:''})
  assert.ok(earned.history.length===6&&earned.history.every(d=>d.win&&d.cleared===40&&d.bosses===5))
 }
 assert.equal(await js("localStorage.getItem('voidwake.rift.3d.v9')"),null)
 await click('settings')
 const doc=await send('DOM.getDocument')
 const input=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#file'})
 await send('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[file]})
 await at('qa.g.page==="replace"')
 await click('install');await at('qa.g.page==="home"')
 assert.deepEqual(await js('qa.g.v'),graduate?earned:expected5(earned))
 console.log('PASS imported six earned campaigns')
}
async function purchaseTraining(){
 // The current edition's six actual campaign records. No balance grants,
 // state writes or time control. Every purchase is made through its button.
 await restoreCrew()
 const {nodes}=await import('../../data/academy.js')
 const before=await js('qa.g.v.data')
 await click('academy')
 for(const n of nodes){await click('course:'+n.id);await click('learn:'+n.id)}
 await click('course:parts');await click('assign:parts');await click('back')
 assert.deepEqual(await js('qa.g.v.training'),{owned:nodes.map(n=>n.id),mode:'parts'})
 assert.equal(await js('qa.g.v.data'),before-301)
 console.log('PASS 25 earned courses, assigned parts, paid 301')
}
const st=Date.now(),elapsed=()=>Math.round((Date.now()-st)*.001)
const key=(code,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code==='Space'?' ':code.replace('Key','')})
const tap=async c=>{await key(c,true);await key(c,false)}
const held=new Set()
const setKeys=async codes=>{
 for(const k of [...held])if(!codes.includes(k)){await key(k,false);held.delete(k)}
 for(const k of codes)if(!held.has(k)){await key(k,true);held.add(k)}
}
const mouse=(down,x,y)=>send('Input.dispatchMouseEvent',{type:down?'mousePressed':'mouseReleased',button:'left',buttons:down?1:0,x,y,clickCount:1})
async function click(id){
 const [x,y]=await js(`(()=>{
 const b=[...document.querySelectorAll('${id==='#seed'?'#seed':'[data-a="'+id+'"]:not(:disabled)'}')].find(el=>el.getClientRects().length)
 if(!b)throw Error('Missing button ${id} / '+qa.g.page)
 b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 const r=b.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.5
 if(!b.contains(document.elementFromPoint(x,y)))throw Error('Hidden button ${id}')
 return [x,y]})()`)
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y})
 await mouse(true,x,y);await mouse(false,x,y);await wait(60)
}
const grab=async name=>{
 const png=await send('Page.captureScreenshot',{format:'png'})
 if(png.data)writeFileSync(name+'.png',Buffer.from(png.data,'base64'))
}
async function watch(){
 await js(`(async()=>{
  const {holdPosition}=await import('./tests/threshold7.js')
  const {deliberate,chooseNode,gain,prepareRoute}=await import('./tests/choices.js')
  const {options,outcome,allowed,maxHP}=await import('./src/run.js')
  const {events}=await import('./data/events.js')
  const {plans}=await import('./src/workshop.js')
  const {yaw}=await import('./src/view.js')
  const {g,stage}=qa,manual=${manual},signals=${signals}
  const field=await import('./tests/fieldwork.js')
  const gauge=${graduate}?(await import('./tests/pressure7.js')).gauge:null
  const crew=${JSON.stringify(crew)},support=crew?await import('./tests/relief5.js'):null
  let move,old=null,trip={}
  if(${retina}){
   let sim,previous,intervals=[],buffers=[]
   const monitor=time=>{
    const s=g.sim
    if(g.page==='battle'&&s&&s===stage.s){
     if(sim!==s){sim=s;previous=0;intervals=[];buffers=[]}
     const w=stage.renderWidth,h=stage.renderHeight
     if(buffers.at(-1)?.[1]!==w||buffers.at(-1)?.[2]!==h)
      buffers.push([+s.t.toFixed(2),w,h])
     if(s.t>.5){
      if(previous&&time>previous)intervals.push(time-previous)
      previous=time
     }
    }else previous=0
    requestAnimationFrame(monitor)
   }
   window.sampleLive=()=>{
    const sorted=intervals.slice().sort((a,b)=>a-b),n=sorted.length
    const ms=sorted.reduce((a,b)=>a+b,0),round=v=>+v.toFixed(2)
    return {quality:stage.quality,dpr:devicePixelRatio,n,ms:round(ms),fps:ms?round(n*1000/ms):null,
     p95:n?round(sorted[Math.ceil(.95*n)-1]):null,p99:n?round(sorted[Math.ceil(.99*n)-1]):null,max:n?round(sorted.at(-1)):null,
     deciMs:intervals.map(t=>Math.round(t*10)),
     over25:sorted.filter(dt=>dt>25).length,over50:sorted.filter(dt=>dt>50).length,buffers}
   }
   requestAnimationFrame(monitor)
  }
  if(${mixed})window.playMiddle=()=>{
   const r=g.r,s=g.sim,start=r.cleared+1,part={}
   if(g.page!=='battle'||start<9||start>39||!crew)throw Error('Outside the fixed-step segment')
   let frames=0
   while(!s.done&&frames++<60*230){
    const base=holdPosition(s,deliberate(s))
    const input=crew.depot?support.survey(s,base,part):base
    if(input.tapUse)input.use=true
    qa.tick(s,input)
   }
   if(!s.done)throw Error('Fixed-step timeout '+JSON.stringify([start,s.p.x,s.p.z,s.task,support.facts(s,part)]))
   const summary={page:'battle',at:start,sector:s.sector,room:s.kind,task:s.task,quick:s.stats.quick,won:s.complete,
    t:+s.t.toFixed(2),hp:Math.ceil(s.p.hp),shots:s.shots,hits:s.hits,kills:s.kills,dmg:Math.floor(s.dealt),hurt:Math.ceil(s.received),perfect:s.perfect,
    account:support.facts(s,part),counters:s.stats.counters,links:s.stats.links,res:s.stats.resonances,lost:stage.gl.getContext().isContextLost(),
    mode:'fixed',frames}
   qa.transition()
   summary.after=g.page
   return summary
  }
  window.observeLive=()=>{
   const r=g.r,s=g.sim
   const page=g.page,actions=[],stock=q=>document.querySelector('[data-a="'+q+'"]:not(:disabled)')
   if(crew&&page!=='battle'&&page!=='report')return support.plan(g,crew)
   if(page==='map'){
    if(manual&&r.cargo?.length){
     // Evaluate candidate equipment changes in an isolated copy. Apply through the UI.
     const possible=structuredClone(r)
     prepareRoute(possible)
     const changed=possible.mods.findIndex((id,j)=>r.mods[j]!==id)
     if(changed>=0)return {page,at:r.cleared+1,actions:['journal','kit:spare','swapSelect:'+possible.mods[changed],'swap:'+r.mods[changed],'back']}
    }
    const opts=options(r)
    const rescue=signals&&opts.find(n=>n.task==='escort'||n.task==='defend')
    const id=r.cleared===0?opts.find(n=>n.kind==='battle').id:rescue?.id||chooseNode(r,opts)[0]
    if(maxHP(r)-r.hp>18&&stock('repair'))actions.push('repair')
    actions.push('node:'+id)
    if(!r.cleared&&!manual&&stock('risk'))actions.push('risk')
    actions.push('enter')
    return {page,at:r.cleared+1,actions,hp:r.hp,seed:r.seed}
   }
   if(page==='cargoChoice')return {page,actions:['tradeIn:'+r.cargo.at(-1)]}
   if(page==='forge')return {page,actions:['back']}
   if(page==='reward'){
    const id=[...r.offers].sort((a,b)=>gain(r,b)-gain(r,a))[0]
    if(manual&&r.parts>5&&gain(r,id)<3.15&&stock('reroll'))return {page,actions:['reroll']}
    return {page,actions:['take:'+id],offers:r.offers}
   }
   if(page==='event'){
    const e=events.find(o=>o.id===r.event)
    const best=e.options.map((o,i)=>[i,outcome(r,o[1])]).filter(([,o])=>allowed(r,o))
    const score=o=>o.hp*.13+o.parts*.79+o.credits*.017+gain(r,o.mod)+(o.tech?6:0)+(o.ambush?-4:0)
    return {page,actions:['answer:'+best.sort((a,b)=>score(b[1])-score(a[1]))[0][0]]}
   }
   if(page==='shop'){
    if(maxHP(r)-r.hp>24&&stock('service'))return {page,actions:['service']}
    const goods=r.goods.filter(q=>!q.gun&&!q.closed&&!q.sold&&q.cost<=r.credits).sort((a,b)=>gain(r,b.id)-gain(r,a.id))
    if(goods.length&&gain(r,goods[0].id)>1.5)return {page,actions:['buy:'+r.goods.indexOf(goods[0])]}
    const match=!r.forged&&plans(r).find(p=>p.shelf<0&&p.available&&gain(r,p.m.id)>2.7)
    if(match)return {page,actions:['forge','plan:'+match.c.id,'order:'+match.c.id]}
    return {page,actions:['next']}
   }
   if(page==='repair')return {page,actions:['answer:'+(maxHP(r)-r.hp<38?1:0)]}
   if(page==='failed')return {page,actions:['next']}
   if(page==='core')return {page,actions:[signals?'end:3':'end:0']}
   if(page!=='battle')return {page}
   if(old!==s){old=s;move=field.steering(yaw);trip={}}
   const p=s.p,base=holdPosition(s,deliberate(s))
   const i=crew?.depot?support.survey(s,base,trip):signals?field.fieldSurvey(s,base,trip):base,keys=[],tap=[]
   if(!p.death&&!s.leaving){
    const [ox,oz]=move(i)
    if(ox)keys.push(ox<0?'KeyA':'KeyD')
    if(oz)keys.push(oz<0?'KeyW':'KeyS')
   }
   if(!i.tapUse&&i.use&&(s.complete||s.peaceful||s.mission||s.items.some(q=>!q.used&&q!==s.target)))keys.push('KeyE')
   if(i.tapUse)tap.push('KeyE')
   if(i.alt)keys.push('KeyC')
   if(p.charge>=100&&i.aim)tap.push('KeyR')
   if(i.reload)tap.push('KeyX')
   if(i.skill&&!p.cd&&p.energy>=28)tap.push('KeyQ')
   if(i.dash&&!p.dashCd)tap.push('Space')
   const e=s.enemies.find(a=>a.boss)
   let cursor
   if(manual&&i.aim){
    let u=1,q
    do{
     q=stage.screen(p.x+u*(i.aim.x-p.x),p.z+u*(i.aim.z-p.z))
     u*=.75
    }while(u>.02&&(q.x<.012||q.x>.988||q.y<.012||q.y>.988))
    cursor=[Math.round(q.x*innerWidth),Math.round(q.y*innerHeight)]
   }
   return {page,at:r.cleared+1,sector:s.sector,room:s.kind,task:s.task,air:gauge?.(s,trip),field:signals?field.telemetry(s,trip):undefined,keys,tap,cursor,quick:s.stats.quick,fire:!!i.fire,won:s.complete,phase:e?.phase,
    t:+s.t.toFixed(2),hp:Math.ceil(p.hp),shots:s.shots,hits:s.hits,kills:s.kills,dmg:Math.floor(s.dealt),hurt:Math.ceil(s.received),perfect:s.perfect,
    account:crew?support.facts(s,trip):undefined,counters:s.stats.counters,links:s.stats.links,res:s.stats.resonances,lost:stage.gl.getContext().isContextLost(),
    pos:[+p.x.toFixed(2),+p.z.toFixed(2)],aim:i.aim?[+i.aim.x.toFixed(1),+i.aim.z.toFixed(1)]:null,remaining:s.enemies.length}
  }
 })()`)
}
try{
 await size(...(retina?[1470,840,2]:crew?[1280,720]:[1440,810]));await go('?qa')
 if(retina){
  await click('settings');await wait(320);await click('flag:quality');await click('back');await wait(290)
  assert.deepEqual(await js('[qa.g.v.settings.quality,qa.stage.quality,devicePixelRatio]'),[2,2,2])
 }
 if(crew){
  assert.ok(manual&&!style&&!retina&&!signals)
  assert.equal(crew.seed,seed)
  await restoreCrew();await wait(430)
  // Exercise live UI and telegraphs at the smallest supported desktop size.
  // Change only the disposable copy via the same two visible settings.
  await click('settings')
  for(const field of ['quality','particles']){
   const start=await js('qa.g.v.settings.'+field)
   for(let j=0;j<(3-start)%3;j++)await click('flag:'+field)
  }
  await click('back');await wait(430)
  assert.deepEqual(await js('[innerWidth,innerHeight,qa.g.v.settings.quality,qa.stage.quality,qa.g.v.settings.particles]'),[1280,720,0,0,0])
  console.log('PASS 1280x720, economy, minimum particles')
 }
 if(graduate)await purchaseTraining()
 await watch()
 if(!manual){await click('settings');await click('flag:auto');await click('back')}
 await click('new')
 if(crew){
  await click('role:'+crew.role)
  await click('brief');await click('style:'+crew.style)
  await click('btab:rules');await click('rule:'+crew.rule)
  await click('btab:duty');await click('duty:'+crew.contract);await click('back')
  for(let j=0;j<crew.level;j++)await click('level')
 }else if(graduate){
  for(const id of ['marrow','beacon','diver']){
   await click('role:'+id);await click('unlock')
  }
  assert.equal(await js('qa.g.v.roles.length'),10)
  assert.equal(await js('qa.g.v.data'),91)
  console.log('PASS three remaining suits paid 15 from 407 earned balance, left 91')
  await click('brief');await click('style:undertow');await click('back')
 }else if(manual)await click('role:sniper')
 if(style){
  await click('brief');await click(manual?'style:plot':'style:runner');await click('btab:duty')
  await click(signals?'duty:bridge':manual?'duty:tuner':'duty:route');await click('back')
 }
 await click('#seed');await send('Input.insertText',{text:seed});await click('start')
 assert.equal(await js('qa.g.r.seed'),seed)
 assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0)
 console.log('PASS isolated output silent')
 if(crew)assert.deepEqual(await js('[qa.g.v.settings.auto,qa.g.v.settings.hold,qa.g.r.role,qa.g.r.specialty,qa.g.r.protocols,qa.g.r.contract,qa.g.r.difficulty]'),[false,false,crew.role,crew.style,[crew.rule],crew.contract,crew.level])
 else if(graduate)assert.deepEqual(await js('[qa.g.v.settings.auto,qa.g.v.settings.hold,qa.g.r.role,qa.g.r.specialty,qa.g.r.weapon,qa.g.r.training.includes("parts")]'),[false,false,'diver','undertow','scatter',true])
 else if(manual)assert.deepEqual(await js('[qa.g.v.settings.auto,qa.g.v.settings.hold,qa.g.r.weapon]'),[false,false,'rifle'])
 let moves=0
 let pressed=false,last=null,n=0,states=[],since=Date.now(),observations=0,restored=false
 const pictures=new Set(),messages=new Set(),lessons=[]
 const started=Date.now()
 console.log('RUN',seed)
 for(;;){
   const o=await js('observeLive()')
   if(o.page==='battle'){
    if(mixed&&o.at>=9&&o.at<=39){
     assert.ok(!last)
     const fast=await js('playMiddle()')
     assert.ok(!fast.lost&&fast.frames>0)
     states.push({...fast,elapsed:elapsed()})
     console.log(JSON.stringify(states.at(-1)))
     await wait(100)
     continue
    }
    if(!last){since=Date.now();n=0}
    if(!retina&&o.at<=5){
     const hint=await js('document.querySelector("#hint")?.innerText')
     if(hint&&!messages.has(hint)){
      messages.add(hint);lessons.push({at:o.at,t:o.t,hint})
      if(o.at===1)console.log("HINT",o.t,hint.replaceAll("\\n"," / "))
     }
    }
    assert.ok(!o.lost);last=o;n++;observations++
    if(Date.now()-since>225000)throw Error('Long room '+JSON.stringify(o))
    if(n%800===0)console.log('continuing',elapsed(),JSON.stringify(o))
    await setKeys(o.keys)
    const [x,y]=o.cursor||[742,288]
    if(o.cursor){
     await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,buttons:pressed?1:0,button:pressed?'left':'none'})
     moves++
    }
    if(pressed!==o.fire){pressed=o.fire;await mouse(pressed,x,y)}
    for(const k of o.tap)await tap(k)
    const picture=o.phase&&o.phase>=2?'live-boss'+o.sector:o.t>3.9&&o.sector!=null?'live-wing'+o.sector:''
    if(!retina&&picture&&!pictures.has(picture)){
     pictures.add(picture);await grab(picture)
    }
    if(signals&&!retina){
     const key=o.field?.powered?'live-'+o.task:o.field?.echo&&!o.field.returned?'live-echo'+o.sector:
      o.field?.bridge&&!o.field.echo?'live-span'+o.sector:o.aim&&o.fire&&o.t>6&&!o.won?'live-action'+o.sector:''
     if(key&&!pictures.has(key)){pictures.add(key);await grab(key)}
    }
    await wait(49);continue
   }
   if(last){
    if(pressed)await mouse(false,742,288)
    pressed=false;await setKeys([])
    const {keys,tap,fire,aim,pos,remaining,cursor,...summary}=last
    if(retina){
     summary.render=await js('window.sampleLive()')
     assert.equal(summary.render.quality,2)
     assert.equal(summary.render.dpr,2)
     if(last.t>2)assert.ok(summary.render.n>0&&summary.render.buffers.length)
    }
    states.push({...summary,...(mixed?{mode:'native'}:{}),n,elapsed:elapsed(),after:o.page})
    console.log(JSON.stringify(states.at(-1)))
    last=null
   }
   if(o.page==='report')break
   if(o.page==='map'&&o.at===9&&!restored){
    const old=await js('JSON.stringify(qa.g.r)')
    await go('?qa');await watch();await click('resume')
    assert.equal(await js('JSON.stringify(qa.g.r)'),old)
    assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0)
    if(crew)assert.deepEqual(await js('[qa.stage.quality,qa.g.v.settings.particles]'),[0,0])
    restored=true;console.log('PASS sector two checkpoint reload, output silent')
    continue
   }
   assert.ok(o.actions?.length,'unexpected page '+o.page)
   if(!retina&&!pictures.has(o.page)){pictures.add(o.page);await grab('live-'+o.page)}
   console.log('UI',elapsed(),o.page,...o.actions)
   for(const action of o.actions)await click(action)
   if(crew&&o.page==='map'&&o.actions[0].startsWith('node:')){
    if(await js('!!document.querySelector("[data-a=trial]:enabled")')){
     await click('trial');console.log('UI',elapsed(),'map trial')
    }
    await click('enter');console.log('UI',elapsed(),'map enter')
   }
   if(elapsed()>3000)throw Error('time budget')
 }
 await shot('live-report.png')
 const report=await js('qa.g.v.history[0]')
 if(manual){
  console.log('MANUAL',moves,report.stats.hits,report.stats.shots,report.stats.quick)
  assert.ok(moves>100&&report.stats.hits>40&&(crew||report.stats.quick>0))
 }
 writeFileSync('flight7.json',JSON.stringify({seed,started,ended:Date.now(),mixed,manual,retina,signals,graduate,observations,moves,states,lessons,report}))
 console.log('REPORT',elapsed(),observations,JSON.stringify(report))
 await go('?qa')
 assert.deepEqual(await js('qa.g.v.history[0]'),report)
 assert.ok(report.win&&report.cleared===40&&report.bosses===5&&restored)
 if(crew){
  assert.equal(await js('qa.g.v.wins'),7)
  assert.deepEqual([states.length,report.role,report.specialty,report.mode,report.protocols],[40,crew.role,crew.style,'abyss',[crew.rule]])
  const events=states.reduce((total,row)=>total+(row.account.effects[crew.style]||0),0)
  assert.ok(events>0)
  assert.equal(report.contract,crew.contract)
  console.log('PASS live suit',crew.role,crew.style,'cues',events,'contract',report.fulfilled,'goals lost',report.contour.fails)
  if(crew.depot){
   assert.equal(report.contour.found,5)
   assert.equal(report.echoes.length,5)
   assert.equal(report.ending,3)
   assert.equal(states.filter(s=>s.account.plates===2&&s.account.choice&&s.account.lift).length,5)
   assert.ok(report.contour.track.some(s=>s.trial==='echo'))
  }
 }
 if(graduate){
  const active=states.filter(row=>row.air)
  const total=k=>active.reduce((a,row)=>a+row.air[k],0)
  const air=Object.fromEntries(['samples','seen','tight','gains','cap','casts','style'].map(k=>[k,total(k)]))
  console.log('PRESSURE',JSON.stringify({active:active.length,...air}))
  assert.deepEqual([states.length,report.role,report.specialty,report.receipt7.owned],[40,'diver','undertow',25])
  assert.deepEqual(await js('[qa.g.v.wins,qa.g.v.training.owned.length,qa.g.v.roles.length]'),[7,25,10])
  assert.ok(active.length>=10&&air.casts>0&&air.cap>0&&air.style>0&&air.seen>0&&air.tight>0)
  console.log('PASS ten suits, 25 owned courses, real keyboard and mouse for diver, pressure and undertow')
 }
 if(style){assert.equal(report.specialty,manual?'plot':'runner');assert.ok(report.contract)}
 if(signals){
  const surveys=states.filter(v=>v.field?.echo&&v.field?.returned)
  const power=states.filter(v=>v.field?.powered)
  assert.deepEqual(surveys.map(v=>v.sector),[0,1,2,3,4])
  assert.ok(surveys.every(v=>v.field.secrets>=2&&v.field.bridge))
  assert.equal(report.ending,3)
  assert.equal(report.echoes.length,5)
  console.log('PASS five signals, five return lifts, ending 4, shield transfers',power.length)
 }
 if(mixed){
  assert.deepEqual(states.filter(s=>s.mode==='native').map(s=>s.at),[1,2,3,4,5,6,7,8,40])
  assert.equal(states.filter(s=>s.mode==='fixed').length,31)
  console.log('PASS mixed expedition, native input in 1–8 and 40, fixed steps in 9–39, five bosses and history after reload')
 }else console.log('PASS real time expedition, 40 nodes, five bosses and history after reload')
}catch(e){
 await grab('interrupted')
 throw e
}finally{await close()}
