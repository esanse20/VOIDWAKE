// Run once against the read-only reference port and once against the
// release. Both use identical poses, camera and lighting. Output goes to
// this test's temporary folder for visual inspection before inclusion.
import {js,close} from './chrome.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
try{
 mkdirSync('plates')
 const roster=await js(`(async()=>{
  const T=await import('./vendor/three.module.min.js')
  const {makeHero,previewHero}=await import('./src/hero.js')
  const {roles}=await import('./data/gear.js')
  const gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(18,1,.1,18)
  gl.setSize(928,928)
  gl.setClearColor(0,0)
  gl.toneMapping=T.NeutralToneMapping;gl.toneMappingExposure=1.069
  const key=new T.DirectionalLight(0xffecd4,2.4),rim=new T.DirectionalLight(0x83deff,3.8)
  const fill=new T.DirectionalLight(0xcbe5ee,.8),lamp=new T.PointLight(0xff956b,6.7,5.6)
  const sky=new T.HemisphereLight(0xdeefff,0x6a5654,1.18)
  key.position.set(-2.2,4.7,2.4)
  rim.position.set(-1.35,3.1,-3.96)
  lamp.position.set(1.97,1.86,-.62)
  fill.position.set(1.72,.24,3.93)
  scene.add(key,rim,lamp,fill,sky)
  camera.position.set(0,1.84,8.28)
  camera.lookAt(0,1.092,0)
  window.suitPlate=(id,pose)=>{
    const hero=makeHero(id,roles.find(r=>r.id===id).weapon)
    const clip=pose==='rear'?'idle':pose
    const t=clip==='cast'?1.42:clip==='run'?.39:.77
    for(let i=0;i<24;i++)previewHero(hero,clip,1/60,t+i/60-23/60)
    hero.rotation.y=pose==='rear'?2.78:pose==='run'?-1.07:.47
    scene.add(hero)
    hero.updateMatrixWorld(true)
    const box=new T.Box3().setFromObject(hero,true)
    camera.position.x=(box.min.x+box.max.x)*.5
    camera.zoom=pose==='rear'||pose==='cast'?.862:1
    camera.updateProjectionMatrix()
    gl.render(scene,camera)
    scene.remove(hero)
    return gl.domElement.toDataURL('image/webp',.94).split(',')[1]
  }
  return roles.map(r=>r.id)
 })()`)
 if(roster.length!==10&&roster.length!==6)throw Error('unexpected roster '+roster.length)
 const prefix=roster.length===6?'5':'6'
 for(const role of roster)for(const pose of prefix==='5'?['idle','rear']:['idle','rear','run','cast']){
  const data=await js('suitPlate('+JSON.stringify(role)+','+JSON.stringify(pose)+')')
  writeFileSync('plates/'+[prefix,role,pose].join('-')+'.webp',Buffer.from(data,'base64'))
  console.log(prefix,role,pose,data.length)
 }
}finally{await close()}
