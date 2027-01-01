// Isolated Chrome, same pilot, no edits to simulated positions, hits or timers.
// VOIDWAKE3D_LOCAL_ONLY=1 VOIDWAKE3D_PORT=18785 node tests/browser/threats.mjs
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {setupControlled} from './controlled.mjs'
if(process.env.VOIDWAKE3D_LOCAL_ONLY!=='1')throw Error('Local test server only')
const {js,send,size,go,close}=await import('./chrome.mjs')
const stills=[
 // id, sector, seed suffix, tick, trial or formation, mutation
 // 8.0. Sample the live phase-three actions and the first elite windups.
 // The seam snapshots bracket a single cast on the same route.
 ['fan',1,5,2139,'petals'],['opening',1,1,2472,'petals'],
 ['seam',4,1,4356,'horizon'],['seamAfter',4,1,4476,'horizon'],
 ['intro',3,5,104,'echo'],['echo',3,5,2130,'echo'],
 ['escort',2,8,423,'escort'],['cross',1,4,333,'cross'],['pack',1,3,234,'pack'],
 ['prism',3,8,255,'escort','prism'],['relay',4,391,510,'pack','relay'],['drift',3,1,279,'cross','drift']
]
const mods=['edge','plate','rapid','wing','guard','claw','fang','renew','pulse','mirror']
function check(){
 const {s}=take,{stage}=qa,{camera,gl,root,canvas}=stage
 const q=document.querySelector.bind(document),ctx=gl.getContext()
 const visible=(stage.riskPool||[]).filter(m=>m.visible)
 if(visible.length!==s.warns.length)throw Error('Missing hazard')
 for(const m of visible){
  const u=m.material.uniforms,o=m.last
  if(!s.warns.includes(o)||u.radius.value!==o.r||u.width.value!==(o.width||0)||u.progress.value!==1-o.time/o.delay)throw Error('Detached hazard')
 }
 const text=sel=>q(sel)?.textContent||''
 const shown=sel=>q(sel)&&q(sel).getClientRects().length&&text(sel).trim()?text(sel):''
 const chief=shown('#chief'),note=shown('#eliteNote'),labels=[]
 for(const key of ['#chief','#eliteNote','#intro','.hudLeft','.hudRight','#hint','#overload','#source','#impulse']){
   const m=q(key)
   if(!shown(key))continue
   const {x,y,right,bottom}=m.getBoundingClientRect()
   labels.push({key,x,y,right,bottom})
 }
 const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1
 const conflicts=[]
 for(const a of labels.filter(v=>['#chief','#eliteNote','#intro'].includes(v.key))){
   if(a.x<-.5||a.right>innerWidth+.5||a.y<-.5||a.bottom>innerHeight+.5)conflicts.push([a.key,'frame'])
   for(const b of labels)if(b!==a&&overlap(a,b))conflicts.push([a.key,b.key])
 }
 const bars=(stage.barAnchors||[]).map(b=>({
  x:(.5+b.x*.5-b.width*.25)*innerWidth,y:(.5-b.y*.5-b.height*.25)*innerHeight,
  right:(.5+b.x*.5+b.width*.25)*innerWidth,bottom:(.5-b.y*.5+b.height*.25)*innerHeight
 }))
 const barsBehind=bars.reduce((n,b)=>n+labels.some(a=>['#chief','#eliteNote'].includes(a.key)&&overlap(a,b)),0)
 const barPairs=bars.flatMap((a,i)=>bars.slice(i+1).filter(b=>overlap(a,b))).length
 const hits=[]
 const hitPairs=Array.from(document.querySelectorAll('#numbers i:not([hidden])')).filter(el=>{
  const b=el.getBoundingClientRect()
  const target=bars.find(a=>overlap(a,b))||labels.find(a=>['#chief','#eliteNote'].includes(a.key)&&overlap(a,b))
  if(target)hits.push({text:el.textContent,o:getComputedStyle(el).opacity,rect:b.toJSON(),target})
  return !!target
 }).length
 // Compare identical colour frames with and without our active decal pool.
 // Probe both sides of visible line/circle edges, skipping occluded pixels.
 const W=canvas.width,H=canvas.height,contrasts=[]
 if(visible.length){
  const capture=()=>{
   gl.render(root,camera)
   const buf=new Uint8Array(W*H*4)
   ctx.readPixels(0,0,W,H,ctx.RGBA,ctx.UNSIGNED_BYTE,buf)
   return buf
  }
  for(const m of visible)m.visible=false
  const off=capture()
  for(const m of visible)m.visible=true
  const on=capture()
  const luma=(pixels,k)=>pixels[k]*.2126+pixels[k+1]*.7152+pixels[k+2]*.0722
  for(const {last:o} of visible){
   const {x,z,r,a,width,kind}=o
   if(!['line','circle','ring'].includes(kind))continue
   for(let j=0;j<90;j++){
    const u=(j+.5)/90,sign=j%2?1:-1,lane=kind==='line'
    const dir=lane?a+Math.PI*.5:u*Math.PI*2
    const radius=lane?sign*width/2:kind==='ring'?r+sign*width/2:r
    const cx=x+(lane?Math.sin(a)*u*r:0),cz=z+(lane?Math.cos(a)*u*r:0)
    let change=0,lo=255,hi=0,samples=0
    for(let i=0;i<20;i++){
     const d=radius-(kind==='circle'?1:sign)*i*.013
     const p=stage.screen(cx+Math.sin(dir)*d,cz+Math.cos(dir)*d,.095)
     const a=Math.floor(W*p.x),b=Math.floor(H*(1-p.y))
     if(a<0||b<0||a>=W||b>=H)continue
     const k=(b*W+a)*4,y=luma(on,k)
     lo=Math.min(lo,y);hi=Math.max(hi,y)
     change=Math.max(change,Math.abs(y-luma(off,k)))
     samples++
    }
    if(change>=5&&samples===20)contrasts.push(hi-lo)
   }
  }
 }
 contrasts.sort((a,b)=>a-b)
 const pct=p=>Math.round(contrasts[Math.floor(contrasts.length*p)]||0)
 const boss=s.enemies.find(e=>e.boss)
 const alive=s.enemies.filter(e=>!e.death&&e.hp>0)
 const flags={
  fan:!!boss?.opening&&!boss.opening.ready,opening:!!boss?.opening?.ready,
  seam:!!boss?.seam&&!boss.seam.ready,seamAfter:!!boss?.seam?.ready,
  intro:shown('#introName')==='Часовой памяти',echo:!!boss?.imprint,
  escort:alive.some(e=>e.guarding),pack:alive.some(e=>e.decoy),cross:alive.some(e=>e.paired),
  prism:alive.some(e=>e.augment==='prism'),drift:alive.some(e=>e.landing),relay:alive.some(e=>e.arcEnd)
 }
 return {n:take.n,t:s.t,hp:s.p.hp,muted:qa.g.muted&&!!window.testOutputGain,
  overlays:labels.map(x=>x.key),feed:shown('#impulse b'),prompt:shown('#hint'),note,order:shown('#order'),intro:shown('#introName'),chief,phase:boss?.phase,
  alive:alive.length,flags:Object.keys(flags).filter(k=>flags[k]),warnings:visible.length,
  hits,probes:contrasts.length,p10:pct(.1),p50:pct(.5),conflicts,bars:bars.length,barsBehind,barPairs,hitPairs,
  err:ctx.getError(),width:innerWidth,height:innerHeight}
}
const quick=process.argv.includes('quick')
const choose=process.argv.find(v=>v.startsWith('--only='))?.slice(7)?.split(',')
const rows=[]
try{
 await go('?qa')
 await js('('+setupControlled.toString()+')()')
 for(const [w,h,quality,reduce] of quick?[[1440,810,1,false]]:[[1440,810,1,false],[1280,720,0,true]]){
  await size(w,h)
  for(const [id,sector,index,n,rule,mutation] of stills){
   if(choose&&!choose.includes(id))continue
   const boss=['petals','horizon','echo'].includes(rule),kind=boss?'boss':'elite'
   const node=boss?{id:'7-0',depth:7,task:'boss',kind,trial:rule}:{id:'3-2',depth:3,task:'clear',kind,formation:rule,mutation}
   // Relay stress uses a carried ambush. All spawns, positions and
   // attack delays below are determined by the ordinary game.
   const plan={infected:id==='relay',seed:'ЗАМЕР-'+index,sector,role:'sniper',weapon:'rifle',kind,node,level:10,charge:0,mods,reduce,quality}
   await js('take.startRoom('+JSON.stringify(plan)+')')
   await js('take.advance('+(n-20)+');take.advance('+n+',2);take.settle(5)')
   const row={id,quality,reduce,...await js('('+check.toString()+')()')}
   rows.push(row)
   console.log(JSON.stringify(row))
   const {data}=await send('Page.captureScreenshot',{format:'png'})
   writeFileSync(id+'-'+w+'.png',Buffer.from(data,'base64'))
  }
 }
 writeFileSync('threats.json',JSON.stringify(rows,null,2))
 assert.ok(rows.length>0)
 for(const r of rows){
  assert.ok(r.muted)
  assert.equal(r.err,0,r.id)
  assert.ok(r.flags.includes(r.id),r.id)
  assert.deepEqual(r.conflicts,[],r.id)
  assert.equal(r.barsBehind+r.hitPairs+r.barPairs,0,r.id)
  if(r.probes>=30)assert.ok(r.p50>=118&&r.p10>=72,r.id)
  if(['prism','relay','drift'].includes(r.id))assert.ok(r.note,r.id)
  if(['fan','opening','seam','seamAfter','echo'].includes(r.id)){
   assert.equal(r.phase,3,r.id)
   assert.ok(r.order,r.id)
  }
  if(r.feed)assert.notEqual(r.feed,r.prompt)
  if(r.id==='relay'){
   assert.ok(r.warnings>=10&&r.alive>=6&&r.bars>=4)
   assert.equal(r.feed,'Точное уклонение')
   assert.ok(!r.prompt.includes(r.feed))
  }
  if(['escort','cross','pack'].includes(r.id))assert.ok(r.note,r.id)
 }
 console.log(JSON.stringify({scenes:rows.length,probes:rows.reduce((n,r)=>n+r.probes,0)}))
}finally{await close()}
