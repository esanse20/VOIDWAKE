// More focused than stress.mjs. Keep 12 living and displayed enemies for
// every timed step. No HP changes, invulnerability or altered AI. One tick
// per browser frame. Disable adaptive reduction equally in both editions.
import {go,close,size} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
async function sample(sector,quality){
 const {stage,tick}=qa,renderer=stage.gl,web=renderer.getContext()
 const ext=web.getExtension('EXT_disjoint_timer_query_webgl2')
 if(!ext)throw Error('Missing GPU timer')
 const frame=()=>new Promise(r=>requestAnimationFrame(r))
 const {isolated}=await import('./tests/relocate.js')
 const seed='CLOSED-21'
 await take.startRoom({role:'vanguard',weapon:'blade',seed,sector,kind:'battle',quality,node:{id:'0-0',kind:'battle',depth:0,task:'clear'}})
 const s=take.s
 Object.assign(s.p,{x:0,z:4});s.resetCamera=true
 isolated(s)
 for(let i=0;i<12;i++){
  const a=6.28*i/12
  s.spawn(['hound','orb','spider'][i%3],7*Math.sin(a),6*Math.cos(a)-1)
 }
 stage.resolution.locked=true
 const marks=s.spawns.map(e=>[e.type,e.x,e.z])
 const roster=marks.map(o=>o[0])
 if(roster.length!==12)throw Error('Failed to place all attackers '+roster)
 await take.settle(3)
 for(let n=0;n<68;n++){
  tick(s,{})
  if(n%12===0)take.paint()
 }
 const size=()=>[web.drawingBufferWidth,web.drawingBufferHeight,stage.renderWidth,stage.renderHeight]
 const buffer=size()
 const advance=()=>tick(s,{x:.46*Math.sin(s.t*3),z:.4*Math.cos(s.t*4),aim:{x:0,z:-4}})
 const live=()=>s.enemies.filter(e=>!e.death&&e.hp>0)
 const visible=()=>[...new Set(roster)].reduce((sum,t)=>sum+(stage.actorPool.get(t)||[]).filter(o=>o.parent===stage.root&&o.visible).length,0)
 const ready=()=>live().length===12&&visible()===12&&!s.done
 for(let n=0;n<22;n++){
  await frame();advance();take.paint()
  if(!ready())throw Error('Setup '+[s.t,s.p.hp,live().length,visible()])
 }
 const render=renderer.render,queries=[],frames=[]
 renderer.render=function(...args){
  const q=web.createQuery()
  web.beginQuery(ext.TIME_ELAPSED_EXT,q)
  try{return render.apply(this,args)}
  finally{web.endQuery(ext.TIME_ELAPSED_EXT);queries.push(q)}
 }
 let t=await frame()
 const pos=()=>live().map(o=>[o.x,o.z])
 const first=pos(),start=s.t
 try{
  for(let n=0;n<151;n++){
   const now=await frame(),cpu=performance.now()
   advance();take.paint()
   const span=performance.now()-cpu
   if(!ready())throw Error('Lost fighter '+[n,s.t,s.p.hp,live().length,visible()])
   if(size().some((u,i)=>u!==buffer[i]))throw Error('Changed size')
   const info=renderer.info.render
   frames.push([Math.round((now-t)*1000),Math.round(span*1000),info.triangles,info.calls,s.p.hp,s.bullets.length,s.warns.length])
   t=now
  }
 }finally{renderer.render=render}
 for(let k=0;k<110&&!web.getQueryParameter(queries.at(-1),web.QUERY_RESULT_AVAILABLE);k++)await frame()
 if(queries.length!==frames.length||web.getParameter(ext.GPU_DISJOINT_EXT))throw Error('Invalid timer')
 const gpu=queries.map(q=>{
  if(!web.getQueryParameter(q,web.QUERY_RESULT_AVAILABLE))throw Error('Unresolved GPU timer')
  const t=web.getQueryParameter(q,web.QUERY_RESULT);web.deleteQuery(q);return Math.round(t/1000)
 })
 // Attach the next animation interval to the work submitted before it.
 const observed=frames.slice(0,-1).map((row,i)=>[frames[i+1][0],...row.slice(1)])
 const lights=[]
 stage.root.traverseVisible(o=>{if(o.isLight)lights.push(o.type)})
 return {version:document.querySelector('[name="application-version"]').content,
  viewport:[innerWidth,innerHeight,devicePixelRatio],quality:stage.quality,buffer,sector,seed,marks,first,last:pos(),live:live().length,
  visible:visible(),elapsed:s.t-start,frames:observed,gpu:gpu.slice(0,-1),shadows:stage.shadows,lights,
  aa:web.getContextAttributes().antialias,hidden:document.hidden,lost:web.isContextLost()}
}
try{
 await size(1470,840,2)
 await go('?qa')
 await evaluate(setupControlled)
 for(const [sector,q] of [[3,1],[3,2],[2,2],[2,1]]){
  const s=await evaluate(sample,sector,q)
  console.log('CROWD',JSON.stringify(s))
  assert.ok(!s.lost&&!s.hidden&&s.aa&&s.quality===q&&s.visible===12&&s.live===12)
  assert.ok(s.frames.length===150&&s.gpu.length===150&&s.gpu.every(t=>t>0&&t<1e6))
  assert.ok(s.first.some(([x,z],i)=>Math.hypot(s.last[i][0]-x,s.last[i][1]-z)>1))
 }
 console.log('PASS 4 scenes, 600 measured intervals, twelve live and displayed opponents, fixed buffers')
}finally{await close()}
