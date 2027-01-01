// A/B on one fixed, fully rendered WebGL frame. Measure the cost
// of retaining cutaway coverage on a surface entirely below the pilot.
// Copies to CPU for equality checks are outside the timing blocks.
import {go,close,size} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
async function profile(sector,core,blocks){
 const {stage}=qa,{gl:renderer}=stage
 const {localize}=await import('./src/compartments.js')
 const {cutaway}=await import('./src/deckKit.js')
 const {decking}=await import('./src/plating.js')
 const T=await import('./vendor/three.module.min.js')
 const engine=renderer.getContext(),query=engine.getExtension('EXT_disjoint_timer_query_webgl2')
 const frame=()=>new Promise(cb=>requestAnimationFrame(cb))
 await take.startRoom({role:'sniper',weapon:'rifle',sector,kind:'battle',
     seed:'ТИТАН-'+sector,node:{id:'0-0',kind:'battle',depth:0,task:'clear'}})
 const s=take.s,h=s.world.complex
 const flat=c=>c.tiles.every(t=>!t.gx&&!t.gz&&t.y===c.tiles[0].y)
 const candidates=h.rooms.filter(flat).sort((a,b)=>a.tiles.length-b.tiles.length)
 const cell=core?(candidates.find(o=>o.k==='core')||candidates.at(-1)):(flat(h.current)?h.current:candidates[0])
 if(!cell)throw Error('Missing planar candidate')
 const spot=cell.tiles.find(t=>!s.blocked(t,.42))??cell.tiles[0]
 Object.assign(s.p,{x:spot.x,z:spot.z})
 localize(s)
 s.resetCamera=true
 await take.settle(4)
 let floor
 stage.root.traverseVisible(o=>{if(o.isMesh&&o.material.metalnessMap&&o.material.normalMap&&o.receiveShadow)floor=o})
 if(!floor||cell!==h.current||!flat(h.current))throw Error('No matching deck displayed')
 const keep=floor.material
 const p=new T.Vector3(s.p.x,s.world.floor(s.p.x,s.p.z)+.89,s.p.z)
 const masked=decking(sector),solid=decking(sector)
 cutaway(masked,p)
 const select=m=>{floor.material=m?masked:solid}
 const render=()=>renderer.render(stage.root,stage.camera)
 const read=()=>{
  const {drawingBufferWidth:w,drawingBufferHeight:h}=engine,bytes=new Uint8Array(w*h*4)
  render()
  engine.readPixels(0,0,w,h,engine.RGBA,engine.UNSIGNED_BYTE,bytes)
  return bytes
 }
 for(const v of [0,1,1,0]){await frame();select(v);render()}
 // Material identity is part of Three's opaque sort order. Measure the
 // untouched order separately, before and after the round-trip.
 floor.material=keep
 const standard=read()
 select(0)
 const a=read()
 select(1);const b=read()
 floor.material=keep
 const original=read()
 let restoredDiff=0,referenceDiff=0,max=0,changed=0,sample=a[0]
 for(let j=0;j<a.length;j++){
  if(standard[j]!==original[j])restoredDiff++
  if(original[j]!==b[j])referenceDiff++
  if(a[j]!==b[j]){max=Math.max(max,Math.abs(a[j]-b[j]));changed++}
  sample=Math.max(sample,b[j])
 }
 const counts=[renderer.info.render.triangles,renderer.info.render.calls],all=[]
 if(query)for(let pass=0;pass<blocks;pass++){
   const flag=Number([0,1,1,0,1,0,0,1][(pass+sector*4)%8])
   const list=[]
   select(flag)
   for(let j=0;j<39;j++){
    await frame()
    if(j<5){render();continue}
    const q=engine.createQuery()
    engine.beginQuery(query.TIME_ELAPSED_EXT,q)
    render()
    engine.endQuery(query.TIME_ELAPSED_EXT)
    list.push(q)
   }
   for(let j=0;!engine.getQueryParameter(list.at(-1),engine.QUERY_RESULT_AVAILABLE)&&j<120;j++)await frame()
   if(engine.getParameter(query.GPU_DISJOINT_EXT))throw Error('Timer disjoint')
   const ms=list.map(q=>{const elapsed=engine.getQueryParameter(q,engine.QUERY_RESULT)/1e6;engine.deleteQuery(q);return +elapsed.toFixed(5)})
   if(counts[0]!==renderer.info.render.triangles||counts[1]!==renderer.info.render.calls)throw Error('Scene changed during measurement')
   all.push([flag,ms])
 }
 floor.material=keep
 masked.dispose();solid.dispose()
 const median=v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)]
 return {sector,core,cell:cell.id,deck:cell.tiles.length,installedMask:!!keep.userData.stationCut,
  sample,restoredDiff,referenceDiff,bytes:a.length,changed,max,counts,gpu:!!query,all,median:[0,1].map(k=>median(all.filter(b=>b[0]===k).flatMap(b=>b[1]))),
  lost:engine.isContextLost(),visible:document.visibilityState}
}
try{
 await size(1470,840,2)
 await go('?qa')
 await evaluate(setupControlled)
 const trial=process.argv.includes('--trial')
 const proof=process.argv.includes('--proof')
 const checks=[]
 for(let sector=0;sector<(trial?1:5);sector++)for(const core of [false,true]){
  const row=await evaluate(profile,sector,core,proof?0:trial?4:8)
  console.log('FLOOR',JSON.stringify(row))
  assert.ok(row.sample>0&&!row.lost&&row.visible==='visible')
  assert.ok(proof||!row.gpu||row.median.every(n=>n>0))
  checks.push(row)
 }
 const same=checks.every(b=>b.changed===0)
 console.log('CANDIDATE',same?'PIXEL MATCH':'REJECT, different frame')
 if(process.argv.includes('--propose'))assert.ok(same,'different frame')
 // Production keeps its masked shader even if skipping it is faster.
 assert.ok(checks.every(b=>b.installedMask&&b.restoredDiff===0),'production framebuffer differs after restoring original material')
 console.log('PASS',checks.length,'flat floors, production kept reference framebuffer')
}finally{await close()}
