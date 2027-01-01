// Replay one death from the paired grid. This test reproduces commands
// and renders the warning at the same instants with and without a single dash.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {go,close,size,shot} from './chrome.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
const tape=JSON.parse(gunzipSync(readFileSync(new URL('../fixtures/sentinel5.json.gz',import.meta.url))))
try{
 await go('?qa');await size(1280,720)
 await evaluate(async tape=>{
  const req=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='frame'?0:req(f)
  await new Promise(ok=>req(()=>req(ok)))
  const {g,stage,go,tick}=qa
  const {encounter}=await import('./src/sim.js'),{refresh}=await import('./src/ui.js')
  const {makeEnemy}=await import('./src/ai.js'),{start}=await import('./src/run.js')
  Object.assign(g.v.settings,{quality:1,shake:0})
  g.muted=true;stage.resize(1)
  let s,k
  const draw=()=>{stage.draw(s,1/60,g.v.settings);refresh(g,stage)}
  const {archivedDrive}=await import('./tests/archivedDrive.js')
  const {isolated}=await import('./tests/relocate.js')
  window.restartFight=()=>{
   go('home')
   s=g.sim=encounter(structuredClone(tape.r));s.steer=archivedDrive;k=0
   go('battle')
  }
  window.stepTo=(n,dodge)=>{
   while(k<n){
    const c=tape.commands[k]
    tick(s,k===dodge?{...c,dash:true,x:1,z:0}:c)
    if(k>2310&&k<n-1)draw()
    k++
   }
   draw()
   const order=document.getElementById('order'),r=order.getBoundingClientRect(),boss=s.enemies.find(v=>v.boss)
   return {k,t:s.t,hp:s.p.hp,perfect:s.perfect,done:s.done,shots:s.shots,
    wind:boss?.wind,phase:boss?.phase,salvo:boss?.salvo?.[0]?.count,text:order.innerText,
    shown:r.width>0&&r.left>0&&r.right<=innerWidth&&r.top>0&&r.bottom<innerHeight&&order.scrollWidth<=order.clientWidth+1}
  }
  window.shot5=(style,distance)=>{
   go('home')
   const r=start('КАМЕРА-0','sniper','rail',0,{specialty:style})
   Object.assign(r,{stage:'battle',node:{id:'0-0',kind:'battle',task:'clear',depth:0}})
   s=g.sim=encounter(r)
   s.wave=s.waves;s.spawns.length=0
   const p=s.p
   Object.assign(p,{x:0,z:3});isolated(s)
   const e=makeEnemy('hound',0,3-distance)
   Object.assign(e,{hp:1300,max:1300,speed:0,cd:99})
   s.enemies.push(e);go('battle');draw()
   tick(s,{aim:e,alt:true});draw()
   for(let j=0;j<5;j++){tick(s,{});draw()}
   return {style,distance,end:p.z,moved:Math.hypot(p.x,p.z-3),field:s.zones.some(v=>v.kind==='ice'),hits:s.hits}
  }
 },tape)
 const hit=tape.impact.index
 for(const dodge of [-1,hit-3]){
  await evaluate(()=>restartFight())
  const name=dodge<0?'base':'counter'
  for(const [sample,index]of [['start',hit-52],['last',hit-5],['release',hit+1],['after',hit+14],['end',tape.commands.length]]){
   const value=await evaluate((n,d)=>stepTo(n,d),index,dodge)
   console.log(name,sample,JSON.stringify(value))
   if(index<hit){
    assert.ok(value.shown&&value.phase===3&&value.salvo===9)
    assert.match(value.text,/Залп в упор/)
    assert.match(value.text,/Рывок за спину/)
   }
   if(index>hit)assert.equal(value.hp>0,dodge>=0)
   if(sample==='end'&&dodge<0)assert.equal(value.done,tape.expected.done)
   if(sample==='after'&&dodge>=0)assert.equal(value.perfect,7)
   if(index<=hit&&dodge>=0||sample==='end')continue
   await shot(name+'-'+sample+'.png')
  }
 }
 for(const [style,distance] of [['',2.2],['kick',2.2],['kick',5.1]]){
  const v=await evaluate((x,d)=>shot5(x,d),style,distance)
  const should=style==='kick'&&distance<4
  console.log('kick',JSON.stringify(v))
  assert.equal(v.field,should)
  assert.ok(should?v.moved>2.45:v.moved<.05)
  assert.ok(v.hits>0)
  await shot('sniper-'+(style||'default')+'-'+distance+'.png')
 }
 console.log('PASS exact warning, one-input counterfactual, kick and standard suit at close and long range')
}finally{await close()}
