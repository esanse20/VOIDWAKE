// Compare CPU-side buffers of the synchronous and prebuilt room paths.
// No renderer, GPU synchronization or gameplay edits. Label surfaces are
// stubs here. Chrome screenshots and visibility checks cover their appearance.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('../',import.meta.url)
const load=file=>import(new URL(file,dir))
const g=new Proxy({}, {get:()=>()=>g})
globalThis.document={createElement:()=>({getContext:()=>g})}
globalThis.Image=class {decode(){return Promise.resolve()}}
const T=await load('vendor/three.module.min.js')
const {start}=await load('src/run.js')
const {encounter,tick}=await load('src/sim.js')
const {environment}=await load('src/scenery.js')
const {localize}=await load('src/compartments.js')
function digest(stat){
 const h=createHash('sha256')
 const add=(...items)=>h.update(JSON.stringify(items))
 let meshes=0,triangles=0,attributes=0
 stat.updateMatrixWorld(true)
 stat.traverse(o=>{
  assert.ok(o.matrixWorld.elements.every(Number.isFinite))
  add(o.type,o.name,o.matrixWorld.elements.map(x=>+x.toFixed(7)),o.visible,o.castShadow,o.receiveShadow)
  if(!o.isMesh&&!o.isPoints)return
  add(o.material.type,o.material.name,o.material.transparent,o.material.vertexColors)
  const geo=o.geometry
  const attr=(name,a)=>{
    if(!a)return
    add(name,a.count,a.itemSize,a.normalized)
    h.update(a.array)
    attributes++
  }
  attr('index',geo.index)
  for(const name of Object.keys(geo.attributes).sort())attr(name,geo.attributes[name])
  if(o.isInstancedMesh){attr('instanceMatrix',o.instanceMatrix);add(o.count)}
  meshes++;triangles+=(geo.index||geo.attributes.position).count/3*(o.count??1)
 })
 return {meshes,triangles,attributes,hash:h.digest('hex')}
}
const trials=[]
for(let i=0;i<5;i++){
 for(const kind of ['shop','repair','signal','anomaly','cache','ruin','battle']){
  const role='sniper',seed='ВОРОТА-'+i,r=start(seed,role,'rifle',0)
  // Compare a carried-over 7.0 expedition with the original 7.0 buffers.
  r.edition=7
  const full=kind==='battle'
  const node=full?{id:'0-0',kind,task:'clear',depth:0}:{id:'6-1',kind,depth:6}
  Object.assign(r,{stage:'battle',sector:i,depth:node.depth,node})
  if(kind==='shop')r.goods=['rail','blade','twins'].map((id,j)=>({id,gun:true,sold:j===1}))
  const s=encounter(r),h=s.world.complex
  const root=new T.Scene(),view=environment(root,s),cam=new T.PerspectiveCamera(46,1.77,.25,160)
  const inspect=()=>{
    const p=s.p,y=s.world.floor(p.x,p.z)
    cam.position.set(p.x+5,y+11,p.z+10);cam.lookAt(p.x,y,p.z);cam.updateMatrixWorld(true)
    view.update(s.t,p,cam,1,1/60,false)
    const active=h.current,entry=view.cache.get(active)
    assert.ok(entry.stat.parent)
    for(const [cell,item] of view.cache)assert.equal(!!item.stat.parent,cell===active)
    return entry.stat
  }
  // Start close to the test portal, then cross by walking with the
  // production movement code. No forced transition or forced opening.
  const gate=full?h.current.ports.find(o=>o.dj):h.doors.find(o=>o.kind===5)
  assert.ok(gate,'no seam '+[seed,kind])
  const dir=(full?gate.a===h.current:gate.b.k==='out')?1:-1
  const walk={x:dir*gate.di,z:dir*gate.dj}
  Object.assign(s.p,{x:gate.x-walk.x*4.55,z:gate.z-walk.z*4.55})
  localize(s)
  const prev=h.current
  const snapshots=[]
  let gap=false
  for(let j=0;j<180;j++){
   tick(s,j<22?{}:walk)
   const before=[s.t,s.p.x,s.p.z,s.p.hp,s.enemies.length,s.world.complex.changes,s.shots,s.hits]
   const stat=inspect()
   assert.deepEqual([s.t,s.p.x,s.p.z,s.p.hp,s.enemies.length,s.world.complex.changes,s.shots,s.hits],before)
   if(!j||!gap&&gate.q>.38||prev!==h.current){
    snapshots.push({room:h.current.id,q:+gate.q.toFixed(4),frame:j,...digest(stat)})
    if(gate.q>.38)gap=true
    if(h.current!==prev)break
   }
  }
  assert.equal(snapshots.length,3,seed+' '+kind)
  assert.equal(gate.passages,1)
  view.dispose()
  assert.equal(view.cache.size,0)
  trials.push({i,kind,seed,snapshots})
 }
}
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(trials)+'\n')
else{
 const expected=JSON.parse(readFileSync(new URL('./fixtures/geometry-7.json',import.meta.url),'utf8'))
 for(const [j,test] of trials.entries())assert.deepEqual(test,expected[j],test.seed+' · '+test.kind)
 assert.equal(trials.length,expected.length)
}
console.log('PASS geometry',trials.length,'approaches, frames',trials.flatMap(v=>v.snapshots).length)
