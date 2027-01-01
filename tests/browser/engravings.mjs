// Render the transparent inventory atlas and inspection proofs locally.
// Run the command with module IDs to see a subset, without creating an atlas.
import {js,close} from './chrome.mjs'
import {writeFileSync} from 'node:fs'
async function mount(five){
 const T=await import('./vendor/three.module.min.js')
 const {relic}=await import('./src/relics.js'),{modules:raw}=await import('./data/gear.js')
 const modules=raw.filter(x=>Boolean(x.five)===five),cols=five?4:5,rows=five?4:10
 const n=288
 const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a}
 const target=canvas(n*cols,n*rows),out=target.getContext('2d')
 const board=canvas(1240,2160),ctx=board.getContext('2d')
 ctx.fillStyle='#061017';ctx.fillRect(0,0,1240,2160)
 const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 r.setSize(n*2,n*2)
 r.setClearColor(0,0)
 r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1.07
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
 const camera=new T.OrthographicCamera(-50,50,50,-50,.2,650)
 camera.position.set(0,0,255)
 const scene=new T.Scene()
 const light=(c,p,x,y,z)=>{const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l);return l}
 const sky=new T.HemisphereLight(0xd5e9ff,0xd39869,1.31)
 const key=light(0xffefd6,2.77,-99,125,109)
 key.castShadow=true;key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{left:-81,right:81,bottom:-78,top:78,near:1,far:333})
 key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.27;key.shadow.bias=-.0002
 light(0xb9edff,3.8,73,54,-38);light(0xffaf7b,1.84,-57,-115,15)
 light(0xafcfff,1.16,51,13,99);scene.add(sky)
 const V=T.Vector3
 function centre(g){
   g.rotation.set(.275,-.316,-.07,'ZXY')
   const box=new T.Box3().setFromObject(g,true)
   const dim=box.getSize(new V()),p=box.getCenter(new V())
   if(!Number.isFinite(dim.x*dim.y*dim.z)||dim.z<3)throw Error('geometry '+g.name)
   const scale=91/Math.max(dim.x,dim.y)
   g.scale.setScalar(scale);g.position.copy(p.multiplyScalar(-scale))
 }
 const temp=canvas(n,n),t=temp.getContext('2d');t.imageSmoothingQuality='high'
 window.makeEngraving=(id,j)=>{
   const m=modules.find(q=>q.id===id),i=modules.indexOf(m)
   if(!m)throw Error('Unknown '+id)
   const g=relic(m)
   centre(g);scene.add(g)
   r.render(scene,camera)
   t.clearRect(0,0,n,n);t.drawImage(r.domElement,0,0,n,n)
   const data=t.getImageData(0,0,n,n).data
   let cover=0
   for(let p=3;p<data.length;p+=4)cover+=data[p]/255
   if(cover<3600)throw Error('Thin '+id+' '+cover)
   out.drawImage(temp,i%cols*n,Math.floor(i/cols)*n)
   const x=j%5*248,y=Math.floor(j/5)*216
   ctx.fillStyle='#12202b';ctx.fillRect(x+3,y+3,242,210)
   ctx.drawImage(temp,x+29,y+2,180,180)
   ctx.drawImage(temp,x+199,y+154,39,39)
   ctx.fillStyle='#e7e6df';ctx.font='16px system-ui';ctx.fillText(m.name,x+13,y+199)
   scene.remove(g)
   g.traverse(o=>o.geometry?.dispose())
   return {id,index:i,coverage:+(cover/(n*n)).toFixed(3),faces:r.info.render.triangles,error:r.getContext().getError()}
 }
 window.takeEngravings=(total)=>{
   const clip=canvas(1240,Math.ceil(total/5)*216)
   clip.getContext('2d').drawImage(board,0,0)
   return clip.toDataURL('image/png').split(',')[1]
 }
 window.takeAtlas=()=>target.toDataURL('image/webp',.963).split(',')[1]
 return modules.map(q=>q.id)
}
try{
 const five=process.argv.includes('--five')
 const all=await js('('+mount.toString()+')('+five+')')
 const ids=process.argv.length>(five?3:2)?process.argv.slice(five?3:2):all
 for(const [j,id] of ids.entries()){
   const info=await js('makeEngraving('+JSON.stringify(id)+','+j+')')
   console.log(JSON.stringify(info))
   if(info.error)throw Error('WebGL '+id)
 }
 writeFileSync('objects.png',Buffer.from(await js('takeEngravings('+ids.length+')'),'base64'))
 if(ids===all)writeFileSync(five?'modules5.webp':'modules.webp',Buffer.from(await js('takeAtlas()'),'base64'))
}finally{await close()}
