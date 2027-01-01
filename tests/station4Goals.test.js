import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {start} from '../src/run.js'
import {trip} from '../src/scout.js'
import {encounter,tick} from '../src/sim.js'
import {copies} from '../src/stationStage.js'
import {goals,localGoals} from '../src/stationGoals.js'

function load(i,task){
 const r=start('ПОЛЯРИС-'+i,'vanguard','blade')
 r.node={kind:'station',id:'3-2',depth:3,task}
 r.stage='battle';r.sector=i;r.depth=3
 const s=encounter(task==='terminal'?trip(i,'ЭОС-7'):r)
 const animated=[],stat=new T.Group()
 goals({s,i,stat,animated})
 function draw(t,reduced=false,cam){
  for(const f of animated)f(t,s.p,.05,reduced,1,0,cam)
  stat.updateMatrixWorld(true)
 }
 return {s,draw,stat}
}
function matrix(o,i){
 const m=new T.Matrix4()
 if(o.isInstancedMesh)o.getMatrixAt(i,m)
 return m.premultiply(o.matrixWorld)
}
const tasks=['collect','escape','lasers','destroy','terminal']

test('Геометрия четырёх заданий помещается в радиус цели на каждой палубе',()=>{
 for(const task of tasks)for(let i=0;i<5;i++){
  const {s,draw,stat}=load(i,task)
  const before=JSON.stringify([s.p,s.items,s.steps,s.key])
  draw(1.84)
  assert.equal(stat.children.length,2)
  for(const o of stat.children){
   assert.equal(o.isInstancedMesh?o.count:1,s.items.length)
   const {position}=o.geometry.attributes
   const p=new T.Vector3()
   for(const [j,g] of s.items.entries()){
    const m=matrix(o,j),base=s.world.floor(g.x,g.z)
    let r=0,lo=Infinity,hi=-Infinity
    for(let k=0;k<position.count;k++){
     p.fromBufferAttribute(position,k).applyMatrix4(m)
     r=Math.max(r,Math.hypot(p.x-g.x,p.z-g.z))
     lo=Math.min(lo,p.y-base);hi=Math.max(hi,p.y-base)
    }
    assert.ok(r<=(g.r??.72),task+' '+r)
    assert.ok(lo>=-.001&&hi<1.86,task+' '+lo+' '+hi)
   }
  }
  assert.equal(JSON.stringify([s.p,s.items,s.steps,s.key]),before)
 }
})

test('Установки реагируют на реальную активацию и удар, не подсказывают ключ заранее',()=>{
 for(const [i,task] of tasks.slice(0,4).entries()){
  const {s,draw,stat}=load(i,task)
  const [rack,head]=stat.children,target=s.items[0]
  Object.assign(s.p,{x:target.x-.19,z:target.z+1.55,a:Math.PI})
  s.t=2.8
  draw(s.t)
  assert.equal(head.count,3)
  if(task==='escape'){
   const old=head.instanceMatrix.array.slice()
   s.key=(s.key+1)%3
   draw(s.t)
   assert.deepEqual(head.instanceMatrix.array,old)
  }
  for(let f=0;f<151&&!target.used;f++){
   tick(s,task==='destroy'?{fire:true,alt:true,auto:true,aim:target}:{use:true,tapUse:true})
  }
  assert.ok(target.used,task)
  const remaining=s.items.filter(o=>!o.used).length
  const before=JSON.stringify([s.p,s.items,s.steps])
  for(let k=0;k<9;k++)draw(s.t+.05*k)
  assert.equal(rack.count,3)
  assert.equal(head.count,remaining)
  assert.equal(head.visible,remaining>0)
  assert.equal(JSON.stringify([s.p,s.items,s.steps]),before)
 }
})

test('Режим без движения останавливает вставку, проход сквозь точку оставляет торс открытым',()=>{
 for(const [i,task] of tasks.entries()){
  const {s,draw,stat}=load(i,task)
  const [rack,head]=stat.children,g=s.items[0]
  Object.assign(s.p,{x:g.x,z:g.z+1.49})
  draw(2,true)
  const old=matrix(head,0)
  draw(7,true)
  assert.deepEqual(matrix(head,0),old)
  Object.assign(s.p,{x:g.x,z:g.z})
  draw(7,true)
  assert.ok(matrix(rack,0).elements[5]<.24)
  assert.ok(matrix(head,0).elements[5]<.24)
  assert.ok(!g.used)
 }
})

test('Отдельные терминалы не дублируют защиту, сопровождение, архив и прилавки',()=>{
 const target={kind:'escort'},terminal={kind:'terminal'}
 for(const kind of ['vault','shop','repair','signal','anomaly','ruin','cache']){
  const world=kind==='vault'?null:{port:kind}
  assert.deepEqual(localGoals({items:[terminal],kind,world}),[])
 }
 for(const kind of ['defend','escort']){
  target.kind=kind
  assert.deepEqual(localGoals({items:[target],target}),[])
 }
 const s=encounter(trip(1,'ЭОС-7'))
 assert.equal(localGoals(s)[0],s.items[0])
})

test('У одинаковых узлов общая геометрия, своя поза и независимая видимость на краях кадра',()=>{
 const stat=new T.Group(),animated=[],set=copies(stat,animated)
 let calls=0
 const shape=B=>{calls++;B.box(0x543a14,0,0,0,1.8,2,2)}
 const left=set.add('shaft',shape,.9,.42)
 const right=set.add('shaft',shape,.9,.42)
 const single=set.add('fixture',shape,.38,.28)
 set.finish()
 assert.equal(calls,2)
 const [shaft,fixture]=stat.children
 const cam=new T.PerspectiveCamera(60,1,.1,80)
 cam.position.set(0,0,10);cam.lookAt(0,0,0);cam.updateMatrixWorld(true)
 const draw=(busy=0)=>{
  animated[0](2,{},.06,false,1,busy,cam)
  stat.updateMatrixWorld(true)
 }
 left.position.x=-6.66;right.position.x=12;single.position.x=9
 draw()
 assert.equal(shaft.count,1)
 assert.equal(fixture.visible,false)
 assert.ok(matrix(shaft,0).elements[12]<-6.64)
 const old=shaft.material.userData.stationPower.value
 left.position.x=-17;right.position.x=6.66;single.position.x=-1
 right.rotation.y=.587
 draw(.91)
 assert.ok(shaft.material.userData.stationPower.value<old)
 assert.equal(shaft.count,1)
 assert.ok(matrix(shaft,0).elements[12]>6.64)
 assert.equal(fixture.visible,true)
 assert.equal(matrix(fixture,0).elements[12],-1)
 shaft.castShadow=true
 draw()
 assert.equal(shaft.count,2)
 right.visible=false
 draw()
 assert.equal(shaft.count,1)
 left.visible=false
 draw()
 assert.equal(shaft.count,0)
 assert.equal(shaft.visible,false)
})
