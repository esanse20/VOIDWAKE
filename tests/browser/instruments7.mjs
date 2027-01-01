// The same eight condition combinations, including deliberately coincident
// states, for every style. No fixtures are copied into a career.
import {go,close,size,shot} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await go('?qa')
 await evaluate(setupControlled)
 const actual=await evaluate(async()=>{
  const {measurements}=await import('./tests/suitCases7.js')
  const {refresh}=await import('./src/ui.js')
  const {displayPilot}=await import('./src/pilot6.js')
  const {g,go,stage}=qa
  let checked=0,dropped=0,stale=0
  const mount=s=>{go('home');g.sim=s;go('battle')}
  const read=s=>{
   refresh(g,stage)
   const meter=document.getElementById('amount'),label=document.getElementById('shotStatus7')
   if(meter.textContent!==displayPilot(s))dropped++
   if(s.p.primed&&label?.textContent!=='Удар ×2')stale++
   checked++
  }
  const {sums,maxTicks}=measurements(mount,read)
  return {sums,maxTicks,checked,dropped,stale}
 })
 console.log('REAL',JSON.stringify(actual))
 assert.ok(actual.sums.changed>0&&actual.sums.loaded>0&&actual.sums.peak>0)
 assert.equal(actual.sums.overlap,actual.checked)
 if(process.argv.includes('--previous')){
  assert.equal(actual.dropped,actual.checked)
  console.log('PASS reproduced transient masking on the previous instrument layout')
  process.exitCode=0
 }else{
 assert.equal(actual.dropped,0);assert.equal(actual.stale,0)
 const styles=await evaluate(async()=>{
  const {roles}=await import('./data/gear.js'),{matching}=await import('./data/styles.js')
  const {displayPilot}=await import('./src/pilot6.js')
  const {refresh}=await import('./src/ui.js')
  const at=id=>document.getElementById(id)
  const box=el=>el.getBoundingClientRect()
  const check=(role,e,failures)=>{
   if(!e||!e.offsetWidth||!e.offsetHeight)return failures.push([role,'empty',e?.id])
   if(e.scrollWidth>e.clientWidth+1&&e.clientWidth)failures.push([role,e.id,e.clientWidth,e.scrollWidth,e.textContent])
   const b=box(e)
   if(b.left<0||b.top<0||b.right>innerWidth+.01||b.bottom>innerHeight+.01)failures.push([role,'outside',e.id,b.left,b.bottom])
  }
  window.readSuit7=async(o,sample)=>{
   const {role,specialty}=o,out=[]
   await take.startRoom({...o,quality:1,mods:['phase','mirror'],sector:1,seed:'ИНДИКАТОР-38',kind:'boss'})
   const s=take.s,m=s.pack6,p=s.p
   if(s.run.specialty!==specialty)throw Error('style not commissioned')
   for(let j=0;j<840&&(s.t<3.12||!s.enemies.some(e=>e.hp>0&&!e.death));j++)take.step()
   take.paint()
   const target=s.enemies.find(e=>e.hp>0&&!e.death)
   if(m&&!target)throw Error('missing target')
   if(m){
    m.level=1
    if(role==='marrow')m.hunt=s.t+4.8
    if(role==='cryo'){m.target=target;target.iceHits=2;target.iceUntil=s.t+1}
    if(role==='beacon'&&specialty==='repeater')m.wires=[{e:target,until:s.t+2,hits:3}]
   }
   const instrument=displayPilot(s)
   let states=0
   for(const mask of [0,1,2,4,3,7,5,6,0]){
    const slow=!!(mask&1),shield=!!(mask&2),strong=!!(mask&4)
    Object.assign(p,{slow:slow?1.1:0,iframes:shield?1.5:0,primed:strong})
    refresh(qa.g,qa.stage)
    const meter=at('amount'),badge=at('suitAlert7'),damage=at('shotStatus7')
    const card=document.querySelector('.hudLeft'),map=document.querySelector('.navMini')
    if(instrument!==''&&meter.textContent!==instrument)out.push([role,mask,'resource',instrument,meter.textContent])
    const flags=m?badge.textContent:meter.textContent
    if(slow!==flags.includes('Замедление')||shield!==flags.includes('Барьер'))out.push([role,'flags',flags,mask])
    if(strong!==damage.classList.contains('primed7')||damage.textContent!==(strong?'Удар ×2':s.weapon.tag))out.push([role,'weapon',mask])
    if(meter.textContent)check(role,meter,out)
    if(m&&(slow||shield)){
     check(role,badge,out)
     if(box(badge).right>box(meter).left+.1||box(badge).bottom>box(card).bottom)out.push([role,mask,'overlap'])
    }
    if(Number(getComputedStyle(damage.closest('.hudBase')).opacity)<.99)out.push([role,mask,'hidden tag'])
    const label=damage.previousElementSibling
    check(role,damage,out);check(role,damage.parentElement,out)
    if(box(label).right>box(damage).left+.1||box(damage).right>box(damage.parentElement).right+.1)out.push([role,mask,'cross',s.weapon.id])
    if(map&&map.offsetHeight&&box(card).bottom>box(map).top)out.push([role,mask,'minimap'])
    states++
   }
   if(sample){
    p.slow=1.1;p.iframes=role==='marrow'?1.5:0;p.primed=true
    await take.settle(2)
   }
   return {role,specialty,states,out,instrument,weapon:s.weapon.id}
  }
  return roles.flatMap(r=>matching(r.id).map(t=>({role:r.id,specialty:t.id,weapon:r.weapon})))
 })
 assert.equal(styles.length,20)
 let states=0
 const faults=[]
 for(const [w,h,dpr]of [[960,540,1],[1440,810,1],[1470,840,2]]){
  await size(w,h,dpr)
  const readings=new Set()
  for(const a of [...styles,{role:'marrow',specialty:'bud',weapon:'rail'}]){
   const sample=w===960&&['sleet','bud','undertow','repeater'].includes(a.specialty)
   const result=await evaluate((o,sample)=>readSuit7(o,sample),a,sample)
   if(sample)await shot(a.specialty+'-'+a.weapon+'.png')
   if(result.instrument)readings.add(result.instrument)
   states+=result.states
   for(const row of result.out)faults.push([w,...row])
  }
  console.log('READ',w,h,dpr,[...readings].join(' / '))
  assert.ok(['Лёд','Почки','Напор','Захват','Возврат'].every(x=>[...readings].some(s=>s.includes(x))))
 }
 console.log('FAULTS',faults.length,JSON.stringify(faults.slice(0,8)))
 assert.equal(faults.length,0);assert.equal(states,567)
 console.log('PASS',states,'suit states including clearing and overlap, 20 styles, 3 viewports')
 }
}finally{await close()}
