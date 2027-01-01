import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {dist} from '../src/room.js'
import {encounter,tick} from '../src/sim.js'
import {transferOffer,transferCost} from '../src/rescue.js'
import {trace,inputCopy} from '../src/labScenario.js'
import {machine} from '../src/equipment.js'
import {Box3} from '../vendor/three.module.min.js'

function scene(task='defend',i=0){
 const r=start('ПОСТ-'+i)
 Object.assign(r,{sector:i%5,depth:3,node:{kind:'rescue',id:'3-0',depth:3,task}})
 return encounter(r)
}
const press={use:true,tapUse:true}
const wait=(s,n,input={})=>{for(let i=0;i<n;i++)tick(s,input)}
function park(s){
 const q=s.target
 Object.assign(q,{x:s.door.x,z:s.door.z+.6})
 Object.assign(s.p,{x:q.x,z:q.z+1.57})
 s.t=28;s.hazard=45
 tick(s)
 assert.ok(q.docked)
}
test('Генератор · целый корпус и удержание клавиши не требуют щита. Ремонт однократный',()=>{
 const s=scene(),q=s.target,p=s.p,shield=p.shield
 assert.equal(transferOffer(s),undefined)
 tick(s,press);q.hp-=93
 wait(s,6,{use:true})
 assert.equal(p.shield,shield)
 tick(s)
 assert.deepEqual(transferOffer(s),{docking:false,ready:true,label:'Ремонт генератора +60',cost:12,amount:60})
 tick(s,press)
 assert.ok(q.powered)
 assert.equal(p.shield,shield-12)
 assert.equal(q.hp,q.max-33)
 assert.equal(p.wait,4)
 assert.equal(s.received,0)
 assert.equal(s.limit,38)
 assert.ok(s.effects.some(f=>f.kind==='beam'&&f.X===q.x&&f.Z===q.z))
 wait(s,30)
 tick(s,press)
 assert.equal(q.hp,q.max-33);assert.equal(p.shield,shield-12)
 assert.equal(transferOffer(s),undefined)
})
test('Генератор · цена ограничена половиной ёмкости. Без запаса и через стену энергия не уходит',()=>{
 const s=scene(),q=s.target,p=s.p
 q.hp-=9;s.shieldMax=6;p.shield=2;p.wait=3
 assert.equal(transferCost(s),3)
 assert.equal(transferOffer(s).ready,false)
 tick(s,press)
 assert.equal(p.shield,2);assert.equal(q.hp,q.max-9)
 tick(s);p.shield=6
 const clear=s.lineOfSight
 s.lineOfSight=()=>false
 tick(s,press)
 assert.ok(!q.powered)
 s.lineOfSight=clear;tick(s)
 const loc={x:p.x,z:p.z}
 p.x=q.x+4
 assert.equal(transferOffer(s),undefined)
 Object.assign(p,loc)
 tick(s,press)
 assert.equal(q.hp,q.max)
 assert.equal(p.shield,3)
})
test('Стыковка · передача недоступна на подходе, при нехватке времени, после завершения и разрушения',()=>{
 const s=scene('escort')
 tick(s,press)
 assert.ok(!s.target.powered)
 park(s)
 s.t=s.limit-5.8
 tick(s,press)
 assert.ok(!s.target.powered)
 s.t=s.limit;tick(s)
 assert.ok(s.complete&&!s.failed)
 assert.equal(transferOffer(s),undefined)
 const dead=scene()
 dead.target.hp=0;tick(dead,press)
 assert.ok(dead.failed&&!dead.target.powered)
 assert.equal(dead.p.shield,dead.shieldMax)
})
test('Стыковка · ускорение с 43 до 37 с сохраняет игровые часы и воспроизводится в записи',()=>{
 const a=scene('escort'),b=scene('escort')
 for(const s of [a,b])park(s)
 const t=a.t
 for(const s of [a,b]){
  tick(s,s===a?press:inputCopy(press))
  assert.equal(s.limit,37)
  assert.equal(s.t,t+1/60)
  assert.equal(s.p.shield,s.shieldMax-12)
  assert.equal(s.target.hp,s.target.max)
  assert.equal(s.received,0)
  wait(s,31);tick(s,press);assert.equal(s.limit,37)
 }
 assert.equal(trace(a),trace(b))
 a.t=36.95;tick(a);assert.ok(!a.complete)
 wait(a,4);assert.ok(a.complete&&!a.failed)
})
test('Аварийный ремонт · нажатие в замедлении дожидается следующего шага один раз',()=>{
 const s=scene()
 s.target.hp-=100
 s.stop=.04
 tick(s,{tapUse:true})
 assert.equal(s.target.hp,s.target.max-100)
 wait(s,5)
 assert.equal(s.target.hp,s.target.max-40)
 assert.equal(s.p.shield,s.shieldMax-12)
})
test('Спасение · у генератора собственная опора и независимо вращающаяся катушка',()=>{
 const a=machine('generator'),b=machine('generator'),pod=machine('escort')
 const core=a.getObjectByName('induction')
 assert.ok(core&&!pod.getObjectByName('induction'))
 core.rotation.y=1.5
 assert.equal(b.getObjectByName('induction').rotation.y,0)
 assert.equal(core.children[0].geometry,b.getObjectByName('induction').children[0].geometry)
 const box=new Box3().setFromObject(a)
 assert.ok(box.min.y>=0&&box.max.y<1.6&&box.max.x>.62)
 a.traverse(o=>{if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))})
})
test('Сопровождение · капсула доезжает до шлюза с запасом на всех боевых планах',()=>{
 const plans=new Set()
 for(let n=0;n<128;n++){
  const s=scene('escort',n),q=s.target
  if(plans.has(s.world.id))continue
  plans.add(s.world.id)
  for(let step=0;dist(q,s.door)>.82&&step<37*60;step++){
   const v=s.toward(q,s.door)
   s.move(q,v.x*1.35/60,v.z*1.35/60)
   assert.ok(!s.blocked(q,q.r))
  }
  assert.ok(dist(q,s.door)<=.82,'ПОСТ-'+n)
  tick(s)
  assert.ok(q.docked)
 }
 assert.equal(plans.size,11)
})
