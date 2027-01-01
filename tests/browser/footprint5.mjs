// Real GLSL coverage, measured separately from depth occlusion and FPS.
// A vertical orthographic probe maps every texel centre to one point in metres.
// The ordinary perspective camera is then used for the evidence screenshots.
import assert from 'node:assert/strict'
import {go,close,size,shot} from './chrome.mjs'
import {evaluate} from './actions5.mjs'
import {setupControlled} from './controlled.mjs'
async function coverageAudit(){
 const T=await import('./vendor/three.module.min.js')
 const {warnings}=await import('./src/telegraph.js')
 const {inside}=await import('./src/sim.js')
 const {localize}=await import('./src/compartments.js')
 const gl=qa.stage.gl,side=1024,half=8,scale=2*half/side
 const rt=new T.WebGLRenderTarget(side,side,{depthBuffer:false,stencilBuffer:false})
 const target=gl.getRenderTarget(),color=gl.getClearColor(new T.Color()),alpha=gl.getClearAlpha(),scissor=gl.getScissorTest()
 const camera=new T.OrthographicCamera(-half,half,half,-half,.1,60)
 camera.up.set(0,0,-1)
 const pixels=new Uint8Array(side*side*4)
 const stage={root:new T.Scene(),reduce:false}
 const fields=[
  {kind:'circle',r:2.52},{kind:'line',r:7.6,width:1.55},{kind:'ring',r:4.05,width:2.55},
  {kind:'cone',r:5.24,arc:1.78},{kind:'ring',r:5.35,width:1.58},{kind:'ring',r:6.34,width:1.75}
 ]
 const totals=[]
 function fire(s,point,a,f){
  s.warns.length=0
  s.warn({type:'coil',name:'Проверка',...point},{...f,...point,a,delay:1.2,dmg:12})
  const o=s.warns[0]
  if(!o)throw Error('Missing volume')
  o.time=.34
  return o
 }
 try{
  gl.setRenderTarget(rt);gl.setScissorTest(false)
  gl.setClearColor(0,0)
  for(const seed of ['A0','A1','A7','A24']){
   const n=Number(seed.slice(1))
   await take.startRoom({seed,sector:n%5,kind:'battle',role:'vanguard',weapon:'blade'})
   const s=take.s
   const ramp=s.world.tiles.find(t=>t.style==='ramp'&&!s.blocked(t,.65))
   const points=[{x:ramp.x,z:ramp.z},{x:1.26,z:3.88},{x:-1.9,z:-.46}]
   for(const p of points){
    if(s.blocked(p,.42))continue
    camera.position.set(p.x,30,p.z);camera.lookAt(p.x,0,p.z)
    for(const f of fields)for(const a of [.37,1.2658,2.3578]){
     const o=fire(s,p,a,f)
     warnings(stage,s)
     gl.setRenderTarget(rt)
     gl.clear()
     gl.render(stage.root,camera)
     gl.readRenderTargetPixels(rt,0,0,side,side,pixels)
     const stats={seed,p,a,kind:f.kind,r:o.r,n:0,expected:0,behind:0,miss:0,leak:0,nearest:0}
     for(let i=2;i<side;i+=8)for(let j=3;j<side;j+=8){
      const x=p.x+(i+.5-side/2)*scale,z=p.z-(j+.5-side/2)*scale
      const q={x,z,r:0},idx=(i+j*side)*4
      if(s.blocked(q,s.p.r))continue
      // Only remove the antialiased outer edge of the volume. Keep all
      // projected cover boundaries, even when crossing a ramp or corner.
      const d=Math.hypot(x-p.x,z-p.z),u=(x-p.x)*Math.cos(a)-(z-p.z)*Math.sin(a),v=(x-p.x)*Math.sin(a)+(z-p.z)*Math.cos(a)
      const dist=f.kind==='ring'?Math.abs(d-o.r)-f.width/2:
       f.kind==='line'?Math.max(Math.abs(u)-f.width/2,-v,v-o.r):
       f.kind==='cone'?Math.max(d-o.r,d*(Math.cos(f.arc*.5)-v/(d||1))):d-o.r
      if(Math.abs(dist)<scale*2)continue
      const inShape=inside(o,q),hit=inShape&&s.lineOfSight(o,q,.01),painted=pixels[idx+3]>0
      stats.n++
      if(hit)stats.expected++
      else if(inShape)stats.behind++
      if(hit===painted)continue
      if(hit)stats.miss++;else stats.leak++
      let nearest=99
      outer:for(let gap=1;gap<=28;gap++){
       for(const [di,dj] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]){
        const X=i+di*gap,Z=j+dj*gap
        if(X<0||Z<0||X>=side||Z>=side)continue
        const alt={x:x+di*gap*scale,z:z-dj*gap*scale,r:0}
        const change=hit?pixels[(X+Z*side)*4+3]>0:inside(o,alt)&&s.lineOfSight(o,alt,.01)
        if(change){nearest=Math.ceil(100*Math.hypot(di,dj)*gap*scale);break outer}
       }
      }
      stats.nearest=Math.max(stats.nearest,nearest)
     }
     totals.push(stats)
    }
   }
  }
  if(gl.getContext().getError())throw Error('WebGL error')
 }finally{
  gl.setRenderTarget(target);gl.setClearColor(color,alpha);gl.setScissorTest(scissor)
  rt.dispose()
  for(const m of stage.riskPool||[]){m.geometry.dispose();m.material.dispose()}
 }
 window.photoMask5=async index=>{
  const id=[0,1,7,24][index]
  await take.startRoom({seed:'A'+id,sector:id%5,role:'vanguard',weapon:'blade',kind:'battle'})
  const s=take.s
  const p=index===3?{x:-1.9,z:-.46}:index===1?{x:1.26,z:3.88}:s.world.tiles.find(t=>t.style==='ramp'&&!s.blocked(t,.65))
  Object.assign(s.p,index===1?{x:-4.7,z:2.6}:{x:p.x,z:p.z+.42})
  localize(s)
  s.spawns.length=0
  if(s.world.complex.current!==s.world.complex.at(p))throw Error('wrong compartment for picture')
  const o=fire(s,{x:p.x,z:p.z},[0,1.2658,.37,1.2658][index],fields[[2,4,2,5][index]])
  s.resetCamera=true
  await take.settle(5)
  if(!qa.stage.riskPool.some(m=>m.last===o&&m.visible))throw Error('missing projected ring')
  return [s.world.id,o.kind,o.r,s.world.complex.current.id]
 }
 const sum=field=>totals.reduce((n,r)=>n+r[field],0)
 return {n:totals.length,points:sum('n'),expected:sum('expected'),screened:sum('behind'),miss:sum('miss'),leak:sum('leak'),
  maxCM:Math.max(...totals.map(r=>r.nearest)),cases:totals.filter(r=>r.leak||r.miss)}
}
try{
 await size(1440,810);await go('?qa')
 await evaluate(setupControlled)
 const result=await evaluate(coverageAudit)
 console.log(JSON.stringify(result))
 assert.ok(result.points>900000&&result.expected>30000&&result.screened>2000)
 for(let i=0;i<4;i++){
  console.log('frame',await evaluate(j=>photoMask5(j),i))
  await shot(['ramp','coil','hatch','split'][i]+'.png')
 }
 assert.ok(result.miss+result.leak<.001*result.expected)
 assert.ok(result.maxCM<24)
 console.log('PASS isolated WebGL mask, including covered areas, and perspective pass')
}finally{await close()}
