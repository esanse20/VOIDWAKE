import {register} from './registration.mjs'
import {js,send,close,go,size} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const cases=JSON.parse(readFileSync(new URL('../fixtures/storm7.json',import.meta.url)))
const fast=process.argv.includes('quick')
const compare=process.argv.includes('reference')
const vision=['none','protanopia','deuteranopia','tritanopia','achromatopsia']
// Perpendicular probes on both edges of an annulus and on the long sides
// of a lane. We look at the real frame, not just the shader colours. Sample
// in pixels of the drawing buffer. The HUD is a separate DOM layer.
function audit(){
 const {stage}=qa,s=take.s,L=stage.radiance
 const {gl,canvas,root,camera}=stage
 const w=canvas.width,h=canvas.height,ctx=gl.getContext()
 const visible=stage.riskPool.filter(m=>m.visible)
 if(visible.length!==s.warns.length)throw Error('Missing hazard')
 const points=[]
 for(const m of visible){
   const u=m.material.uniforms,o=m.last
   if(!s.warns.includes(o)||u.radius.value!==o.r||u.width.value!==(o.width||0)||u.progress.value!==1-o.time/o.delay)throw Error('Detached or mistimed warning')
   const {x,z,kind,r,width,a=0}=o
   const D=Math.sin(a),C=Math.cos(a),line=kind==='line'
   const n=Math.ceil((line?r:2*Math.PI*r)*7.5)
   for(let j=0;j<n;j++){
    const f=(j+.5)/n
    if(line){
     for(const k of [-1,1])points.push([x+D*r*f+k*C*width/2,z+C*r*f-k*D*width/2,-k*C,k*D])
    }else{
     const phi=a+(f-.5)*(o.arc||2*Math.PI),dx=Math.sin(phi),dz=Math.cos(phi)
     if(kind==='ring')for(const k of [-1,1])points.push([x+dx*(r+k*width/2),z+dz*(r+k*width/2),-k*dx,-k*dz])
     else points.push([x+dx*r,z+dz*r,-dx,-dz])
    }
   }
 }
 function sample(){
  gl.render(root,camera)
  const pixels=new Uint8Array(w*h*4)
  ctx.readPixels(0,0,w,h,ctx.RGBA,ctx.UNSIGNED_BYTE,pixels)
  return pixels
 }
 for(const m of visible)m.visible=false
 const off=sample()
 for(const m of visible)m.visible=true
 const on=sample()
 const light=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
 const span=[],delta=[]
 for(const [x,z,nx,nz] of points){
  let lo=256,hi=0,d=0,samples=0
  for(let j=0;j<=21;j++){
   const k=j*.012,p=stage.screen(x+nx*k,z+nz*k,.095)
   const a=Math.floor(w*p.x),b=Math.floor(h*(1-p.y))
   if(a<0||b<0||a>=w||b>=h)continue
   const i=(b*w+a)*4
   const l=light(on,i)
   d=Math.max(d,Math.abs(l-light(off,i)))
   lo=Math.min(lo,l);hi=Math.max(hi,l);samples++
  }
  if(samples<22)continue
  if(d<5)continue // no visible signal, e.g. behind a creature
  span.push(hi-lo);delta.push(d)
 }
 const pct=(a,r)=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length*r)]|0
 return {n:take.n,t:s.t,hp:s.p.hp,charge:s.p.charge,res:s.p.res,threats:visible.length,
   alive:s.enemies.filter(e=>e.hp>0).length,boss:s.enemies.find(e=>e.boss)?.phase,
   bossWarnings:s.warns.filter(o=>o.owner?.boss).length,zones:s.zones.length,fx:s.effects.length,
   bullets:s.bullets.length,calls:gl.info.render.calls,tris:gl.info.render.triangles,
   quads:L?.count,clipped:L?.clip,err:ctx.getError(),width:w,height:h,
   total:points.length,probes:span.length,p10:pct(span,.1),p50:pct(span,.5),
   gain:pct(delta,.5),faint:span.filter(v=>v<52).length}
}
// The new guard halls change valid attacks, timings and particle counts.
 // Keep at least the combined load of the original five shots.
for(const [field,min]of Object.entries({w:21,hard:19,z:35,b:15,fx:116,alive:8})){
 assert.ok(cases.reduce((v,r)=>v+r[field],0)>=min,field)
}
async function grab(id,type){
 const r=await send('Emulation.setEmulatedVisionDeficiency',{type})
 if(r.message)throw Error(r.message)
 await js('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
 const {data}=await send('Page.captureScreenshot',{format:'png'})
 writeFileSync(id+'-'+type+'.png',Buffer.from(data,'base64'))
}
try{
 await size(1600,900)
 await go('?qa')
 const manifest=await js('('+setupControlled.toString()+')()')
 const rows=[]
 for(const plan of cases){
  await js('take.startRoom('+JSON.stringify(plan)+')')
  await js('take.advance('+(plan.n-28)+');take.advance('+plan.n+',2)')
  let ref=''
  for(const [quality,reduce,particles] of fast||compare?[[1,false,2]]:[[1,false,2],[0,true,0],[2,false,2],[1,true,1]]){
   await js('take.preset('+[quality,reduce,particles]+');take.settle(6)')
   const row=await js('('+audit.toString()+')()')
   const eq=JSON.stringify([row.n,row.hp,row.t,row.charge,row.res,row.zones,row.threats])
   if(!ref)ref=eq
   else assert.equal(eq,ref)
   assert.deepEqual([row.n,row.boss,row.threats,row.bossWarnings,row.fx,row.zones,row.bullets],[plan.n,plan.phase,plan.w,plan.hard,plan.fx,plan.z,plan.b])
   assert.ok(row.res>0&&row.probes>15&&row.alive>=plan.alive)
   assert.equal(row.err,0)
   if(!compare){
    assert.equal(row.clipped,0)
    assert.ok(row.p10>=95&&row.p50>=130)
    assert.ok(row.faint/row.probes<.03)
   }
   const id=plan.sector+'-'+quality+(reduce?'r':'')
   const sims=quality===1&&!reduce&&!fast?vision:['none']
   rows.push({id,seed:plan.seed,quality,reduce,particles,sims,...row})
   console.log(JSON.stringify(rows.at(-1)))
   if(quality===1&&!reduce)await register('storm-'+plan.sector)
   for(const type of sims)await grab(id,type)
   if(sims.length>1)await send('Emulation.setEmulatedVisionDeficiency',{type:'none'})
  }
 }
 writeFileSync('report.json',JSON.stringify({manifest,rows},null,2))
 console.log(JSON.stringify({scenes:rows.length,captures:rows.reduce((v,r)=>v+r.sims.length,0),probes:rows.reduce((v,r)=>v+r.probes,0)}))
}finally{await close()}
