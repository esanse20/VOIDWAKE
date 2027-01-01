// Packed, indexed, flat-normal construction. A room uses a small number of
// spatial batches, each holding every paint, alloy and indicator in that area.
import * as T from '../vendor/three.module.min.js'
import {stationMaterial,finishFor} from './stationFinish.js'
const {sin,cos,hypot,PI,abs,round}=Math
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const unit=([x,y,z])=>{const d=hypot(x,y,z)||1;return [x/d,y/d,z/d]}
export const light=hex=>hex+0x1000000

// Scratch is shared between builders, never between output meshes. Small
// fixtures do not inherit the peak capacity of a whole set of floor plates.
const free=new Map()
function take(n=512){
 const q=free.get(n)?.pop()
 if(q){q.size=q.used=0;return q}
 return {n,size:0,used:0,pos:new Float32Array(3*n),ink:new Uint8Array(3*n),
  norm:new Int8Array(3*n),coat:new Uint8Array(3*n),uv:new Int16Array(2*n),
  ix:n<=65536?new Uint16Array(2*n):new Uint32Array(2*n)}
}
function yieldBuffer(q){
 if(q.n>65536)return
 if(!free.has(q.n))free.set(q.n,[])
 const list=free.get(q.n)
 if(list.length<(q.n>16384?2:8))list.push(q)
}
function grow(q){
 const b=take(2*q.n)
 b.size=q.size;b.used=q.used
 b.pos.set(q.pos);b.ink.set(q.ink);b.norm.set(q.norm);b.coat.set(q.coat);b.uv.set(q.uv);b.ix.set(q.ix)
 yieldBuffer(q)
 return b
}
function vertex(q,a,c,rough,metal,glow,nx,ny,nz,u,v){
 const k=q.size++,i=k*3
 q.pos[i]=a[0];q.pos[i+1]=a[1];q.pos[i+2]=a[2]
 q.norm[i]=nx;q.norm[i+1]=ny;q.norm[i+2]=nz
 q.ink[i]=c>>16;q.ink[i+1]=c>>8;q.ink[i+2]=c
 q.coat[i]=rough;q.coat[i+1]=metal;q.coat[i+2]=glow
 // Face projection at 64 texels / metre. Int16 retains the full 6 m ramp
 // and all current decks, up to 64 m in either direction.
 q.uv[k*2]=round(a[u]*512);q.uv[k*2+1]=round(a[v]*512)
}
export function kit(stat,partition=false){
 let key=0,q
 const batches=new Map()
 function zone(x,z){
  if(!partition)return
  const next=round(x/12)+256*round(z/12)
  if(next!==key){key=next;q=batches.get(key)}
 }
 function face(c,a,b,d,e){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],X=d[0]-a[0],Y=d[1]-a[1],Z=d[2]-a[2]
  let nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X
  const den=nx*nx+ny*ny+nz*nz
  if(den<1e-19){
   if(e)face(c,a,d,e)
   return
  }
  const f=127/Math.sqrt(den),side=abs(nx)>abs(nz)
  const u=side?2:0,v=abs(ny)>(side?abs(nx):abs(nz))?2-u:1
  nx=round(nx*f);ny=round(ny*f);nz=round(nz*f)
  if(!q||q.size+4>q.n){q=q?grow(q):take();batches.set(key,q)}
  const m=finishFor(c),rough=m[0],metal=m[1],glow=m[2],base=q.size
  vertex(q,a,c,rough,metal,glow,nx,ny,nz,u,v)
  vertex(q,b,c,rough,metal,glow,nx,ny,nz,u,v)
  vertex(q,d,c,rough,metal,glow,nx,ny,nz,u,v)
  const k=q.used,A=q.ix
  A[k]=base;A[k+1]=base+1;A[k+2]=base+2
  if(e){
   vertex(q,e,c,rough,metal,glow,nx,ny,nz,u,v)
   A[k+3]=base;A[k+4]=base+2;A[k+5]=base+3
   q.used=k+6
  }else q.used=k+3
 }
 const tri=(c,a,b,d)=>face(c,a,b,d)
 const quad=face
 function box(c,x,y,z,w,h,d,angle=0,gx=0,gz=0){
  const u=cos(angle)*w/2,v=-sin(angle)*w/2,U=sin(angle)*d/2,V=cos(angle)*d/2
  function at(i,j,k){
   const X=i*u+j*U,Z=i*v+j*V
   return [x+X,y+X*gx+Z*gz+k*h/2,z+Z]
  }
  const a=at(-1,-1,1),b=at(-1,1,1),f=at(1,1,1),e=at(1,-1,1)
  quad(c,a,b,f,e)
  if(h<=0)return
  const l=at(-1,-1,-1),m=at(-1,1,-1),n=at(1,1,-1),p=at(1,-1,-1)
  quad(c,a,l,m,b);quad(c,b,m,n,f);quad(c,f,n,p,e);quad(c,e,p,l,a);quad(c,l,p,n,m)
 }
 // Tapered shaft / cable / shard with arbitrary axis.
 function rod(c,A,B,r,R=r,n=6,twist=0){
  const axis=unit(B.map((b,i)=>b-A[i])),u=unit(cross(axis,Math.abs(axis[1])<.94?[0,1,0]:[0,0,1])),v=cross(axis,u)
  function point(center,radius,a){
   const x=radius*cos(a),z=radius*sin(a)
   return center.map((y,i)=>y+u[i]*x+v[i]*z)
  }
  let p=point(A,r,twist),q=point(B,R,twist)
  for(let i=1;i<=n;i++){
   const a=twist+2*PI*i/n,P=point(A,r,a),Q=point(B,R,a)
   if(r>0&&R>0)quad(c,p,P,Q,q)
   else if(R>0)tri(c,p,Q,q)
   else tri(c,p,P,q)
   if(r>0)tri(c,A,P,p)
   if(R>0)tri(c,B,q,Q)
   p=P;q=Q
  }
 }
 function stem(c,x,z,b,t,r,R=r,n=8){rod(c,[x,b,z],[x,t,z],r,R,n,PI/n)}
 // Carry a cross-section along each bend. An insulated cable has two
 // endcaps in total, rather than a stack of visible joints inside the curve.
 function path(c,pts,r,n=5){
  let previous,u
  for(let j=0;j<pts.length;j++){
   const A=pts[j],a=pts[j?j-1:0],d=pts[j<pts.length-1?j+1:j]
   const axis=unit([d[0]-a[0],d[1]-a[1],d[2]-a[2]])
   const radius=r*(A[3]??1)
   if(u)u=unit(cross(axis,cross(u,axis)))
   if(!u||!(abs(u[0])+abs(u[1])+abs(u[2])))u=unit(cross(axis,abs(axis[1])<.94?[0,1,0]:[0,0,1]))
   const v=cross(axis,u),ring=[]
   for(let k=0;k<n;k++){
    const t=k*2*PI/n,U=radius*cos(t),V=radius*sin(t)
    ring.push([A[0]+U*u[0]+V*v[0],A[1]+U*u[1]+V*v[1],A[2]+U*u[2]+V*v[2]])
   }
   for(let k=0;k<n;k++){
    const h=(k+1)%n
    if(previous)quad(c,previous[k],previous[h],ring[h],ring[k])
    else tri(c,A,ring[h],ring[k])
    if(j===pts.length-1)tri(c,A,ring[k],ring[h])
   }
   previous=ring
  }
 }
 function loop(c,x,y,z,outer,w,a=0,len=2*PI,pitch=0,spin=0,n=Math.ceil(len*8)){
  const co=cos(pitch),si=sin(pitch),X=cos(spin),Z=sin(spin)
  const p=(u,r)=>{
   const h=r*sin(u)*si,d=r*sin(u)*co,l=r*cos(u)
   return [x+l*X+d*Z,y+h,z+d*X-l*Z]
  }
  for(let j=0;j<n;j++){
   const t=a+len*j/n,u=t+len/n
   quad(c,p(t,outer-w),p(u,outer-w),p(u,outer),p(t,outer))
  }
 }
 function finish(fixturePilot,animated){
  let mat
  const cells=[]
  for(const [cell,q] of batches){
   const g=new T.BufferGeometry(),n=q.size
   g.setAttribute('position',new T.BufferAttribute(q.pos.slice(0,n*3),3))
   g.setAttribute('normal',new T.BufferAttribute(q.norm.slice(0,n*3),3,true))
   g.setAttribute('color',new T.BufferAttribute(q.ink.slice(0,n*3),3,true))
   g.setAttribute('coat',new T.BufferAttribute(q.coat.slice(0,n*3),3,true))
   g.setAttribute('uv',new T.BufferAttribute(q.uv.slice(0,n*2),2,true))
   g.setIndex(new T.BufferAttribute(q.ix.slice(0,q.used),1))
   yieldBuffer(q)
   if(!mat){
    mat=stationMaterial()
    if(fixturePilot)cutaway(mat,fixturePilot,true)
   }
   const mesh=new T.Mesh(g,mat)
   if(partition){
    mesh.name='Станционные конструкции '+cell
    if(animated){
     g.computeBoundingBox()
     cells.push(mesh)
    }
   }
   stat.add(mesh)
  }
  q=null;batches.clear()
  if(cells.length){
   // Static world geometry is submitted in world space. AABB tests avoid
   // near-empty draws for a tall 12 m shaft at the far side of the deck.
   // Animated props and every shadow caster keep Three's normal culling.
   const frustum=new T.Frustum(),matrix=new T.Matrix4()
   animated.push((t,p,dt,reduced,quality,busy,cam)=>{
    if(!cam)return
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    for(const mesh of cells){
     mesh.frustumCulled=mesh.castShadow
     mesh.visible=mesh.castShadow||frustum.intersectsBox(mesh.geometry.boundingBox)
    }
   })
  }
  return mat
 }
 function cancel(){
  for(const temp of batches.values())yieldBuffer(temp)
  batches.clear();q=null
 }
 return {box,rod,quad,tri,path,loop,stem,finish,zone,cancel}
}

// Clip only the portion of a higher deck that lies between the camera and
// the pilot. An interpolated view-space measurement works on 6 m ramp faces.
export function cutaway(mat,target,fixture=false){
 if(mat.userData.stationCut)return
 mat.userData.stationCut=true
 const setup=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+(fixture?'/instrument-04':'/undercroft-04')
 mat.onBeforeCompile=(shader,renderer)=>{
  setup.call(mat,shader,renderer)
  shader.uniforms.deckPilot={value:target}
  shader.vertexShader='uniform vec3 deckPilot; varying vec4 cover;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',`#include <project_vertex>
    vec3 pilotView = (viewMatrix * vec4(deckPilot, 1.)).xyz;
    vec4 stationPosition=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     stationPosition=instanceMatrix*stationPosition;
    #endif
    cover = vec4(mvPosition.xy - pilotView.xy * mvPosition.z / pilotView.z,
      mvPosition.z - pilotView.z,
      (modelMatrix * stationPosition).y - deckPilot.y);`)
  shader.fragmentShader='varying vec4 cover;\n'+shader.fragmentShader.replace(
   '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     ${fixture?`
     // A small dithered opening keeps the instrument legible when the pilot
     // walks behind it. The pedestal and interact prompt remain in place.
     if(cover.z > .15 && cover.w > -.63){
      vec2 span = cover.xy * vec2(1.47,.90);
      float r2 = dot(span,span);
      float grid = fract(dot(floor(gl_FragCoord.xy),vec2(.5,.375)));
      if(r2 < 1. && grid >= .1 + .82*smoothstep(.35,1.,r2)) discard;
     }`:`
     if(cover.z > .38 && cover.w > -.47){
      vec2 span = cover.xy * vec2(.66,.62);
      float r2 = dot(span,span);
      if(r2 < 1. && r2 < .57 + .43 * fract(dot(floor(gl_FragCoord.xy),vec2(.5,.75)))) discard;
     }`}`)
 }
}
