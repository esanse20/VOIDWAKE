// Transparent inventory illustrations from the production weapon and helmet meshes.
// Inspect the captures in the temporary QA folder before installing the sprites.
import {js,close} from './chrome.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
try{
 mkdirSync('catalog')
 const jobs=await js(`(async()=>{
  const T=await import('./vendor/three.module.min.js')
  const {makeHero}=await import('./src/hero.js')
  const {roles,weapons}=await import('./data/gear.js')
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,12)
  renderer.setClearColor(0,0)
  renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.145
  const key=new T.DirectionalLight(0xffebce,2.1),rim=new T.DirectionalLight(0x74edff,3.8)
  const point=new T.PointLight(0xff8564,1.32,3),hemi=new T.HemisphereLight(0xeaffff,0x35384a,1.35)
  key.position.set(-2,3,2)
  rim.position.set(1,1.4,-3)
  point.position.set(1,-.28,.6)
  scene.add(key,rim,point,hemi)
  camera.position.set(0,0,4)
  const sample=document.createElement('canvas'),paper=sample.getContext('2d')
  sample.width=1440;sample.height=Math.ceil((roles.length+weapons.length)/3)*205;paper.fillStyle='#13202a';paper.fillRect(0,0,1440,sample.height)
  window.collect=()=>sample.toDataURL('image/png').split(',')[1]
  window.drawItem=(kind,id,n)=>{
    const gun=kind==='w',role=gun?'vanguard':id,w=gun?id:'blade'
    const ratio=gun?704/396:1
    renderer.setSize(gun?704:448,gun?396:448)
    const suit=makeHero(role,w,[])
    const part=suit.getObjectByName(role+':'+(gun?'armament'+w:'helmet')).clone()
    const root=new T.Group()
    root.add(part)
    if(id==='twins'){
      const second=part.clone()
      second.position.set(0,-.262,.074)
      root.add(second)
    }
    const group=new T.Group()
    group.add(root)
    if(gun){
      const flat=id==='blade'||id==='twins'||id==='disc'
      root.rotation.set(flat?.65:.43,flat?1.157:1.064,flat?.538:.522,'ZXY')
    }
    else root.rotation.set(.196,.59,-.094,'ZXY')
    scene.add(group)
    const box=new T.Box3().setFromObject(root,true)
    const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
    const scale=1.84/Math.max(size.x/ratio,size.y)
    group.scale.setScalar(scale)
    group.position.copy(center).multiplyScalar(-scale)
    camera.left=-ratio;camera.right=ratio;camera.top=1;camera.bottom=-1;camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    scene.remove(group)
    const col=n%3,row=Math.floor(n/3),x=col*480,y=row*205
    paper.fillStyle='rgba(0,0,0,.26)';paper.fillRect(x+5,y+5,470,198)
    paper.drawImage(renderer.domElement,x+240-88*ratio,y+6,176*ratio,176)
    paper.fillStyle='#e7e2d3';paper.font='16px system-ui';paper.fillText(id,x+15,y+190)
    return renderer.domElement.toDataURL('image/png').split(',')[1]
  }
  return [...weapons.map(w=>['w',w.id]),...roles.map(r=>['h',r.id])]
 })()`)
 for(const [i,[kind,id]] of jobs.entries()){
   const data=await js(`drawItem('${kind}','${id}',${i})`)
   writeFileSync('catalog/'+kind+'-'+id+'.png',Buffer.from(data,'base64'))
   console.log(kind,id,data.length)
 }
 writeFileSync('catalog.png',Buffer.from(await js('collect()'),'base64'))
}finally{await close()}
