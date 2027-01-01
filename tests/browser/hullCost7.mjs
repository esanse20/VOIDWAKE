// On a frozen scene and the same materials, switch only the standard
// wall's cutaway hook. No material cloning, scene culling, stepping the
// game or changing profile. Frame reads do not enter timer measurements.
import {go,close,size} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
async function hull(sector,place,passes){
 const {stage}=qa,{gl:renderer}=stage
 const {localize}=await import('./src/compartments.js')
 const {stationMaterial}=await import('./src/stationFinish.js')
 const {coverBounds,needsWindow}=await import('./tests/hullBounds7.js')
 const engine=renderer.getContext(),query=engine.getExtension('EXT_disjoint_timer_query_webgl2')
 const frame=()=>new Promise(cb=>requestAnimationFrame(cb))
 const seed='ТИТАН-'+sector
 await take.startRoom({role:'sniper',weapon:'rifle',sector,kind:'battle',seed,
   node:{id:'0-0',kind:'battle',depth:0,task:'clear'}})
 const s=take.s,h=s.world.complex
 const cell=place==='core'?h.rooms.find(c=>c.k==='core'):place==='out'?h.rooms.find(c=>c.k==='out'):h.current
 if(!cell)throw Error('Missing test room')
 const spot=cell.tiles.find(t=>!s.blocked(t,.42))
 if(!spot)throw Error('Blocked sample '+sector+' '+place)
 Object.assign(s.p,{x:spot.x,z:spot.z})
 localize(s)
 s.resetCamera=true
 await take.settle(5)
 if(h.current!==cell)throw Error('Wrong active cell')
 const base=stationMaterial(),hooks=new Map()
 let meshes=0,boxes
 stage.root.traverseVisible(o=>{
  if(!o.isMesh||!o.parent.userData.room||o.material.customProgramCacheKey()!==base.customProgramCacheKey()+'/undercroft-04')return
  const m=o.material
  boxes=coverBounds(o.geometry)
  // Three caches both program variants by key, but holds one uniform
  // set per material. Keep the original pilot vector in that set, even
  // when the plain program doesn't use it. Otherwise a cached restore
  // could accidentally use a pilot value left over from another mesh.
  const masked=m.onBeforeCompile
  const plain=function(shader,gl){
   masked.call(this,{...shader},gl)
   base.onBeforeCompile.call(this,shader,gl)
  }
  hooks.set(m,[masked,m.customProgramCacheKey,plain]);meshes++
 })
 if(meshes!==1)throw Error('Expected one fixed wall mesh '+sector+' '+place)
 const groups=boxes.length/6
 const guardAt=()=>needsWindow(boxes,{x:s.p.x,y:s.world.floor(s.p.x,s.p.z)+.89,z:s.p.z},stage.camera)
 const move=({x,z})=>{
  Object.assign(s.p,{x,z})
  localize(s)
  if(cell!==h.current)throw Error('Wrong chamber')
  s.resetCamera=true
  take.paint()
 }
 // Look for both conditions using the actual game camera. Only time the
 // first safe position, if one exists. Compare a protected view separately.
 let safe,guarded,probed=0
 search:for(const [a,b] of [[0,0],[2,2],[0,2],[-2,2],[-2,-2],[2,-2],[-2,0],[2,0],[0,-2]])for(const tile of cell.tiles){
  const pos={x:tile.x+a,z:tile.z+b}
  if(h.at(pos)!==cell||s.blocked(pos,.42))continue
  move(pos)
  probed++
  if(guardAt())guarded??=pos
  else safe??=pos
  if(safe&&guarded)break search
 }
 const spotToTime=safe||guarded
 if(!spotToTime)throw Error('No eligible tile')
 move(spotToTime)
 await take.settle(3)
 const guard=guardAt()
 const useMask=flag=>{
  for(const [m,[fn,key,plain]] of hooks){
   m.onBeforeCompile=flag?fn:plain
   m.customProgramCacheKey=flag?key:base.customProgramCacheKey
   m.needsUpdate=true
  }
 }
 const render=()=>renderer.render(stage.root,stage.camera)
 const read=()=>{
  const {drawingBufferWidth:w,drawingBufferHeight:h}=engine,pixels=new Uint8Array(w*h*4)
  render()
  engine.readPixels(0,0,w,h,engine.RGBA,engine.UNSIGNED_BYTE,pixels)
  return pixels
 }
 const compare=(a,b)=>{
  let different=0,strong=0,maxDelta=0
  for(let j=0;j<a.length;j++){
   const d=Math.abs(a[j]-b[j])
   if(!d)continue
   maxDelta=Math.max(d,maxDelta)
   different++
   if(d>3)strong++
  }
  return {different,strong,maxDelta}
 }
 const reference=read(),counts=[renderer.info.render.triangles,renderer.info.render.calls]
 if(!reference.some((u,i)=>i%4!==3&&u>115))throw Error('Empty frame')
 for(const v of [0,1]){useMask(v);await frame();render()}
 useMask(0)
 const open=read()
 const blocks=[]
 if(query)for(let k=0;k<passes;k++){
  const flag=[1,0,0,1,0,1,1,0][(k+sector*4)%8]
  useMask(flag)
  const ids=[]
  for(let n=0;n<26;n++){
   await frame()
   if(n<6){render();continue}
   const item=engine.createQuery()
   engine.beginQuery(query.TIME_ELAPSED_EXT,item)
   render()
   engine.endQuery(query.TIME_ELAPSED_EXT)
   ids.push(item)
  }
  for(let n=0;n<120&&!engine.getQueryParameter(ids.at(-1),engine.QUERY_RESULT_AVAILABLE);n++)await frame()
  if(engine.getParameter(query.GPU_DISJOINT_EXT)||!engine.getQueryParameter(ids.at(-1),engine.QUERY_RESULT_AVAILABLE))throw Error('Unavailable timer')
  const ms=ids.map(q=>{const t=engine.getQueryParameter(q,engine.QUERY_RESULT);engine.deleteQuery(q);return t/1e6})
  if(counts[0]!==renderer.info.render.triangles||counts[1]!==renderer.info.render.calls)throw Error('Scene changed')
  blocks.push([flag,ms])
 }
 useMask(1);const restored=read()
 const restoredDiff=compare(restored,reference).different
 let control=null
 if(guarded&&!guard){
  move(guarded)
  if(!guardAt())throw Error('Protected position changed')
  const original=read()
  useMask(false);const bypass=read()
  useMask(true);const again=read()
  control={pos:guarded,...compare(original,bypass),restoredDiff:compare(original,again).different}
 }
 base.dispose()
 return {seed,place,cell:cell.id,sector,meshes,guard,groups,probed,spotToTime,control,materials:hooks.size,counts,...compare(reference,open),restoredDiff,blocks,
  visible:document.visibilityState,buffer:[engine.drawingBufferWidth,engine.drawingBufferHeight],q:stage.quality,lost:engine.isContextLost()}
}
try{
 await size(1470,840,2)
 await go('?qa')
 await evaluate(setupControlled)
 const trial=process.argv.includes('--trial')
 let n=0
 for(let i=0;i<(trial?1:5);i++)for(const p of ['in','core','out']){
  const info=await evaluate(hull,i,p,trial?4:8)
  console.log('HULL',JSON.stringify(info))
  assert.equal(info.visible,'visible')
  assert.equal(info.restoredDiff,0)
  if(info.control)assert.equal(info.control.restoredDiff,0)
  assert.ok(info.blocks.length&&!info.lost&&info.q===1&&info.meshes===1)
  assert.ok(info.blocks.every(([,ms])=>ms.length===20&&ms.every(n=>n>0)))
  n++
 }
 console.log('PASS',n,'fixed chambers, matched calls, triangles and restored picture')
}finally{await close()}
