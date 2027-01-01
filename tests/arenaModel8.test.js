import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {environment} from '../src/scenery.js'
import {heightOn} from '../src/world.js'
import {localize} from '../src/compartments.js'

// CPU geometry only. All label surfaces and texture loaders are stubs.
test('Ядро 8.0 · пол, ширина прохода, закрытое и открытое состояние шлюза, изоляция при переходе',t=>{
 const oldDoc=globalThis.document,oldImage=globalThis.Image
 const g=new Proxy({}, {get:()=>()=>g})
 globalThis.document={createElement:()=>({getContext:()=>g})}
 globalThis.Image=class {decode(){return Promise.resolve()}}
 t.after(()=>{
  if(oldDoc===undefined)delete globalThis.document
  else globalThis.document=oldDoc
  if(oldImage===undefined)delete globalThis.Image
  else globalThis.Image=oldImage
 })
 const sections=new Set(),styles=new Set(),sectors=new Set()
 let crossings=0,plates=0
 for(let i=0;i<500&&(sections.size<9||styles.size<14||sectors.size<5);i++){
  const depth=i%5?2:0
  const run=Object.assign(start('ПАНЕЛЬ-'+i,'ghost','rifle'),{sector:i%5,depth,node:{id:depth+'-1',kind:'battle',task:'clear',depth}})
  const s=encounter(run),w=s.world,h=w.complex,c=h.rooms.find(q=>q.k==='core')
  if(sections.has(w.expansion.name)&&styles.has(c.style)&&sectors.has(s.sector))continue
  sections.add(w.expansion.name);styles.add(c.style);sectors.add(s.sector)
  const d=h.current.ports.find(o=>o.a===c||o.b===c)
  const sign=d.a===c?-1:1,dir={x:d.di*sign,z:d.dj*sign}
  Object.assign(s.p,{x:d.x-dir.x*4.64,z:d.z-dir.z*4.64})
  localize(s)
  const root=new T.Scene(),view=environment(root,s),cam=new T.PerspectiveCamera(46,1.77,.25,160)
  const inspect=()=>{
   const p=s.p,y=w.floor(p.x,p.z)
   cam.position.set(p.x+5,y+11,p.z+10);cam.lookAt(p.x,y,p.z);cam.updateMatrixWorld(true)
   view.update(s.t,p,cam,1,1/60,false)
   const visible=[]
   root.traverse(o=>{if(o.userData.room)visible.push(o.userData.room)})
   assert.deepEqual(visible,[h.current.id])
   const group=view.cache.get(h.current).stat
   assert.equal(group.children.filter(o=>o.userData.seal===d.id).length,1)
   return group
  }
  inspect()
  let halfway=false
  for(let n=0;n<150&&h.current!==c;n++){
   tick(s,dir)
   inspect()
   if(d.q>0&&d.q<1)halfway=true
  }
  assert.ok(halfway&&d.passages===1&&h.current===c)
  const stat=inspect()
  const floor=stat.children.find(o=>o.material?.normalMap)
  const a=floor.geometry.attributes.position
  assert.equal(a.count,c.tiles.length*6)
  for(const [k,tile] of c.tiles.entries())for(let j=6*k;j<6*k+6;j++){
    const x=a.getX(j),z=a.getZ(j)
    assert.equal(Math.abs(x-tile.x),3)
    assert.equal(Math.abs(z-tile.z),3)
    assert.ok(Math.abs(a.getY(j)-heightOn(tile,x,z))<1e-5)
  }
  plates+=c.tiles.length
  assert.deepEqual(stat.children.flatMap(o=>o.userData.seal?[o.userData.seal]:[]).sort(),c.ports.map(d=>d.id).sort())
  view.dispose();assert.equal(view.cache.size,0)
  crossings++
 }
 assert.equal(sections.size,9);assert.equal(sectors.size,5);assert.equal(styles.size,14)
 console.log('MODELS',JSON.stringify({crossings,plates}))
})
