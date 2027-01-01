// Staged comparison with 2.1, then actual Chrome input with the live simulation.
// For repeatability the enemies arrive late. Escort motion uses the normal route.
import {go,js,shot,close,wait,size,send} from './chrome.mjs'
import assert from 'node:assert/strict'
const legacy=process.argv.includes('--legacy')
const key=(down,code='KeyE')=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code.slice(3)})
const tap=async(code)=>{await key(true,code);await key(false,code);await wait(140)}
try{
 await size(1600,900);await go('?qa')
 await js(`(async()=>{
  const {start}=await import('./src/run.js')
  const {encounter,tick}=await import('./src/sim.js')
  const {refresh}=await import('./src/ui.js')
  const {dist}=await import('./src/room.js')
  const {observe}=await import('./src/discovery.js')
  const {g,stage}=qa
  window.placeRescue=(task,seed,healthy=false,bind=false)=>{
   const r=start('ПОСТ-'+seed,'vanguard','blade')
   Object.assign(r,{sector:seed%5,depth:3,node:{kind:'rescue',id:'3-0',depth:3,task},stage:'battle',classicDecks:true})
   const s=g.sim=encounter(r),p=s.p,q=s.target
   g.testing=true
   if(bind)g.v.settings.keys.use='KeyU'
   s.hazard=60
   for(const v of s.spawns)v.time=60
   if(task==='escort'){
    for(let n=0;dist(q,s.door)>.82&&n<37*60;n++){
     const i=dist(q,p)>1.95?s.toward(p,q):{}
     tick(s,i)
    }
    for(let i=0;i<15;i++)tick(s)
    if(dist(q,s.door)>.82)throw Error('Pod stuck')
    // Face the gate from the same camera mark in both versions.
    p.x=q.x-1.42;p.z=q.z+1.4
   }else{
    if(!healthy)q.hp-=93
    p.x=q.x-1.85;p.z=q.z+.85
    s.t=2.65
   }
   p.a=Math.atan2(q.x-p.x,q.z-p.z)
   if(s.blocked(p,p.r)||!s.lineOfSight(p,q,.035))throw Error('Camera mark blocked')
   observe(s)
   qa.go('battle')
   window.redrawRescue=()=>{
    g.page='battle'
    for(let i=0;i<12;i++)stage.draw(s,.05,g.v.settings)
    refresh(g,stage)
    g.page='freeze'
    return {task,seed,t:s.t,loc:[p.x,p.z],q:[q.x,q.z],hp:q.hp,limit:s.limit,
     plan:s.world.id,docked:q.docked,hint:document.querySelector('#hint').innerText,
     title:document.querySelector('#task').innerText,station:!!stage.root.getObjectByName('generator')}
   }
   return redrawRescue()
  }
 })()`)
 for(const [task,seed] of [['defend',3],['escort',1]]){
  await js(`placeRescue('${task}',${seed})`)
  await wait(340)
  const info=await js('redrawRescue()')
  console.log(JSON.stringify(info))
  await shot(task+'.png')
  if(legacy)continue
  assert.ok(info.hint.includes('Щит −12'))
  if(task==='defend'){
   assert.ok(info.station&&info.hint.includes('Ремонт генератора +60'))
   await js(`qa.go('battle')`)
   await tap()
   assert.ok(await js(`qa.g.sim.target.powered&&qa.g.sim.target.hp===qa.g.sim.target.max-33&&qa.g.sim.p.shield===24`))
   console.log('PASS generator, price, repair and E')
   await js(`placeRescue('defend',3,true);qa.go('battle')`)
   await key(true);await wait(180)
   await js('qa.g.sim.target.hp-=50')
   await wait(380);await key(false)
   assert.ok(await js('!qa.g.sim.target.powered&&qa.g.sim.p.shield===36'))
   console.log('PASS holding E while damage arrives never spends shield')
  }else{
   assert.ok(info.docked&&info.title.includes('Стыковка')&&info.hint.includes('−6 с'))
   await js(`placeRescue('escort',1,false,true);qa.go('battle')`)
   await wait(220)
   assert.ok(await js('document.getElementById("hint").textContent.includes("[U]")'))
   await tap()
   assert.ok(await js('qa.g.sim.limit===43&&!qa.g.sim.target.powered'))
   await tap('KeyU')
   assert.ok(await js('qa.g.sim.limit===37&&qa.g.sim.p.shield===24&&qa.g.sim.target.powered'))
   await wait(480);await tap('KeyU')
   assert.ok(await js('qa.g.sim.limit===37&&qa.g.sim.p.shield===24'))
   const after=await js(`(()=>{
    const s=qa.g.sim
    while(!s.complete&&s.t<38)qa.tick(s,{})
    return {time:s.t,ok:s.complete&&!s.failed}
   })()`)
   assert.ok(after.ok&&Math.abs(after.time-37)<.02)
   console.log('PASS pod movement, docking, remap, reduced time, single transfer, completion',after.time)
  }
 }
}finally{await close()}
