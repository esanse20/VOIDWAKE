// Orthographic bake of the 40 new studio meshes. Node + Three, no WebGL.
// Per-pixel surface normals, depth occlusion and an oblique studio softbox.
import {writeFileSync} from 'node:fs'
import {deflateSync,crc32} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {Box3,Matrix4,Vector3} from '../vendor/three.module.min.js'
import {darkRelic} from '../src/matterForge9.js'
import {matter9} from '../data/matter9.js'
const {abs,min,max,sqrt,hypot,floor,ceil,round,exp}=Math
const n=192,N=n*2,w=n*8,h=n*5,out=Buffer.alloc((4*w+1)*h)
const clamp=x=>max(0,min(1,x))
const v8=q=>round(255*clamp(q<.00313?q*12.92:q**(1/2.4)*1.055-.055))
function render(m,j){
 const g=darkRelic(m)
 g.rotation.set(.30,-.34,-.07,'ZXY')
 g.updateMatrixWorld(true)
 const box=new Box3().setFromObject(g,true),mid=box.getCenter(new Vector3),span=box.getSize(new Vector3)
 const scale=N*.894/max(span.x,span.y)
 if(!Number.isFinite(scale)||span.z<3)throw Error(m.id)
 const z=new Float32Array(N*N).fill(-1e4),rgb=new Float32Array(N*N*3)
 const sides=[[0,-9],[-6,-4],[7,4],[-14,-9],[3,12],[13,-7],[-26,-26]]
 for(const mesh of g.children){
  const mat=mesh.material,{color:c,emissiveIntensity:glow,metalness:metal,roughness:rough}=mat
  const geometry=mesh.geometry.applyMatrix4(g.matrixWorld)
  const p=geometry.attributes.position.array,r=geometry.attributes.normal.array
  for(let i=0;i<p.length;i+=3){
   p[i]=(p[i]-mid.x)*scale+N/2;p[i+1]=N/2-(p[i+1]-mid.y)*scale;p[i+2]=(p[i+2]-mid.z)*scale
  }
  for(let i=0;i<p.length;i+=9){
   const ax=p[i],ay=p[i+1],bx=p[i+3],by=p[i+4],cx=p[i+6],cy=p[i+7]
   const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,det=ux*vy-uy*vx
   if(det>=-.00001)continue
   const x0=max(0,ceil(min(ax,bx,cx))),x1=min(N-1,floor(max(ax,bx,cx)))
   const y0=max(0,ceil(min(ay,by,cy))),y1=min(N-1,floor(max(ay,by,cy)))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const u=((x-ax)*vy-(y-ay)*vx)/det,v=(ux*(y-ay)-uy*(x-ax))/det,a=1-u-v
    if(min(u,v,a)<-.000001)continue
    const k=y*N+x,d=p[i+2]*a+p[i+5]*u+p[i+8]*v
    if(z[k]>=d)continue
    z[k]=d
    const X=r[i]*a+r[i+3]*u+r[i+6]*v,Y=r[i+1]*a+r[i+4]*u+r[i+7]*v,Z=r[i+2]*a+r[i+5]*u+r[i+8]*v
    const light=clamp(-X*.38+Y*.64+Z*.61),rim=clamp(X*.65-Y*.7-Z*.08),edge=(1-clamp(Z))**2.5
    const band=clamp(1-abs(x+y*.69-N*.67)/(N*.22))**2
    const strip=clamp(1-abs(2*Z*(Y+X*.3)-.61)*3.95)**2
    const shine=(.5+metal)*(1-rough)*(.22*band+.77*strip+.65*edge)
    const b=(.39+.65*light+.52*rim)*(.87+.22*(1-y/N)+.085*band)+glow*.76
    rgb[k*3]=c.r*b+shine*.62+rim*.075
    rgb[k*3+1]=c.g*b+shine*.88
    rgb[k*3+2]=c.b*b+shine+edge*.21
   }
  }
  geometry.dispose()
 }
 let pixels=0
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let a=0,red=0,green=0,blue=0
  for(const d of [0,N,1,N+1]){
   const k=y*2*N+x*2+d
   if(z[k]<-9000)continue
   a++
   let occ=0
   for(const [x0,y0] of sides)occ+=clamp((z[k+x0+y0*N]-z[k]-2)/19)
   const light=1-.079*occ
   red+=light*rgb[k*3];green+=light*rgb[k*3+1];blue+=light*rgb[k*3+2]
  }
  if(a){
   pixels++
   const q=(floor(j/8)*n+y)*(4*w+1)+(j%8*n+x)*4+1
   out[q]=v8(red/a);out[q+1]=v8(green/a);out[q+2]=v8(blue/a);out[q+3]=round(a*255/4)
  }
 }
 if(pixels<n*n*.12)throw Error('Insufficient coverage '+m.id)
}
matter9.forEach(render)
const int=k=>{const b=Buffer.alloc(4);b.writeUInt32BE(k);return b}
function chunk(type,payload){
 const data=Buffer.concat([Buffer.from(type),payload])
 return Buffer.concat([int(payload.length),data,int(crc32(data))])
}
const image=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([int(w),int(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',deflateSync(out)),chunk('IEND',Buffer.alloc(0))])
writeFileSync(fileURLToPath(new URL('../assets/matter9.png',import.meta.url)),image)
console.log(matter9.length,'casts',w,h,image.length)
