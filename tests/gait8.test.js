import {test} from 'node:test'
import assert from 'node:assert/strict'
import {assay,liveTrack} from './gaitMeasure8.mjs'
import {shock} from './gaitShock8.mjs'
import {roles} from '../data/gear.js'
import {makeHero,animateHero} from '../src/hero.js'
import {drive} from '../src/handling.js'
import {room} from '../src/room.js'
import {Vector3} from '../vendor/three.module.min.js'
const results=assay(8)
test('Локомоция · восемь направлений, устойчивый контакт обеих стоп у десяти классов',()=>{
 assert.equal(results.length,10)
 for(const row of results){
  const paths=Object.values(row).filter(r=>r?.stepsIn3s)
  assert.equal(paths.length,8)
  for(const p of paths){
   assert.ok(p.held>=60,row.role+' support')
   assert.ok(p.slipMm<1,row.role+' slip '+p.slipMm)
   assert.ok(p.airFrames>0&&p.airFrames<100)
   assert.ok(p.peakFootStep<.32)
   assert.ok(p.roll>3&&p.rise>.009&&p.knee>65)
  }
  assert.ok(row.forward.footLift>row.left.footLift)
  assert.ok(row.forward.leanAvg>row.back.leanAvg)
 }
})
test('Локомоция · десять профилей переноса веса и опоры',()=>{
 const get=id=>results.find(r=>r.role===id).forward
 assert.equal(new Set(results.map(r=>r.forward.footLift)).size,10)
 assert.ok(get('ghost').stepsIn3s>get('titan').stepsIn3s)
 assert.ok(get('ghost').airFrames>get('titan').airFrames)
 assert.ok(get('diver').sway>get('sniper').sway)
 assert.ok(get('marrow').turn>get('cryo').turn)
 assert.ok(get('marrow').leanAvg>get('vanguard').leanAvg)
})
test('Локомоция · настоящие скорости, шлюз, рывок и атака на ходе в 7.0 и 8.0',()=>{
 for(const r of results)for(const track of [r.track,liveTrack(roles.find(q=>q.id===r.role),7)]){
  assert.ok(track.finite&&track.crossing>0&&track.dash&&track.cast,r.role+JSON.stringify(track))
  assert.ok(Math.abs(track.speed-r.speed)<.002,r.role+' '+track.speed)
 }
})
test('Локомоция · резкое наведение за спину, остановка, смена направления и хват',()=>{
 const probe=shock()
 assert.equal(probe.tooMany,0)
 assert.equal(probe.frames,13500)
 for(const r of probe.values){
  assert.ok(r.peak<.4,r.id+' '+r.peak)
  assert.ok(r.min>.16,r.id+' '+r.min)
 }
})
test('Локомоция · при упоре в стену шаг прекращается, скольжение вдоль стены возобновляет шаг',()=>{
 for(const role of roles){
  const hall=room({seed:'СТЕНА',sector:0,edition:8,node:{kind:'boss',id:'7-0',depth:7,task:'boss'}})
  const p=hall.p={x:hall.w-.7,z:0,a:.38,vx:0,vz:0,r:.42}
  const dt=1/60,h=makeHero(role.id,role.weapon)
  const ankle=h.getObjectByName('ankle1')
  let anchor,high=0
  for(let i=0;i<145;i++){
   const along=i>=112
   drive(hall,along?.6:1,along?.8:0,role.speed,dt)
   h.position.set(p.x,0,p.z);h.rotation.y=p.a
   animateHero(h,Object.freeze({...p}),dt,dt*i)
   const pos=ankle.getWorldPosition(new Vector3())
   if(i===90)anchor=pos
   if(i>90&&!along)assert.ok(anchor.distanceTo(pos)<.001,role.id)
   if(along)high=Math.max(high,pos.y)
  }
  assert.ok(high>.18&&p.z>1&&Math.abs(p.x-hall.w+.42)<.00001)
 }
})
test('Локомоция · нижняя граница обеих подошв при беге по прямому и наклонному настилу',()=>{
 const vertex=new Vector3()
 for(const role of roles){
  const h=makeHero(role.id,role.weapon)
  const boots=[-1,1].map(side=>h.getObjectByName('ankle'+side))
  for(const a of [0,.5,1.56,2,Math.PI])for(const gz of [0,-.5,.5]){
   const plane=Object.freeze({x:0,z:0,y:0,gx:0,gz})
   const world=Object.freeze({tileAt:()=>plane})
   let gap=Infinity
   for(let i=0;i<60;i++){
    const z=(i+1)*role.speed/60
    h.position.set(0,z*gz,z)
    h.rotation.y=a
    animateHero(h,Object.freeze({x:0,z,a,vx:0,vz:role.speed}),1/60,i/60,false,world)
    h.updateMatrixWorld(true)
    for(const boot of boots)boot.traverseVisible(mesh=>{
     if(!mesh.isMesh)return
     const pos=mesh.geometry.attributes.position
     for(let j=0;j<pos.count;j++){
      vertex.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld)
      gap=Math.min(gap,vertex.y-vertex.z*gz)
     }
    })
   }
   assert.ok(Math.abs(gap)<.001,role.id+' '+gz+' '+a+' '+gap)
  }
 }
})
