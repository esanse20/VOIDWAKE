// Ask the graphics driver to link the most expensive programs during map
// idle time. These probes are never drawn. Each has the exact material flags,
// light counts and fog of a deck. No room is generated and no seed is read.
import * as T from '../vendor/three.module.min.js'
import {cutaway} from './deckKit.js'
import {stationMaterial} from './stationFinish.js'
import {suitMaterial} from './hero.js'
import {flowMaterial} from './atmosphere.js'
import {skin} from './faunaSurface.js'
import {warningMaterial} from './telegraph.js'
import {decking} from './plating.js'

export function preflight(gl,sector,map,radiance){
 const shadows=gl.shadowMap.enabled
 const lamp=new T.DirectionalLight()
 lamp.castShadow=shadows
 const scene=new T.Scene(),eye=new T.Vector3(),geo=new T.BufferGeometry()
 scene.fog=new T.FogExp2(0,0)
 scene.add(lamp,new T.DirectionalLight(),new T.HemisphereLight(),
     new T.PointLight(),new T.PointLight(),new T.PointLight())
 // On the first shadow update the deck light list is not populated
 // yet. Only the shadow pass flag is set. This compile-only scene
 // represents zero direct lights, before the next, fully lit frame.
 const firstPass=new T.Scene(),sky=new T.AmbientLight(0)
 sky.castShadow=shadows
 firstPass.add(sky)
 const refs=new Set()
 const mesh=(material,mask=0)=>{
   refs.add(material)
   if(mask)cutaway(material,eye,mask===2)
   return new T.Mesh(geo,material)
 }
 function* samples(){
   yield mesh(decking(sector),1)
   yield mesh(stationMaterial(),1)
   if(shadows){
     // The first moving opponent uses a skinned depth pass. A rigid
     // suit, a skinned body and a double-sided panel need distinct keys.
     const depth=new T.MeshDepthMaterial({side:T.BackSide,depthPacking:T.RGBADepthPacking})
     const first=mesh(depth)
     first.userData.initial=true
     yield first
     yield mesh(depth)
     const hide=new T.MeshDepthMaterial({side:T.BackSide,depthPacking:T.RGBADepthPacking,map})
     refs.add(hide)
     yield new T.SkinnedMesh(geo,hide)
     yield mesh(new T.MeshDepthMaterial({side:T.DoubleSide,depthPacking:T.RGBADepthPacking}))
   }
   yield mesh(stationMaterial(),2)
   const instanced=mesh(stationMaterial(),1)
   yield new T.InstancedMesh(geo,instanced.material,1)
   yield mesh(stationMaterial())
   // The following two materials belong to the figure caches.
   yield new T.Mesh(geo,suitMaterial('vanguard'))
   yield new T.SkinnedMesh(geo,skin())
   // Identify the exact vertex-colour layout of floor shadows. The
   // inspection geometry is used only to choose a shader variant.
   const pixel=new T.BufferGeometry()
   pixel.setAttribute('color',new T.Uint8BufferAttribute([255,255,255,255],4,true))
   const ao=mesh(new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,vertexColors:true,forceSinglePass:true}),1)
   ao.geometry=pixel
   yield ao
   // Opaque hatch labels, service screens and translucent floor marks
   // use different programs. The station cutout is a separate variant.
   yield mesh(new T.MeshBasicMaterial({map}),1)
   yield mesh(new T.MeshBasicMaterial({map}))
   yield mesh(new T.MeshBasicMaterial({map,transparent:true}),1)
   yield mesh(new T.MeshBasicMaterial({map,transparent:true}))
   for(const shadow of [map,null])yield mesh(new T.MeshBasicMaterial({
     map:shadow,side:T.DoubleSide,toneMapped:false,transparent:true,forceSinglePass:true
   }))
   for(const fog of [true,false]){
     const glow=new T.SpriteMaterial({map,transparent:true,fog})
     refs.add(glow)
     yield new T.Sprite(glow)
   }
   yield mesh(flowMaterial())
   yield new T.Mesh(geo,radiance)
   yield mesh(warningMaterial())
   yield mesh(warningMaterial(true))
   yield mesh(decking(sector))
   yield mesh(new T.MeshStandardMaterial({vertexColors:true}))
   yield mesh(new T.MeshStandardMaterial())
 }
 // Three sends the shadow pass to a linear offscreen target without fog.
 // A compile against the main sRGB scene misses that key. No pixels are
 // drawn, and the previous target is restored inside the same idle slice.
 let offscreen=null
 const compileDepth=(object,camera)=>{
   const target=gl.getRenderTarget(),face=gl.getActiveCubeFace(),mip=gl.getActiveMipmapLevel()
   const fog=scene.fog
   try{
    scene.fog=null
    offscreen??=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
    gl.setRenderTarget(offscreen)
    gl.compile(object,camera,object.userData.initial?firstPass:scene)
   }finally{
    gl.setRenderTarget(target,face,mip)
    scene.fog=fog
   }
 }
 const steps=samples()
 let done=false
 return {shadows,step(camera){
   if(done)return false
   const entry=steps.next()
   done=entry.done
   if(done){offscreen?.dispose();offscreen=null}
   else if(entry.value.material.isMeshDepthMaterial)compileDepth(entry.value,camera)
   else gl.compile(entry.value,camera,scene)
   return !done
 },dispose(){
   offscreen?.dispose();offscreen=null
   for(const mat of refs)mat.dispose()
   refs.clear()
   steps.return()
 }}
}
