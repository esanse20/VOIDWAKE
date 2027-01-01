// Exercise resolution transitions on real WebGL, with artificial frame intervals.
// This test checks active viewport dimensions and targeting, never reports FPS.
import {go,js,size,shot,close} from './chrome.mjs'
import assert from 'node:assert/strict'
try{
 await size(1470,840,2)
 await go('?qa')
 const steps=await js(`(()=>{
   const {stage,g,command}=qa
   g.v.settings.quality=2
   stage.resize(2)
   command('new')
   Object.assign(g.c,{seed:'ВЕГА-1',weapon:'rifle',role:'sniper'})
   command('start');command('node:0-0');command('enter')
   const s=g.sim,p=s.p,canvas=stage.canvas,report=[]
   g.page='frame'
   p.x+=.7;s.t=2.2
   const frame=dt=>stage.draw(s,dt,g.v.settings)
   const check=(name)=>{
    const at=stage.screen(p.x,p.z),q=stage.aim(at.x,at.y)
    const error=Math.hypot(p.x-q.x,p.z-q.z)
    const box=canvas.getBoundingClientRect()
    const w=stage.renderWidth,h=stage.renderHeight,ctx=stage.gl.getContext()
    const visible=[box.width*w/canvas.width,box.height*h/canvas.height,box.left,box.bottom]
    const view=Array.from(ctx.getParameter(ctx.VIEWPORT)),scissor=Array.from(ctx.getParameter(ctx.SCISSOR_BOX))
    report.push({name,w,h,t:s.t,css:canvas.clientWidth,visible,quality:g.v.settings.quality,error,
      view,scissor,clip:ctx.isEnabled(ctx.SCISSOR_TEST),backing:[canvas.width,canvas.height]})
   }
   const repeat=(n,dt)=>{for(let j=0;j<n;j++)frame(dt)}
   repeat(4,.083);repeat(28,1/60);frame(.083);repeat(16,1/60)
   check('single')
   repeat(5,1/30);check('sustained')
   frame(0);check('pause')
   repeat(29,1/30);check('minimum')
   repeat(9,1/60);check('held')
   window.redrawDensity=()=>{frame(0);check('after');return report.at(-1)}
   return report
 })()`)
 await shot('scaled.png')
 const resized=await js(`(()=>{
   const {stage}=qa
   stage.resize(2)
   return window.redrawDensity()
 })()`)
 await shot('full.png')
 steps.push(resized)
 const menu=await js(`(()=>{
   const {stage,command}=qa
   stage.resolution.ratio=2160/innerWidth
   stage.reduceViewport()
   window.redrawDensity()
   command('home')
   return {page:qa.g.page,w:stage.renderWidth,transform:stage.canvas.style.transform,clip:stage.gl.getScissorTest()}
 })()`)
 assert.deepEqual(menu,{page:'home',w:2880,transform:'',clip:false})
 console.log(JSON.stringify({steps,menu}))
 assert.deepEqual(steps.map(v=>v.w),[2880,2480,2480,2160,2160,2880])
 for(const v of steps){
  assert.deepEqual(v.backing,[2880,1645])
  assert.equal(v.clip,v.w!==2880)
  if(v.clip){
   assert.deepEqual(v.view,[0,0,v.w,v.h])
   assert.deepEqual(v.scissor,v.view)
  }
  assert.ok(v.visible.every((n,i)=>Math.abs(n-[1470,840,0,840][i])<.05))
  assert.equal(v.t,2.2)
  assert.equal(v.css,1470)
  assert.equal(v.quality,2)
  assert.ok(v.error<1e-5)
 }
 console.log('PASS synthetic frame intervals, real viewport and scissor, stable backing, resize, camera inverse, unmodified game clock')
}finally{await close()}
