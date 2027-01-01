import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {kit,light,cutaway} from '../src/deckKit.js'
import {frame,steel} from '../src/stationHull.js'
import {incline} from '../src/passages.js'
import {biome,customObstacle} from '../src/biomes.js'
import {exhibit,echoRoom} from '../src/echoRoom.js'
import {lock} from '../src/stationDoor.js'
import {fragments} from '../data/transmissions.js'
import {start} from '../src/run.js'
import {encounter} from '../src/sim.js'
import {random} from '../src/map.js'
import {heightOn} from '../src/world.js'

const V=()=>new T.Vector3(),group=()=>new T.Group()
function geometry(g){
 const {position,normal,color,uv,coat}=g.attributes
 assert.ok(position.array.every(Number.isFinite))
 assert.ok(g.index.array.every(k=>k<position.count))
 assert.equal(g.index.count%3,0)
 for(const a of [normal,color,uv,coat]){
  assert.equal(a.count,position.count)
  assert.ok(a.normalized)
 }
 let err=0
 for(let k=0;k<normal.count;k++){
  const n=Math.hypot(normal.getX(k),normal.getY(k),normal.getZ(k))
  err=Math.max(err,Math.abs(1-n))
 }
 assert.ok(err<.007)
}

test('Пакет палубы не замыкает индексы после 65 536 вершин и не делит память с новым залом',()=>{
 const first=group(),b=kit(first)
 for(let j=0;j<2800;j++)b.box(steel,j%48,0,(j/48)|0,.5,.5,.5)
 b.finish()
 const g=first.children[0].geometry
 assert.equal(g.attributes.position.count,2800*24)
 assert.ok(g.index.array instanceof Uint32Array)
 assert.equal(g.index.count,2800*36)
 assert.ok(g.index.array.some(k=>k>65535))
 geometry(g)
 const positions=g.attributes.position.array.slice()
 const second=group(),q=kit(second)
 q.box(steel,0,0,0,1,1,1)
 q.finish()
 assert.ok(second.children[0].geometry.index.array instanceof Uint16Array)
 assert.deepEqual(g.attributes.position.array,positions)
})

test('Усечение сохраняет карты проката и назначается ровно один раз',()=>{
 const b=kit(group()),pilot=V()
 b.box(light(0xc0eefe),1,2,3,1,1,1)
 const mat=b.finish()
 cutaway(mat,pilot,true)
 const key=mat.customProgramCacheKey()
 cutaway(mat,V())
 assert.equal(mat.customProgramCacheKey(),key)
 const compile=()=>{
  const {vertexShader,fragmentShader}=T.ShaderLib.standard
  const shader={uniforms:{},vertexShader,fragmentShader}
  mat.onBeforeCompile(shader)
  return shader
 }
 const shader=compile(),u=shader.uniforms
 assert.equal(u.deckPilot.value,pilot)
 assert.equal(u.stationPower,mat.userData.stationPower)
 assert.equal(u.stationWear.value,compile().uniforms.stationWear.value)
 assert.ok(u.stationWear.value.isDataTexture)
 assert.match(shader.vertexShader,/instanceMatrix/)
 assert.match(shader.fragmentShader,/texture2D\(stationWear/)
 assert.match(shader.fragmentShader,/discard/)
 assert.equal(shader.vertexShader.split('uniform vec3 deckPilot').length,2)
})

test('Статические участки вне камеры отсекаются, источники теней остаются',()=>{
 const scene=group(),b=kit(scene,true),steps=[]
 for(const x of [0,36]){
  b.zone(x,0);b.box(steel,x,0,0,2,2,2)
 }
 b.finish(null,steps)
 assert.equal(scene.children.length,2)
 const cam=new T.PerspectiveCamera(54,16/9,.1,80)
 const show=()=>{
  cam.updateMatrixWorld()
  for(const step of steps)step(1,{},.016,false,1,0,cam)
  return scene.children.map(o=>o.visible)
 }
 cam.position.set(0,0,8)
 assert.deepEqual(show(),[true,false])
 scene.children[1].castShadow=true
 assert.deepEqual(show(),[true,true])
 scene.children[1].castShadow=false
 cam.position.x=36
 assert.deepEqual(show(),[false,true])
})

test('Рифление на всех четырёх уклонах следует функции высоты мира',()=>{
 for(let i=0;i<5;i++)for(const [gx,gz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
  const scene=group(),b=kit(scene)
  const t=Object.freeze({x:18,y:-1.5,z:24,gx,gz,i:3,j:4})
  const F=frame(b,t.x,t.y,t.z,.627,gx,gz)
  const [x,y,z]=F.p(1.13,.14,-.27)
  assert.ok(Math.abs(y-heightOn(t,x,z)-.14)<1e-6)
  incline(b,t,()=>{},light(0xFFFFFF),i);b.finish()
  const g=scene.children[0].geometry,p=g.attributes.position
  geometry(g)
  let low=Infinity,high=-Infinity
  for(let k=0;k<p.count;k++){
   const h=p.getY(k)-heightOn(t,p.getX(k),p.getZ(k))
   low=Math.min(low,h);high=Math.max(high,h)
  }
  assert.ok(low>=0&&high<=.043)
 }
})

test('Опоры пяти секторов вписываются в 10 исходных радиусов и высоту отсечения',()=>{
 const radii=[.8,.86,.88,.89,.97,1,1.04,1.05,1.32,1.6]
 for(let i=0;i<5;i++)for(const r of radii)for(let j=0;j<6;j++){
  const holder=group(),animated=[]
  const H=customObstacle({i,j,o:Object.freeze({r}),holder,animated})
  assert.equal(holder.children.length,1)
  const g=holder.children[0].geometry,a=g.attributes.position
  if(j===0)geometry(g)
  let radius=0,y=0
  for(let k=0;k<a.count;k++){
   radius=Math.max(radius,Math.hypot(a.getX(k),a.getZ(k)))
   y=Math.max(y,a.getY(k))
  }
  assert.ok(Math.abs(radius-r)<1e-6,'sector '+i+' radius '+r)
  assert.ok(y<=H+.001&&y>1.3,'sector '+i+' height '+H)
 }
})

test('Обе половины шлюза освобождают проход на палубе и в малом архиве',()=>{
 for(const archive of [false,true]){
  const stat=group(),animated=[],s={complete:false}
  if(!archive)s.world={exit:{x:6,y:3,z:-18},size:6}
  const x=archive?0:6,y=archive?0:3,z=archive?-7.501:-21.891
  const ctx={stat,s,i:3,pilot:V(),animated,glow(){}}
  const b=kit(stat,true)
  lock(ctx,b,archive?{x,y,z,arrows:false}:undefined)
  b.finish()
  const sides=stat.children.filter(v=>v.isGroup)
  const boxes=()=>sides.map(o=>new T.Box3().setFromObject(o)).sort((a,b)=>a.min.x-b.min.x)
  assert.equal(sides.length,2)
  const [l,r]=boxes()
  assert.ok(Math.abs(l.max.x-x)<.05&&Math.abs(r.min.x-x)<.05)
  assert.ok(l.max.z-z<.89&&r.max.z-z<.89)
  s.complete=true
  for(let n=0;n<75;n++)for(const step of animated)step(n/60,{},1/60)
  const [L,R]=boxes()
  assert.ok(L.max.x<x-1.49&&R.min.x>x+1.49)
  assert.equal(L.min.y,l.min.y)
  assert.equal(R.min.z,r.min.z)
 }
})

test('Пять экспонатов кодекса остаются за кромкой, три формы используют один меш',()=>{
 for(let i=0;i<5;i++){
  const obj=group()
  exhibit(obj,i)
  const b=new T.Box3().setFromObject(obj)
  assert.equal(obj.name,fragments[i][0])
  assert.ok(b.max.z<=-3&&b.min.x>=-3&&b.max.x<=3)
  assert.ok(b.max.y>3&&b.max.y<4.6)
  if(i===3)assert.equal(obj.children.find(m=>m.isInstancedMesh)?.count,3)
 }
})

test('Лифт виден только после чтения записи, визуализация оставляет состояние в покое',()=>{
 const r=start('ЧТЕНИЕ-06','vanguard','blade')
 Object.assign(r,{sector:2,depth:3,node:{kind:'elite',id:'3-2',depth:3,task:'clear'}})
 const s=encounter(r),w=s.world
 w.deploy()
 const stat=group(),animated=[]
 const state=()=>JSON.stringify([r,w.sites,w.express,s.p,s.discovery])
 const before=state()
 echoRoom({s,i:r.sector,stat,animated},V())
 const exit=stat.getObjectByName(w.express.name)
 for(const step of animated)step(1,s.p,.016,false,1,0)
 assert.equal(exit.visible,false)
 assert.equal(state(),before)
 w.echo.used=true
 const after=state()
 for(const step of animated)step(2,s.p,.016,true,0,1)
 assert.equal(exit.visible,true)
 assert.equal(state(),after)
})

test('В режиме без движения машины арен и архивов сохраняют позу при смене времени',()=>{
 const cam=new T.PerspectiveCamera()
 for(let i=1;i<5;i++)for(const kind of ['vault','boss']){
  const stat=group(),animated=[]
  const s=Object.freeze({kind,enemies:Object.freeze([Object.freeze({boss:true,phase:2})])})
  const vault=kind==='vault'
  biome({i,s,stat,animated,w:vault?5.8:11.5,h:vault?6.6:9,rand:random('ЛЁД-1'),glow(){},ao(){}})
  const state=(t,reduced)=>{
   for(const step of animated)step(t,{},.017,reduced,1,0,cam)
   stat.updateMatrixWorld()
   const poses=[]
   stat.traverse(o=>{if(o.isMesh)poses.push(o.matrixWorld.toArray())})
   return poses
  }
  stat.traverse(o=>{if(o.isMesh)geometry(o.geometry)})
  assert.deepEqual(state(.167,true),state(5.193,true))
  assert.notDeepEqual(state(.167,false),state(5.193,false))
 }
})
