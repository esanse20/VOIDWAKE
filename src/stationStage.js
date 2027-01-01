// A moving machine gets one local opaque batch. The fixed equipment shares
// another. Its decorative clock follows the simulated encounter and is held
// at a representative pose in reduced motion. No simulation timers are touched.
import * as T from '../vendor/three.module.min.js'
import {kit} from './deckKit.js'
import {frame} from './stationHull.js'

const {min,max,sin,PI}=Math
function ease(t){
 const u=min(1,max(0,t))
 return u*u*(3-2*u)
}
export function machinery(ctx,name){
 const {s,stat,animated}=ctx
 const group=new T.Group()
 group.name=name;stat.add(group)
 const B=kit(group),materials=[],moves=[],lights=[]
 const guardian=s.kind==='boss'
 function joint(label,x,y,z,draw,step){
  const g=new T.Group()
  g.name=label;group.add(g);g.position.set(x,y,z)
  const M=kit(g)
  draw(frame(M))
  const mat=M.finish()
  if(mat)materials.push(mat)
  moves.push(step.bind(null,g))
  return g
 }
 function glow(x,y,z,c,size){
  const sprite=ctx.glow(x,y,z,c,size)
  if(sprite)lights.push(sprite)
 }
 function finish(){
  const mat=B.finish()
  if(mat)materials.push(mat)
  animated.push((t,p,dt,reduced,quality,busy=0)=>{
   const at=reduced?1.286:t
   const boss=guardian&&s.enemies.find(v=>v.boss)
   const level=reduced?0:boss?max(0,(boss.phase||1)-1)*.5:0
   const release=guardian&&s.climax&&!reduced?ease((t-s.climax.at)/1.07):0
   const approach=guardian?ease(at/1.88):1
   const beat=reduced||!guardian?0:sin(PI*approach)
   const load=(.79+.29*beat+.074*level-.27*release)*(1-.44*busy)
   for(const m of materials)m.userData.stationPower.value=load
   for(const v of lights){
    v.visible=quality!==0&&busy<.82
    if(v.material)v.material.opacity=.436*load
   }
   for(const fn of moves)fn(at,approach,release,level,reduced,quality,busy,p)
  })
 }
 return {B,group,joint,glow,finish}
}

// One geometry per shape within this room. Keep every moving transform
// independent, including the retreat of a complete hub below a sightline.
// The camera sees only the copies whose current box intersects its frustum.
// Reusing a bounding sphere from the first frame would lose moving parts.
export function copies(stat,animated,pilot){
 const banks=new Map()
 function add(key,build,power,dim){
  let bank=banks.get(key)
  if(!bank){
   const source=new T.Group()
   const B=kit(source)
   build(B)
   const material=B.finish(pilot),mesh=source.children[0]
   mesh.geometry.computeBoundingBox()
   bank={mesh,poses:[],energy:material.userData.stationPower,power,dim}
   banks.set(key,bank)
  }
  const pose=new T.Object3D()
  bank.poses.push(pose)
  return pose
 }
 function finish(){
  for(const [key,bank] of banks){
   const {mesh,poses}=bank
   if(poses.length>1){
    const batch=new T.InstancedMesh(mesh.geometry,mesh.material,poses.length)
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    bank.mesh=batch
   }
   bank.mesh.name=key
   bank.mesh.frustumCulled=false
   bank.mesh.matrixAutoUpdate=false
   stat.add(bank.mesh)
  }
  const test=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Box3()
  animated.push((t,p,dt,reduced,quality,busy=0,cam)=>{
   if(cam)test.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   for(const {mesh,poses,energy,power,dim} of banks.values()){
    const instanced=mesh.isInstancedMesh
    energy.value=power-dim*busy
    let count=0
    for(const pose of poses){
     if(!pose.visible)continue
     pose.updateMatrix()
     if(cam&&!mesh.castShadow){
      bounds.copy(mesh.geometry.boundingBox).applyMatrix4(pose.matrix)
      if(!test.intersectsBox(bounds))continue
     }
     if(instanced)mesh.setMatrixAt(count,pose.matrix)
     else{
      mesh.matrix.copy(pose.matrix)
      mesh.matrixWorldNeedsUpdate=true
     }
     count++
    }
    mesh.visible=count>0
    if(instanced){
     mesh.count=count
     if(count)mesh.instanceMatrix.needsUpdate=true
    }
   }
  })
 }
 return {add,finish}
}
