// Optional documentary mode for the "same camera" layer in the gallery.
// Only the isolated QA renderer is used. It never advances the simulation.
// VOIDWAKE3D_VIEWS=record saves the actual camera of the release.
// An absolute path to that JSON takes the reference shot at the same pose.
import {js} from './chrome.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {isAbsolute} from 'node:path'
import assert from 'node:assert/strict'
const input=process.env.VOIDWAKE3D_VIEWS
const reference=input&&input!=='record'?JSON.parse(readFileSync(input,'utf8')):null
const log={}
async function cameraFrame(preview,ref){
 const {g,stage}=qa
 const show=preview?stage.display:null
 const scene=show?.scene??stage.root,camera=show?.camera??stage.camera
 const version=document.querySelector('meta[name=application-version]').content
 const snapshot=()=>{
  camera.updateMatrixWorld(true)
  return {position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),
   projection:camera.projectionMatrix.toArray(),world:camera.matrixWorld.toArray(),yaw:show?.model.rotation.y??null}
 }
 const at=()=>preview?[g.page,show.id?.split('/')[0]]:
   [g.sim.t,g.sim.p.x,g.sim.p.z,g.sim.p.a,g.sim.p.hp,g.sim.warns.length,g.sim.kills]
 const before=snapshot()
 const game=at()
 if(!ref)return {version,before,game}
 camera.position.fromArray(ref.position)
 camera.quaternion.fromArray(ref.quaternion)
 camera.projectionMatrix.fromArray(ref.projection)
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 if(show)show.model.rotation.y=ref.yaw
 camera.updateMatrixWorld(true)
 stage.gl.render(scene,camera)
 if(!preview){
  const {refresh}=await import('./src/ui.js')
  refresh(g,stage)
 }
 if(JSON.stringify(game)!==JSON.stringify(at()))throw Error('Pose changed the sample')
 if(stage.gl.getContext().getError())throw Error('WebGL alignment error')
 return {version,before,after:snapshot(),game}
}
export async function register(name,preview=false){
 if(!input)return
 if(reference)assert.ok(isAbsolute(input)&&Object.hasOwn(reference,name),name)
 const item=reference?.[name]||null
 const result=await js('('+cameraFrame.toString()+')('+preview+','+JSON.stringify(item?.before??null)+')')
 assert.equal(result.version,item?'3.0':'4.0')
 assert.ok(result.before.world.every(Number.isFinite))
 if(item){
  if(preview)assert.equal(result.game[0],item.game[0])
  else assert.deepEqual(result.game,item.game)
  for(const key of ['projection','world'])assert.ok(result.after[key].every((v,k)=>Math.abs(v-item.before[key][k])<1e-8),key+' '+name)
  assert.equal(result.after.yaw,item.before.yaw)
 }
 log[name]=result
 writeFileSync('views.json',JSON.stringify(log,null,2))
}
