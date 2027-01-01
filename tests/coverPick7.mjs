// Prototype conservative reach tests, unrelated to game state.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=pathToFileURL(resolve('.')+'/')
const load=file=>import(new URL(file,dir))
const g=new Proxy({}, {get:()=>()=>g})
globalThis.document={createElement:()=>({getContext:()=>g})}
globalThis.Image=class {decode(){return Promise.resolve()}}
const T=await load('vendor/three.module.min.js')
const {start}=await load('src/run.js')
const {encounter}=await load('src/sim.js')
const {environment}=await load('src/scenery.js')
const {localize}=await load('src/compartments.js')
const {coverBounds,needsWindow}=await load('tests/hullBounds7.js')
const {setups,yaw}=await load('src/view.js')
const cameras=setups.map(([a,f,d])=>{
 const angle=a*Math.PI/180
 const arm=new T.Vector3(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle)).multiplyScalar(d)
 const cam=f?new T.PerspectiveCamera(f,1.77,.25,160):new T.OrthographicCamera(-1,1,1,-1,.1,150)
 cam.position.copy(arm);cam.lookAt(0,0,0);return {cam,arm}
})
const sizes=[1,2,4,6,12,36]
const rows=[]
for(let sector=0;sector<(process.argv.includes('--one')?1:5);sector++){
 const r=Object.assign(start('ТИТАН-'+sector,'sniper','rifle'),{stage:'battle',sector,depth:3,node:{id:'0-0',kind:'battle',depth:0,task:'clear'}})
 const s=encounter(r),h=s.world.complex
 const root=new T.Scene(),env=environment(root,s)
 for(const cell of [h.current,h.rooms.find(c=>c.k==='core'),h.rooms.find(c=>c.k==='out')]){
  const spot=cell.tiles.find(t=>!s.blocked(t,.42))
  Object.assign(s.p,{x:spot.x,z:spot.z});localize(s)
  assert.equal(h.current,cell)
  const {cam}=cameras[0]
  cam.updateMatrixWorld(true)
  env.update(s.t,s.p,cam,1,1/60,false)
  const stat=env.cache.get(cell).stat
  stat.updateMatrixWorld(true)
  const shells=stat.children.filter(o=>o.isMesh&&o.material.customProgramCacheKey()==='eos-coat-4/undercroft-04')
  assert.equal(shells.length,1,cell.id+' '+stat.children.filter(o=>o.isMesh).map(o=>o.material.customProgramCacheKey()).join(',').slice(0,89))
  const mesh=shells[0]
  assert.ok(mesh.matrixWorld.equals(new T.Matrix4()))
  const counts=sizes.map(g=>coverBounds(mesh.geometry,g)),clear=sizes.map(()=>0)
  const row={sector,room:cell.id,n:0,faces:mesh.geometry.index.count/3,clear}
  for(const t of cell.tiles)for(const ox of [-2,0,2])for(const oz of [-2,0,2]){
   const x=t.x+ox,z=t.z+oz
   if(s.blocked({x,z},.42)||h.at({x,z})!==cell)continue
   const target=new T.Vector3(x,s.world.floor(x,z)+.89,z)
   for(const {arm,cam} of cameras){
    cam.position.copy(target).addScaledVector(arm,.94)
    cam.position.x+=Math.cos(z*.7)*1.3;cam.position.z+=Math.sin(x*.72)*1.3
    cam.position.y-=.53;cam.updateMatrixWorld(true)
    row.n++
    for(const [k,blocks]of counts.entries())if(!needsWindow(blocks,target,cam))clear[k]++
   }
  }
  rows.push(row)
 }
 env.dispose()
}
const all=rows.reduce((n,r)=>n+r.n,0)
console.log('Fixed meshes',JSON.stringify(rows))
console.log(JSON.stringify({all,tri:rows.reduce((n,r)=>n+r.faces,0),sizes,eligible:sizes.map((_,i)=>rows.reduce((n,r)=>n+r.clear[i],0))}))
