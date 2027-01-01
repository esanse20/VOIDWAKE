import {js,send,close,shot,wait,go,size} from './chrome.mjs'
import assert from 'node:assert/strict'
const act=a=>js(`(()=>{const b=document.querySelector('[data-a="${a}"]:not(:disabled)');if(!b)throw Error('Missing ${a} '+qa.g.page);b.click();return qa.g.page})()`)
const snap=async key=>{await wait(300);await shot(key+'.png')}
try{
 await go('?qa');await size(1600,900)
 const shop=await js(`(async()=>{
  const {start,enter,options,advance}=await import('./src/run.js')
  const {g,go}=qa
  for(let n=0;n<200;n++){
   const r=start('ЦЕХ-'+n)
   for(let j=0;j<3;j++){enter(r,options(r).at(-1).id);advance(r)}
   const visit=options(r).find(n=>n.kind==='shop')
   if(!visit)continue
   Object.assign(r,{mods:['frost','drone','claw','twin'],credits:489,parts:6})
   const other=structuredClone(r);enter(other,visit.id)
   if(other.goods.some(g=>g.id==='shatter'))continue
   g.v.run=r;go('map')
   return visit.id
  }
  throw Error('shop not found')
 })()`)
 await act('journal');await act('kit:links');await act('pin:glass');await snap('pin')
 await act('back');await act('node:'+shop);await snap('mark')
 assert.ok(await js(`document.querySelector('.logline').innerText.includes('Хрупкий шов')`))
 await act('enter');await wait(160)
 await js(`(async()=>{
  const {pilot}=await import('./tests/pilot.js')
  const s=qa.g.sim
  for(let k=0;k<9000&&!s.done;k++)qa.tick(s,pilot(s))
  if(s.done!=='terminal')throw Error('terminal')
  qa.transition()
 })()`)
 await snap('shop');await act('forge');await snap('forge')
 const before=await js(`[qa.g.r.credits,qa.g.r.parts,qa.g.r.mods.length]`)
 const price=await js(`(async()=>{const {plan}=await import('./src/workshop.js');return plan(qa.g.r,'glass').price})()`)
 const errors=[]
 for(const [w,h] of [[1024,690],[1440,810],[2016,900]]){
  await size(w,h);await wait(80)
  const list=await js(`(async()=>{
   const {g,render}=qa
   const {circuits}=await import('./data/circuits.js')
   const bad=[],mods=g.r.mods
   for(const set of [[],mods,['needle','relay','pulse','spore','lava','anchor','scope','frost','drone','phase','mirror','claw']]){
    g.r.mods=set
    for(const c of circuits){
     g.c.order=c.id;render()
     const bottom=document.querySelector('footer').getBoundingClientRect().top
     const note=document.querySelector('.forgeNote').getBoundingClientRect()
     const info=document.querySelector('.orderPart')||document.querySelector('.formula')
     if(info.getBoundingClientRect().bottom>=note.top||note.bottom>=bottom)bad.push([c.id,'overlap'])
     for(const a of document.querySelectorAll('button,.forgeCard,.workPlans,.orderPart,.formula,footer')){
      const b=a.getBoundingClientRect()
      if(b.left<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5||a.clientHeight+6<a.scrollHeight||a.clientWidth+4<a.scrollWidth)bad.push([c.id,a.className])
     }
    }
   }
   g.r.mods=mods;g.c.order='glass';render()
   return bad
  })()`)
  if(list.length)errors.push([w,list.slice(0,6)])
 }
 console.log(await js(`(async()=>9*(await import('./data/circuits.js')).circuits.length)()`),'cases',errors)
 await size(1600,900);await act('order:glass');await snap('made')
 assert.deepEqual(await js(`[qa.g.r.credits,qa.g.r.parts,qa.g.r.mods.length,qa.g.r.forged]`),[before[0]-price,before[1]-2,before[2]+1,'shatter'])
 await go('?qa');await act('resume');assert.equal(await js('qa.g.page'),'shop')
 await act('forge');await act('plan:lock')
 await js('qa.command("order:lock")')
 assert.ok(await js(`qa.g.r.forged==="shatter"&&!qa.g.r.mods.includes("link")&&qa.g.r.wish==="glass"`))
 await act('back');await act('next');await act('journal');await act('kit:links')
 assert.ok(await js('!!document.querySelector(".live.tracked")'))
 console.log('PASS pinned circuit, route hints, real terminal, purchase, reload, no second purchase, active link')
 assert.deepEqual(errors,[])
}finally{await close()}
