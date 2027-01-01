import {plate} from './bookShot7.mjs'
import {go,js,send,close,wait,size,shot} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1440,810);await go('?qa');await evaluate(setupControlled)
 await evaluate(async()=>{
  window.drill=await import('./tests/duels7.js')
  window.clock7=async frame=>{
   const {s}=take
   for(;sit.j<frame;sit.j++)qa.tick(s,drill.approachCounter(s,sit.b,sit.j))
   await take.settle(3)
   const {b}=sit,order=document.getElementById('order'),title=document.querySelector('.chiefMeta')
   return {dmg:s.received,answer:s.stats.outplays?.[b.action]||0,phase:document.getElementById('chiefStage').textContent,order:order.textContent,ready:b.open7?.ready,overflow:order.scrollWidth>order.clientWidth+4||title.scrollWidth>title.clientWidth+4}
  }
 })
 for(let sector=0;sector<5;sector++){
  const plan=await evaluate(async sector=>{
   await take.startRoom({role:'vanguard',weapon:'rail',seed:'РЕАКЦИЯ',sector,charge:0})
   window.sit={b:drill.opening(take.s),j:0};take.s.resetCamera=true
   const r=await clock7(20)
   return {...r,posts:take.s.obstacles.length,action:sit.b.action}
  },sector)
  console.log('PREVIEW',JSON.stringify(plan))
  assert.ok(plan.posts>1&&plan.order.length&&!plan.overflow)
  await shot('danger-'+sector+'.png');await plate('danger-'+sector)
  if(sector===3){
   const spot=await js('clock7(70)')
   console.log('PATCH',spot)
   assert.ok(spot.ready);await shot('cooled.png')
  }
  const outcome=await js('clock7(103)')
  console.log('ANSWER',JSON.stringify(outcome))
  assert.equal(outcome.dmg,0);assert.equal(outcome.answer,1)
  assert.ok(outcome.order.includes('Контрудар')&&!outcome.overflow)
  await shot('answer-'+sector+'.png');await plate('answer-'+sector)
 }
 for(let sector=0;sector<5;sector++){
  const row=await evaluate(async sector=>{
   const {pilot}=await import('./tests/pilot.js')
   await take.startRoom({role:'cryo',weapon:'disc',seed:'КАРАУЛ-'+sector,sector,kind:'battle',charge:0,level:2})
   const {s}=take
   const hidden=[s.enemies.length,s.spawns.length,s.warns.length]
   for(let j=0;j<3200;j++){
    const i=pilot(s)
    qa.tick(s,i)
    if(j%8===0)take.paint(1/8)
    if(s.enemies.length>=3&&s.enemies.some(e=>e.wind>.19)){
     await take.settle(3)
     return {hidden,name:s.director.history.at(-1).name,room:s.place,order:document.getElementById('eliteNote').textContent,cast:s.enemies.filter(e=>e.wind).length,roles:s.enemies.map(e=>e.post?.role||e.type)}
    }
   }
  },sector)
  console.log('UNIT',JSON.stringify(row));assert.ok(row)
  assert.deepEqual(row.hidden,[0,0,0])
  assert.ok(new Set(row.roles).size>=2)
  await shot('watch-'+sector+'.png');await plate('watch-'+sector)
 }
}finally{await close()}
