// Run twice on locally served 5.0 and 6.0 with the same read-only 5.0
// folder as second argument. Output stays in chrome.mjs's QA directory.
// e.g. VOIDWAKE3D_LOCAL_ONLY=1 node tests/browser/fauna6.mjs 6 /path/to/VOIDWAKE-3D-5.0
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {beasts,bosses} from '../../data/beasts.js'
import {figureBounds} from '../../src/showcase.js'
import * as T from '../../vendor/three.module.min.js'
import * as current from '../../src/monsters.js'
const version=process.argv[2]
if(!['5','6'].includes(version)||process.env.VOIDWAKE3D_LOCAL_ONLY!=='1'||!process.argv[3])throw Error('Expected local version and 5.0 source directory')
const previous=await import(pathToFileURL(resolve(process.argv[3],'src/monsters.js')))
const actions={sentinel:'presses',mother:'petals',remnant:'cleave',heart:'eruption',horizon:'rift'}
const list=[...beasts,...bosses]
const jobs=[]
for(const [i,d] of list.entries()){
 const {id,boss}=d
 for(const [pose,t,opts] of [
   ['idle',.85,{}],
   ['attack',d.delay*.93,{phase:boss?3:id==='morph'?2:1,action:actions[id]}],
   [boss?'weak':'move',1.31,boss?{phase:3}:{elite:true,variant:1+i%7}]
 ]){
  const tilt=pose==='idle'?.326:pose==='attack'?.438:.664
  const yaw=pose==='idle'?-.522:pose==='attack'?-.369:.596
  const box=new T.Box3()
  for(const api of [previous,current]){
   const m=api.makeMob(id)
   const state=api.previewMobState(id,pose,t,opts)
   api.animateMob(m,state,0,t,false)
   m.rotation.set(tilt,yaw,0)
   box.union(figureBounds(m))
  }
  const span=box.getSize(new T.Vector3())
  const scale=1.816/Math.max(span.x,span.y)
  const offset=box.getCenter(new T.Vector3()).multiplyScalar(-scale).toArray()
  jobs.push({index:i,id,pose,t,opts,tilt,yaw,scale,offset})
 }
}

async function setup(){
 const T=await import('./vendor/three.module.min.js')
 const api=await import('./src/monsters.js')
 const {unmountFigure}=await import('./src/showcase.js')
 const gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 gl.toneMapping=T.NeutralToneMapping
 gl.toneMappingExposure=1.17
 gl.setSize(640,640);gl.setClearColor(0,0)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,17)
 camera.position.set(0,0,6)
 const key=new T.DirectionalLight(0xffedcd,2.52),rim=new T.DirectionalLight(0x87f6ff,3.54)
 const fill=new T.DirectionalLight(0xc9dcff,.93)
 key.position.set(-2.2,3,2.6);rim.position.set(1.42,2.61,-2.62);fill.position.set(2,.1,3)
 scene.add(key,rim,fill,new T.HemisphereLight(0xedfeff,0x684433,1.49))
 const sheet=document.createElement('canvas'),pen=sheet.getContext('2d',{willReadFrequently:true})
 sheet.width=1449;sheet.height=952
 pen.fillStyle='#101e2c';pen.fillRect(0,0,sheet.width,sheet.height)
 window.drawPlate=({index,id,pose,t,opts,tilt,yaw,scale,offset})=>{
  const m=api.makeMob(id)
  api.animateMob(m,api.previewMobState(id,pose,t,opts),0,t,false)
  m.rotation.set(tilt,yaw,0)
  m.scale.setScalar(scale)
  m.position.fromArray(offset)
  scene.add(m);gl.render(scene,camera)
  const {calls,triangles}=gl.info.render
  if(calls!==(opts.elite?2:1)||gl.getContext().getError())throw Error('Render '+id+' / '+pose+' / '+calls)
  const x=index%7*207,y=Math.floor(index/7)*317+(pose==='attack'?0:205)
  const width=pose==='attack'?206:102
  pen.drawImage(gl.domElement,x+(pose==='move'||pose==='weak'?102:0),y,width,width)
  const image=gl.domElement.toDataURL('image/webp',.926).split(',')[1]
  unmountFigure(scene,m)
  return {image,triangles,calls}
 }
 window.sheet=()=>{
  gl.dispose()
  return sheet.toDataURL('image/png').split(',')[1]
 }
 return document.querySelector('meta[name=application-version]').content
}

const {js,close}=await import('./chrome.mjs')
try{
 const seen=await js('('+setup.toString()+')()')
 if(seen!==version+'.0')throw Error('Incorrect server version '+seen)
 for(const job of jobs){
  const {image,calls,triangles}=await js('drawPlate('+JSON.stringify(job)+')')
  const name=job.id+'-'+job.pose+'-'+version+'.webp'
  if(image.length<4800)throw Error('Blank '+name)
  writeFileSync(name,Buffer.from(image,'base64'))
  Object.assign(job,{name,calls,triangles})
 }
 writeFileSync('fauna-'+version+'.png',Buffer.from(await js('sheet()'),'base64'))
 writeFileSync('fauna-'+version+'.json',JSON.stringify(jobs,null,2))
 console.log('Version',seen,'frames',jobs.length,'draw calls',jobs.reduce((s,j)=>s+j.calls,0))
}finally{await close()}
