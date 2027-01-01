import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {start} from '../src/run.js'
import {encounter} from '../src/sim.js'
import {heightOn,planCount} from '../src/world.js'
import {sectors} from '../data/world.js'
import {buildDecks} from '../src/decks.js'
import {landmarks} from '../src/landmarks.js'

// Exercise geometry in Node. Browser tests cover the actual atlas drawing,
// shader, scene depth and text. This stub only supplies a canvas for labels.
function labels(t){
 const previous=globalThis.document
 const g=new Proxy({}, {get:()=>()=>g})
 globalThis.document={createElement:()=>({getContext:()=>g})}
 t.after(()=>{
  if(previous===undefined)delete globalThis.document
  else globalThis.document=previous
 })
}
function make(i,n,kind='elite'){
 const r=start('ОРБИТА-'+n,'vanguard','blade')
 Object.assign(r,{sector:i,depth:3,node:{kind,id:'3-2',depth:3,task:kind==='elite'?'clear':undefined}})
 if(kind==='shop')r.goods=['rail','blade','twins'].map((id,j)=>({id,gun:true,sold:j===1}))
 const s=encounter(r),stat=new T.Group(),animated=[],floor=new T.MeshStandardMaterial()
 const ctx={s,i,stat,animated,floor,accent:sectors[i][2],glow:()=>new T.Group()}
 return ctx
}
function snapshot(s){
 const w=s.world
 return JSON.stringify([s.run,w.tiles,w.sites,s.obstacles,s.items,s.terminal,s.p,w.echo,w.express])
}
function draw(ctx){
 const {s,stat,animated}=ctx,p=s.p,cam=new T.PerspectiveCamera(46,1.77,.25,160)
 const y=s.world.floor(p.x,p.z)
 cam.position.set(p.x+5,y+11,p.z+10);cam.lookAt(p.x,y,p.z);cam.updateMatrixWorld(true)
 for(const reduced of [true,false]){
  for(const f of animated)f(3.71,p,.05,reduced,1,.61,cam)
  stat.updateMatrixWorld(true)
  stat.traverse(o=>{
   assert.ok(o.matrixWorld.elements.every(Number.isFinite))
   if(o.isInstancedMesh){
    assert.ok(o.count<=o.instanceMatrix.count)
    assert.ok(o.instanceMatrix.array.every(Number.isFinite))
   }
  })
 }
}

test('Сетка пола совпадает с физическими высотами всех 12 планировок и раскрытых крыльев',t=>{
 labels(t)
 // The service vestibule belongs to a peaceful room.
 const seeds=[3,40,10,0,23,0,31,9,0,8,21,2]
 assert.equal(seeds.length,planCount)
 for(const [id,n] of seeds.entries()){
  const ctx=make(id%5,n,id===8?'shop':'elite')
  const {s,floor}=ctx,w=s.world
  assert.equal(w.id,id)
  if(id%2)w.deploy()
  const state=snapshot(s)
  const tiles=new Set()
  ctx.piece=(material,geometry,x,y,z)=>{
   if(material!==floor)return
   const tile=w.tileAt(x,z),a=geometry.attributes.position
   assert.equal(a.count,4)
   for(let j=0;j<a.count;j++){
    const expected=heightOn(tile,x+a.getX(j),z+a.getZ(j))
    assert.ok(Math.abs(y+a.getY(j)-expected)<1e-5)
   }
   tiles.add(tile)
  }
  buildDecks(ctx);landmarks(ctx)
  assert.equal(tiles.size,w.tiles.length)
  draw(ctx)
  assert.equal(snapshot(s),state)
 }
})

test('У каждого из шести служебных помещений своя установка у штатного выхода',t=>{
 labels(t)
 const names=new Set()
 for(const [j,kind] of ['shop','repair','signal','anomaly','cache','ruin'].entries()){
  const ctx=make(j%5,j,kind),{s,stat}=ctx,w=s.world
  const state=snapshot(s)
  ctx.pilot=new T.Vector3()
  landmarks(ctx)
  assert.ok(w.port)
  const bay=stat.getObjectByName(w.port)
  assert.ok(bay)
  assert.deepEqual(bay.position.toArray(),[w.exit.x,w.exit.y,w.exit.z])
  assert.ok(Number.isInteger(ctx.portTint))
  names.add(w.port)
  draw(ctx)
  assert.equal(snapshot(s),state)
 }
 assert.equal(names.size,6)
})
