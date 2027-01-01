// Compare the warning mesh actually constructed by the game to an independent
// point and disc model, then deliver warnings through the ordinary fixed tick.
// Three.js geometry and shader uniforms only. No canvas, WebGL or audio device.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Group} from '../../../vendor/three.module.min.js'
import {inside,encounter,tick} from '../../../src/sim.js'
import {warnings} from '../../../src/telegraph.js'
import {room} from '../../../src/room.js'

const {cos,sin,abs,hypot,PI,min,max,floor,atan2}=Math
const flags=new Set(process.argv.slice(2))
for(const flag of flags)assert.ok(['--wide','--coil','--large','--check'].includes(flag),'Unexpected argument '+flag)
const coil=flags.has('--coil'),large=flags.has('--large'),extra=coil||large
assert.ok(Number(coil)+Number(large)+Number(flags.has('--wide'))<=1)
const wide=flags.has('--wide')||extra
const grid=wide?{steps:41,horizontal:.637,vertical:.167}:{steps:37,horizontal:.21,vertical:.68}
const placements=[]
const close=(x,y,n=2e-5)=>assert.ok(abs(x-y)<=n,'Coordinate error '+x+' / '+y)
const fixtures=coil?{
 circle:{r:2.76},line:{r:10.1,width:1.16},ring:{r:5.35,width:1.58},cone:{r:5.24,arc:1.78}
}:large?{
 circle:{r:5.72},line:{r:14.1,width:1.1},ring:{r:6.34,width:1.75},cone:{r:5.1,arc:1.75}
}:{
 circle:{r:2.52},line:{r:7.6,width:1.55},ring:{r:4.05,width:2.55},cone:{r:2.08,arc:1.75}
}
const hashes={}
for(const key of ['src/telegraph.js','src/room.js','src/sim.js','src/world.js','src/walking.js',
 'vendor/three.module.min.js','vendor/three.core.min.js','tests/balance5/branches/volumes.mjs']){
 hashes[key]=createHash('sha256').update(readFileSync(new URL('../../../'+key,import.meta.url))).digest('hex')
}
const plan=n=>({seed:'A'+n,sector:n%5,node:{id:'3-2',task:'clear',kind:'battle',depth:3},
 depth:3,difficulty:0,role:'vanguard',weapon:'blade',mods:[],hp:128,charge:0,rule:0})
const counts=()=>({shapes:0,vertices:0,ramps:0,points:0,centres:0,edge:0,screened:0,clear:0,
 suppressedCentres:0,visibleShadows:0,binarySuppressedCentres:0,binaryVisibleShadows:0,safeTicks:0,hitTicks:0,edgeTicks:0,blockedTicks:0})
const byKind=Object.fromEntries(Object.keys(fixtures).map(k=>[k,counts()]))
const disputed=[]
const layouts=new Map()
for(let n=0;n<144;n++){
 const scene=room(plan(n))
 if(!layouts.has(scene.world.id))layouts.set(scene.world.id,n)
}
assert.equal(layouts.size,11)
const input=(origin,a,kind)=>({...fixtures[kind],kind,x:origin.x,z:origin.z,a,dmg:12,delay:2/60})
const emit=(s,origin,a,kind)=>{
 s.warn({...origin,type:'hound',name:'Контроль'},input(origin,a,kind))
 assert.equal(s.warns.length,1)
 return s.warns[0]
}
// Signed inside distance for the renderer's nominal footprint. Outside a
// sector, the closest point can be on the side or on its terminal corner.
function footprint(kind,u,x,z){
 const r=u.radius.value,w=u.width.value,d=hypot(x,z)
 if(kind==='line'){
  const dx=w/2-abs(x),dz=min(z,r-z)
  return dx>=0&&dz>=0?min(dx,dz):-hypot(min(dx,0),min(dz,0))
 }
 if(kind==='ring')return w/2-abs(d-r)
 if(kind==='cone'){
  const cut=u.cut.value,rad=abs(atan2(x,z))
  if(rad<=cut)return min(r-d,d*sin(cut-rad))
  const s=sin(cut),c=cos(cut),at=min(r,max(0,abs(x)*s+z*c))
  return -hypot(abs(x)-s*at,z-c*at)
 }
 return r-d
}
function location(q,x,z){
 return {x:q.x+x*cos(q.a)+z*sin(q.a),z:q.z-x*sin(q.a)+z*cos(q.a)}
}
function verifyMesh(s,m,o,c){
 const u=m.material.uniforms
 assert.equal(u.shape.value,Object.keys(fixtures).indexOf(o.kind))
 assert.ok(m.visible)
 close(u.cut.value,(o.arc||0)/2)
 close(u.radius.value,o.r)
 close(u.width.value,o.width||0)
 close(u.progress.value,0)
 const {position,uv,coverage}=m.geometry.attributes
 const {x:width,y:length}=u.size.value
 const line=o.kind==='line'
 close(width,line?o.width:2*o.r+(o.kind==='ring'?o.width:0))
 close(length,line?o.r:width)
 for(let i=0;i<position.count;i++){
  const p=location(o,(uv.getX(i)-.5)*width,(uv.getY(i)-(line?0:.5))*length)
  const tile=s.world.tileAt(p.x,p.z)
  const visible=!!tile&&s.lineOfSight(o,p,.01)
  close(position.getX(i),p.x)
  close(position.getZ(i),p.z)
  close(position.getY(i),s.world.floor(p.x,p.z)+.095)
  assert.ok(Number.isFinite(coverage.getX(i)))
  assert.equal(coverage.getX(i)>=.45,Boolean(visible))
  c.vertices++
  if(tile?.style==='ramp')c.ramps++
 }
}
// Linear interpolation within the exact triangle of a PlaneGeometry cell.
// This measures the geometry's coverage channel, not pixels or visual acuity.
function masked(m,u,v,binary=false){
 if(u<0||u>1||v<0||v>1)return true
 const {widthSegments:n,heightSegments:k}=m.geometry.parameters
 const x=u*n,y=(1-v)*k,i=min(n-1,floor(x)),j=min(k-1,floor(y)),dx=x-i,dy=y-j
 const a=i+(n+1)*j,b=a+n+1,c=b+1,d=a+1,attr=m.geometry.attributes.coverage
 // For the matched control, keep the same vertex classification and
 // sight tolerance. Only the interpolation of 0/1 vs continuous values differs.
 const mask=t=>binary?Number(attr.getX(t)>=.45):attr.getX(t)
 const value=dx+dy<=1?mask(a)*(1-dx-dy)+mask(d)*dx+mask(b)*dy:
  mask(c)*(dx+dy-1)+mask(b)*(1-dx)+mask(d)*(1-dy)
 return value<.45
}
// Check whether the player disc still overlaps a portion which both the
// warning mesh and the collision model include. This estimates local edge
// error without assuming the warning will be unoccluded on a real screen.
function nearby(s,o,m,u,x,z){
 const {x:w,y:h}=u.size.value,shift=o.kind==='line'?0:.5
 for(let cm=1;cm<=Math.round(s.p.r*100);cm++){
  for(let j=0;j<64;j++){
   const a=j*PI/32,xx=x+sin(a)*cm/100,zz=z+cos(a)*cm/100
   if(footprint(o.kind,u,xx,zz)<=0||masked(m,.5+xx/w,shift+zz/h))continue
   const q=location(o,xx,zz)
   if(s.world.tileAt(q.x,q.z)&&s.lineOfSight(o,q,.01))return cm
  }
 }
 return null
}
function checkTick(n,origin,a,kind,p,type,c){
 const s=encounter(plan(n))
 Object.assign(s.p,p)
 const o=emit(s,origin,a,kind)
 const expected=type==='centres'||type==='edge'
 assert.equal(inside(o,s.p)&&s.lineOfSight(o,s.p,.01),expected)
 tick(s,{})
 assert.equal(s.received,0)
 assert.equal(s.warns.length,1)
 tick(s,{})
 assert.equal(s.warns.length,0)
 assert.equal(s.received>0,expected)
 if(expected){
  c.hitTicks++
  if(type==='edge')c.edgeTicks++
  assert.ok(s.p.flash>0)
 }else {
  c.safeTicks++
  if(type==='screened')c.blockedTicks++
 }
}
function sample(n,origin,a,kind){
 const c=byKind[kind],s=encounter(plan(n))
 const o=emit(s,origin,a,kind)
 const stage={root:new Group()}
 warnings(stage,s)
 const m=stage.riskPool[0]
 verifyMesh(s,m,o,c);c.shapes++
 const u=m.material.uniforms,{x:width,y:length}=u.size.value,line=kind==='line'
 const candidates={}
 const radius=s.p.r
 const {steps,horizontal,vertical}=grid
 for(let i=0;i<steps;i++)for(let j=0;j<steps;j++){
  const x=((i+horizontal)/steps-.5)*(width+2),z=((j+vertical)/steps-.5)*(length+2)+(line?length/2:0)
  const p=location(o,x,z)
  const gap=footprint(kind,u,x,z)
  if(abs(gap)<1e-5||s.blocked(p,radius))continue
  assert.equal(inside(o,{...p,r:0}),gap>0)
  const contact=inside(o,{...p,r:radius})
  assert.ok(!contact||gap>=-radius-1e-6,'Contact outside player disc')
  assert.ok(contact||gap<=0,'Safe centre inside attack')
  const sight=s.lineOfSight(o,p,.01)
  if(gap>0){
   const U=.5+x/width,V=(line?0:.5)+z/length
   const hidden=masked(m,U,V),binaryHidden=masked(m,U,V,true)
   if(binaryHidden&&sight)c.binarySuppressedCentres++
   if(!binaryHidden&&!sight)c.binaryVisibleShadows++
   if(hidden&&sight)c.suppressedCentres++
   if(!hidden&&!sight)c.visibleShadows++
   if(hidden===sight){
    disputed.push({seed:'A'+n,layout:s.world.id,kind,origin,a:a||0,x:p.x,z:p.z,sight,contact,
      visibleContactCm:nearby(s,o,m,u,x,z)})
   }
  }
  const key=!contact?'clear':!sight?'screened':gap>0?'centres':'edge'
  c.points++;c[key]++
  candidates[key]??=p
 }
 for(const [type,p]of Object.entries(candidates))checkTick(n,origin,a,kind,p,type,c)
 m.geometry.dispose();m.material.dispose()
}

for(const n of layouts.values()){
 const s=room(plan(n))
 const ranges=s.world.tiles.filter(t=>!s.blocked(t,.65))
 const tile=ranges.find(t=>t.style==='ramp')||ranges[0]
 assert.ok(tile)
 const origin={x:tile.x,z:tile.z}
 const slope=atan2(tile.gx,tile.gz)
 const sites=extra?[origin,{x:origin.x+1.62,z:origin.z+.79},{x:-1.9,z:-.46},{x:1.26,z:3.88}]:wide?[origin,{x:origin.x+1.62,z:origin.z+.79},{x:1.75,z:2.22},{x:-2.61,z:1.39}]:[origin]
 const angles=extra?Array.from({length:6},(_,j)=>slope+1.092*j-.9182):wide?Array.from({length:7},(_,j)=>slope+.9811*j+.113):[slope,slope+PI,slope+.37]
 for(const site of sites){
  if(wide&&s.blocked(site,.42))continue
  placements.push({layout:s.world.id,site,angles})
  for(const a of angles)for(const kind of Object.keys(fixtures))sample(n,site,a,kind)
 }
}
const all=counts()
for(const totals of Object.values(byKind)){
 assert.ok(totals.centres&&totals.edge&&totals.clear&&totals.hitTicks&&totals.safeTicks&&totals.ramps)
 for(const key of Object.keys(all))all[key]+=totals[key]
}
assert.ok(all.blockedTicks&&all.edgeTicks)
assert.equal(disputed.length,all.suppressedCentres+all.visibleShadows)
assert.equal(all.shapes,placements.length*Object.keys(fixtures).length*(extra?6:wide?7:3))
const output={wide,grid,hashes,fixtures,layouts:Object.fromEntries(layouts),placements,byKind,all,disputed}
if(flags.has('--check')){
 const file=coil?'volumes-coil.json':large?'volumes-large.json':wide?'volumes-wide.json':'volumes.json'
 const saved=JSON.parse(readFileSync(new URL('../results/'+file,import.meta.url)))
 assert.ok(JSON.stringify(output)===JSON.stringify(saved),'Изменились входы или результаты измерения. Пересоберите volumes.json после сверки.')
 console.log('Геометрия предупреждений совпала',all.vertices,'вершин,',all.points,'точек.')
}else console.log(JSON.stringify(output))

