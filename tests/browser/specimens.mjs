// Render a 4 × 4 transparent sheet using the live articulated meshes.
// Its silhouettes help recognise each ordinary creature in the codex.
import {js,close} from './chrome.mjs'
import {writeFileSync} from 'node:fs'

async function paint(){
 const T=await import('./vendor/three.module.min.js')
 const {beasts}=await import('./data/beasts.js')
 const {makeMob,animateMob,previewMobState}=await import('./src/monsters.js')
 const {figureBounds,unmountFigure}=await import('./src/showcase.js')
 const gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 gl.toneMapping=T.NeutralToneMapping;gl.toneMappingExposure=1.18
 gl.setSize(256,256);gl.setClearColor(0,0)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,17)
 camera.position.set(0,0,6)
 const key=new T.DirectionalLight(0xffedcd,2.52),rim=new T.DirectionalLight(0x87f6ff,3.54)
 const fill=new T.DirectionalLight(0xc9dcff,.93)
 key.position.set(-2.2,3,2.6);rim.position.set(1.42,2.61,-2.62);fill.position.set(2,.1,3)
 scene.add(key,rim,fill,new T.HemisphereLight(0xedfeff,0x684433,1.49))
 const sheet=document.createElement('canvas'),pen=sheet.getContext('2d')
 sheet.width=sheet.height=1024
 for(const [i,b] of beasts.entries()){
  const m=makeMob(b.id)
  animateMob(m,previewMobState(b.id,'idle',.75),0,.75,false)
  m.rotation.set(.26,-.59,.015)
  const bounds=figureBounds(m),dim=bounds.getSize(new T.Vector3())
  const scale=1.9/Math.max(dim.x,dim.y)
  m.scale.setScalar(scale)
  bounds.getCenter(m.position).multiplyScalar(-scale)
  scene.add(m);gl.render(scene,camera)
  pen.drawImage(gl.domElement,256*(i%4),Math.floor(i/4)*256)
  unmountFigure(scene,m)
 }
 if(gl.getContext().getError())throw Error('WebGL при съёмке атласа')
 gl.dispose()
 return [sheet.toDataURL('image/webp',.94).split(',')[1],sheet.toDataURL('image/png').split(',')[1]]
}
try{
 const [web,png]=await js('('+paint.toString()+')()')
 writeFileSync('specimens.webp',Buffer.from(web,'base64'))
 writeFileSync('specimens.png',Buffer.from(png,'base64'))
 console.log('Готово 16 образцов')
}finally{await close()}
