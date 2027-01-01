import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group} from '../vendor/three.module.min.js'
import {warnings} from '../src/telegraph.js'
import {encounter,inside} from '../src/sim.js'
const read=id=>JSON.parse(readFileSync(new URL('./balance5/results/'+id+'.json',import.meta.url)))
const room=seed=>encounter({seed,openSeams:true,sector:Number(seed.slice(1))%5,node:{id:'3-2',task:'clear',kind:'battle',depth:3},
 depth:3,difficulty:0,role:'vanguard',weapon:'blade',mods:[],hp:128,charge:0,rule:0})
const ring=(x,z,r=4.05,width=2.55,a=0)=>({kind:'ring',x,z,r,width,a,dmg:12,delay:1.55})
function emit(s,o){
 s.warn({type:'coil',name:'Контроль',x:o.x,z:o.z},o)
 return s.warns.at(-1)
}
function lightAt(o,m,p){
 const dx=p.x-o.x,dz=p.z-o.z,c=Math.cos(o.a),b=Math.sin(o.a),diameter=2*o.r+o.width
 const {widthSegments:n,heightSegments:k}=m.geometry.parameters
 const x=(.5+(dx*c-dz*b)/diameter)*n,y=(.5-(dz*c+dx*b)/diameter)*k
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
 const at=(a,h)=>m.geometry.attributes.coverage.getX((i+a)+(j+h)*(n+1))
 const f=u+v<=1?at(0,0)*(1-u-v)+at(0,1)*v+at(1,0)*u:at(1,1)*(u+v-1)+at(0,1)*(1-u)+at(1,0)*(1-v)
 return f>=.45
}
test('Укрытия · 38 спорных мест на уклонах совпадают с расчётом удара',()=>{
 const rows=read('history/pre-boundary').disputed
 assert.equal(rows.length,38)
 for(const q of rows){
  const s=room(q.seed),stage={root:new Group()}
  const p=s.world.tiles.find(t=>t.style==='ramp'&&!s.blocked(t,.65))??s.world.tiles.find(t=>!s.blocked(t,.65))
  const o=emit(s,ring(p.x,p.z,4.05,2.55,q.a))
  warnings(stage,s)
  assert.equal(inside(o,{...q,r:0}),true)
  assert.equal(s.lineOfSight(o,q,.01),q.sight)
  assert.equal(lightAt(o,stage.riskPool[0],q),q.sight)
 }
})
test('Укрытия · узкий просвет между шахтой и кристаллом не теряет внешнее кольцо',()=>{
 const s=room('A1'),stage={root:new Group()},p={x:-4.360970207036141,z:2.7906755286987295,r:0}
 const o=emit(s,ring(1.26,3.88,5.35,1.58,1.2658))
 assert.equal(inside(o,p)&&s.lineOfSight(o,p,.01),true)
 warnings(stage,s)
 assert.equal(lightAt(o,stage.riskPool[0],p),true)
})
test('Предупреждения · смена масштаба переиспользует меши, повторный кадр не проверяет лучи заново',()=>{
 const s=room('A0'),stage={root:new Group()}
 const ramp=s.world.tiles.find(t=>t.style==='ramp'&&!s.blocked(t,.65)),sight=s.lineOfSight
 let rays=0
 s.lineOfSight=(...args)=>{rays++;return sight(...args)}
 for(let i=0;i<24;i++){
  const r=[2.28,5.35,6.34][i%3]
  s.warns.length=0
  const o=emit(s,ring(ramp.x,ramp.z,r,1.58,1.1))
  warnings(stage,s)
  const count=rays
  assert.ok(count>0)
  o.time*=.5
  warnings(stage,s)
  assert.equal(count,rays)
  assert.deepEqual(stage.riskPool.filter(m=>m.visible).map(m=>m.last),[o])
  assert.equal(stage.riskPool.find(m=>m.visible).material.uniforms.progress.value,.5)
 }
 assert.equal(stage.riskPool.length,3)
 s.warns.length=0
 warnings(stage,s)
 assert.ok(stage.riskPool.every(m=>!m.last&&!m.visible))
})
