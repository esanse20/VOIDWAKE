import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {roles,weapons} from '../data/gear.js'
import {coatings} from '../data/coatings.js'
import {animateHero,makeHero,emptyArmor,displayWeapon,heroClips,previewHero} from '../src/hero.js'
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {adjacent,heightOn} from '../src/world.js'

const dt=1/60,V=()=>new T.Vector3(),pose=(m,p,t=0)=>animateHero(m,Object.freeze(p),dt,t)
const here=obj=>obj.getWorldPosition(V())
function low(obj,slope=null){
 let minimum=Infinity
 obj.updateWorldMatrix(true,true)
 const point=V()
 obj.traverseVisible(mesh=>{
  const position=mesh.geometry?.attributes.position
  if(!position)return
  for(let i=0;i<position.count;i++){
    point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)
    const deck=typeof slope==='function'?slope(point):slope?slope.gx*point.x+slope.gz*point.z:0
    minimum=Math.min(minimum,point.y-deck)
  }
 })
 return minimum
}

test('Экипировка · модель каждого класса использует свой шлем и походный ранец',()=>{
 const helmets=new Set(),torsos=new Set(),widths=new Set(),checked=new Set()
 const norm=V()
 for(const {id,weapon} of roles){
   const hero=makeHero(id,weapon)
   helmets.add(hero.getObjectByName(id+':helmet').geometry)
   torsos.add(hero.getObjectByName(id+':torso').geometry)
   widths.add(hero.getObjectByName('shoulder1').position.x)
   const m=hero.getObjectByName(id+':helmet').material
   assert.equal(m.userData.suit,id)
   let tris=0,calls=0
   hero.traverse(mesh=>{
     if(!mesh.isMesh)return
     const g=mesh.geometry
     calls++;tris+=g.index.count/3
     if(checked.has(g))return
     checked.add(g)
     const a=g.attributes,n=a.position.count
     assert.ok(n>6)
     for(const key of ['color','normal','surface','coatingLayer'])assert.equal(a[key].count,n)
     assert.equal(a.surface.itemSize,4)
     assert.ok(g.boundingSphere.radius>0)
     for(let i=0;i<n;i++){
       const length=norm.fromBufferAttribute(a.normal,i).lengthSq()
       assert.ok(Math.abs(1-length)<.001,mesh.name+' normal '+i)
     }
   })
   assert.ok(tris<=32000,id+' triangles '+tris)
   assert.ok(calls<=24,id+' meshes '+calls)
 }
 assert.equal(helmets.size,roles.length)
 assert.equal(torsos.size,roles.length)
 assert.equal(widths.size,roles.length)
})

test('Оружие · '+(roles.length*weapons.length)+' сочетаний и обе точки хвата в обычной и второй атаке',()=>{
 const tools=new Set()
 for(const {id} of roles)for(const w of weapons){
   const hero=makeHero(id,w.id)
   const arm=hero.getObjectByName(id+':armament'+w.id)
   assert.ok(arm)
   tools.add(arm.geometry)
   assert.equal(hero.userData.muzzle.parent,arm)
   const support=hero.getObjectByName('support')
   assert.equal(!!support,!w.arc||w.id==='hammer')
   assert.equal(arm.parent,hero.getObjectByName('wrist-1'))
   const off=hero.getObjectByName('wrist1')
   for(const heavy of [false,true])for(const u of [0,.16,.34,.47,.68,.94,1]){
    const duration=w.rate*(heavy?1.58:1)
    pose(hero,{attack:duration*(1-u),atkDur:duration,combo:2,heavy,vx:1,vz:3},u*duration)
    if(support)assert.ok(here(off).distanceTo(here(support))<.003,id+' '+w.id+' '+u)
    assert.ok(here(hero.userData.muzzle).y>.015,id+' '+w.id+' muzzle '+u)
   }
 }
 assert.equal(tools.size,weapons.length)
})

test('Шаг · опорная стопа остаётся на месте и на наклонной плоскости',()=>{
 for(const r of roles){
  for(const [gx,gz,a] of [[0,0,0],[.5,0,-1.16],[.5,0,.39],[0,-.5,2.38]]){
   const h=makeHero(r.id,r.weapon)
   const plane=Object.freeze({x:0,z:0,y:0,gx,gz})
   const world=Object.freeze({tileAt:()=>plane})
   const player=Object.freeze({x:0,z:0,a})
   h.rotation.y=a
   animateHero(h,player,dt,0,false,world)
   for(const s of [-1,1]){
     const ankle=h.getObjectByName('ankle'+s)
     const clearance=low(ankle,plane)
     assert.ok(Math.abs(clearance)<.002,r.id+' slope '+clearance)
   }
  }
  const h=makeHero(r.id,r.weapon),foot=h.getObjectByName('ankle1')
  let prev=null,planted=0,slip=0
  for(let i=0;i<90;i++){
   const p={x:0,z:i*dt*r.speed,vx:0,vz:r.speed,a:0}
   h.position.set(p.x,0,p.z)
   pose(h,p,i*dt)
   const at=here(foot)
   if(i>22&&at.y<.119&&prev.y<.119){
     planted++
     slip=Math.max(slip,at.distanceTo(prev))
   }
   prev=at
  }
  assert.ok(planted>7,r.id+' support '+planted)
  assert.ok(slip<.003,r.id+' slip '+slip)
 }
})

test('Падение · обувь и оружие остаются над плоскостью пола',()=>{
 for(const r of roles)for(const w of weapons){
  const hero=makeHero(r.id,w.id)
  const arm=hero.getObjectByName(r.id+':armament'+w.id)
  for(const t of [.22,.42,.67,.91,1.19]){
    pose(hero,{death:t},t)
    const y=low(arm)
    assert.ok(y>-.008,r.id+' '+w.id+' '+t+' weapon '+y)
    for(const s of [-1,1])assert.ok(low(hero.getObjectByName('ankle'+s))>-.005,r.id+' foot '+t)
  }
 }
})

test('Эмали и выставочные копии · повторное использование буферов и независимое освобождение',()=>{
 const hero=makeHero('vanguard','blade')
 const mask=hero.getObjectByName('vanguard:helmet')
 for(const coating of coatings){
  const next=makeHero('vanguard','blade',[],coating.id).getObjectByName('vanguard:helmet')
  assert.equal(next.geometry,mask.geometry)
  assert.equal(next.material.userData.paint,coating.id)
 }
 const stand=emptyArmor()
 assert.ok(stand.geometry.attributes.position.count>1000)
 assert.equal(stand.geometry.attributes.surface,undefined)
 assert.notEqual(stand.geometry,mask.geometry)
 for(const w of weapons){
   const item=displayWeapon(w.id),size=new T.Box3().setFromObject(item,true).getSize(V())
   assert.ok(size.x>1.3&&size.x<2.6,w.id+' width '+size.x)
   assert.ok(size.y>.045&&size.z>.045)
   assert.notEqual(item.geometry,hero.getObjectByName('vanguard:armamentblade').geometry)
   item.geometry.dispose();item.material.dispose()
 }
})

test('Визуальная студия · все клипы и сниженная реакция на урон',()=>{
 assert.equal(new Set(heroClips.map(q=>q.id)).size,heroClips.length)
 for(const r of roles){
  const h=makeHero(r.id,r.weapon,['halo','wing','drone','plate','battery','prism'])
  for(const clip of heroClips){
   assert.match(clip.name,/\p{Script=Cyrillic}/u)
   for(const t of [0,.103,.188,.35,.51,.927,1.42]){
     previewHero(h,clip.id,dt,t)
     assert.ok(here(h.userData.muzzle).toArray().every(Number.isFinite),r.id+' '+clip.id)
   }
  }
  const pulse=h.getObjectByName(r.id+':helmet').material.userData.pulse.value
  animateHero(h,{flash:.23},dt,1)
  const max=pulse.x
  animateHero(h,{flash:.23},dt,1,true)
  assert.ok(pulse.x>0&&pulse.x<max)
 }
})

test('Симуляция даёт тот же результат с отрисовкой костюма и без неё',()=>{
 function field(role){
   const r=start('ПЛОМБА-4',role.id,role.weapon)
   r.node={kind:'battle',id:'0-0',depth:0,task:'clear'}
   return encounter(r)
 }
 for(const r of roles){
   const s=field(r),ref=field(r),h=makeHero(r.id,r.weapon)
   for(let i=0;i<174;i++){
    const input={aim:{x:4,z:15},x:Math.sin(i*.027),z:-.7,fire:i<43||i>77,
     dash:i===114,reload:i===46||i===73,skill:i===135,alt:i===91}
    tick(ref,{...input});tick(s,{...input})
    h.position.set(s.p.x,s.world?.floor(s.p.x,s.p.z)||0,s.p.z)
    h.rotation.y=s.p.a
    animateHero(h,Object.freeze({...s.p}),dt,s.t,false,s.world,Object.freeze({...s.kit}))
    assert.equal(s.p.attack,ref.p.attack)
    assert.equal(s.p.loading,ref.p.loading)
    assert.equal(s.p.dash,ref.p.dash)
   }
   assert.deepEqual(s.p,ref.p)
   assert.deepEqual(s.stats,ref.stats)
   assert.deepEqual(s.kit,ref.kit)
   assert.equal(s.shots,ref.shots)
 }
})

test('Переход на пандус · обе плоскости удерживают носки, щитки, ладони и оружие',()=>{
 const flat=Object.freeze({x:0,z:-3,i:0,j:0,y:0,gx:0,gz:0})
 const ramp=Object.freeze({x:0,z:3,i:0,j:1,y:1.5,gx:0,gz:.5})
 const tileAt=(x,z)=>z>=0?ramp:flat
 const world=Object.freeze({tileAt,adjacent,size:6})
 const deck=({x,z})=>heightOn(tileAt(x,z),x,z)
 const cases=[
   ['vanguard',.8,-.1,{}],['ghost',2.4,-.045,{attack:.34,atkDur:.7,heavy:true}],
   ['titan',.8,-.045,{death:.81}],['sniper',0,-.045,{death:1.1}],
   ['conduit',0,-.045,{death:1}],['engineer',.8,.09,{death:.93}],
   ['titan',.8,-.266,{vz:-2}],['vanguard',2.4,.09,{death:.97}]
 ]
 for(const [role,a,z,state] of cases){
  const h=makeHero(role,roles.find(r=>r.id===role).weapon)
  const p={x:0,z,a,...state}
  h.position.set(0,deck(p),z)
  h.rotation.y=a
  animateHero(h,p,dt,.7,false,world)
  const gap=low(h,deck)
  assert.ok(gap>-.002,role+' ramp '+z+' '+gap)
 }
})

test('Усечённый взмах · падение на склоне во время круговой атаки',()=>{
 const tile=Object.freeze({x:0,z:0,y:0,gx:-.5,gz:0})
 const world=Object.freeze({tileAt:()=>tile})
 for(const role of ['vanguard','titan','ghost'])for(const weapon of ['blade','twins']){
  const h=makeHero(role,weapon)
  h.rotation.y=-.711
  for(let i=0;i<64;i+=3){
    const p={x:0,z:0,a:h.rotation.y,attack:.14,atkDur:.5,heavy:true,death:i*dt}
    animateHero(h,p,dt,i*dt,false,world)
    const gap=low(h,tile)
    assert.ok(gap>-.002,role+' '+weapon+' fall '+i+' '+gap)
  }
 }
})

test('Ячейка · точный сброс виден на механизме в исходном окне симуляции',()=>{
 for(const w of weapons.filter(w=>w.cell)){
  const h=makeHero('sniper',w.id)
  const device=h.getObjectByName('sniper:actuator'+w.id),seated=device.position.clone()
  const {cell,feed}=device.material.userData
  const support=h.getObjectByName('support'),off=h.getObjectByName('wrist1')
  const move=(loading,used,attempt=false,boost=false)=>{
   const kit=Object.freeze({used,attempt,boost})
   animateHero(h,Object.freeze({loading}),dt,.7,false,null,kit)
  }
  move(.205,w.cell*.75)
  assert.ok(device.position.distanceTo(seated)>.2,w.id+' travel')
  assert.equal(cell.value.x,.25)
  assert.equal(feed.value.z,w.id==='plasma'?.75:0)
  for(const progress of [.419,.42,.51,.7,.701]){
   move(progress,w.cell*.75)
   assert.equal(cell.value.y,progress>=.42&&progress<=.7?.5:0,w.id+' '+progress)
   if(progress>=.42&&progress<=.7){
    assert.ok(device.position.distanceTo(seated)<.0001)
    assert.ok(here(off).distanceTo(here(support))<.003)
   }
  }
  move(.55,w.cell*.75,true)
  assert.equal(cell.value.y,0)
  move(0,0,true,true)
  assert.deepEqual(cell.value.toArray(),[1,1])
 }
})

test('Покой в ангаре · при снижении движения приводы и оснастка неподвижны',()=>{
 for(const weapon of ['gravity','disc','bio','plasma']){
  const hero=makeHero('conduit',weapon,['halo','wing'])
  const still=()=>{
   animateHero(hero,Object.freeze({}),dt,.7,true)
   hero.updateMatrixWorld(true)
   const result=[]
   hero.traverseVisible(node=>result.push(...node.matrixWorld.elements))
   return result
  }
  assert.deepEqual(still(),still(),weapon)
 }
})

test('Сетка · грани костюмов, оснастки и оружия имеют площадь и согласованные нормали',()=>{
 const checked=new Set()
 const a=V(),b=V(),c=V(),face=V(),n=V()
 for(const {id} of roles)for(const w of weapons){
  const hero=makeHero(id,w.id,['halo','wing','drone','plate','battery','prism'])
  hero.traverse(mesh=>{
   const g=mesh.geometry
   if(!g||checked.has(g))return
   checked.add(g)
   const {position,normal}=g.attributes,index=g.index.array
   for(let j=0;j<index.length;j+=3){
    a.fromBufferAttribute(position,index[j])
    b.fromBufferAttribute(position,index[j+1]).sub(a)
    c.fromBufferAttribute(position,index[j+2]).sub(a)
    face.crossVectors(b,c)
    if(!(face.lengthSq()>4e-20))assert.fail(mesh.name+' area '+j/3)
    face.normalize()
    for(let i=j;i<j+3;i++){
     n.fromBufferAttribute(normal,index[i])
     if(!(face.dot(n)>-.05))assert.fail(mesh.name+' normal '+j/3)
    }
   }
  })
 }
})
