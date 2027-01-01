import * as T from '../vendor/three.module.min.js'

// Один индексированный буфер на жёсткую часть костюма. Швы на кромках
// разрывают нормали, а на обшивке и стекле нормали остаются непрерывными.
// Материал задаётся цветом, шероховатостью, металлом, свечением и зоной окраски.
export const
 cloth=[0x18202b,.94,.035], seal=[0x0d1520,.77,.1], carbon=[0x17232d,.52,.36],
 basalt=[0x2d3f4f,.42,.49], titanium=[0x516473,.36,.56], bright=[0xbac7c9,.28,.66],
 copper=[0xb66a3d,.35,.55], brass=[0xe6a765,.31,.53], bone=[0xd0d2bd,.38,.16],
 blackglass=[0x040a14,.16,.42,-1], lens=[0x07121b,.19,.36,-2],
 shell=[0,.36,.19,0,1], trim=[0,.44,.28,0,2], mark=[0,.42,.23,0,3],
 light=[0,.26,.12,.87,4], pilot=[0xe4fdff,.21,.08,1.24],
 amber=[0xff984d,.27,.12,.84], ivory=[0xf1eddd,.32,.19]

export const palettes={
 cryo:[0xd2f2ff,0x2362ab,0x4857ad,0x65efff],
 marrow:[0xac3738,0x532c45,0xf1cb92,0xc0fc78],
 diver:[0xd57937,0x226975,0xd1c19b,0xffdb64],
 beacon:[0xb694ce,0x4d386b,0xff6a69,0xffbdd3],
 vanguard:[0xe2dfcc,0x879a9e,0xc94b29,0x6cebe1],
 sniper:[0xd6e0d9,0x395672,0xf1784d,0x76cdff],
 titan:[0x73858b,0x2b414e,0xe26632,0xffac55],
 ghost:[0x736d91,0x343550,0xb391ca,0xd1a1ff],
 engineer:[0xe3a638,0x839295,0x395465,0x72eae6],
 conduit:[0xc4e4d7,0x237874,0xdd9552,0x6af4cd]
}

const PI=Math.PI,TAU=2*PI,{sin,cos,hypot,min,max,sign,abs}=Math
const stock=new Map()
const colorCache=new Map()
function linear(hex){
 if(!colorCache.has(hex)){
  const c=new T.Color(hex)
  colorCache.set(hex,c.toArray().map(v=>Math.round(v*65535)))
 }
 return colorCache.get(hex)
}
export function joint(parent,name,x=0,y=0,z=0){
 const obj=new T.Group()
 obj.name=name;obj.position.set(x,y,z);parent.add(obj)
 return obj
}
export function mount(parent,id,m,build,universal=false){
 const role=m.userData.suit,key=(universal?'*':role)+':'+id
 if(!stock.has(key))stock.set(key,forge(build,palettes[role]))
 const obj=new T.Mesh(stock.get(key),m)
 obj.name=role+':'+id
 obj.castShadow=true;obj.receiveShadow=true
 parent.add(obj)
 return obj
}
const basis={
 xy:(u,v,z)=>[u,v,z],    // наружу +Z
 zy:(u,v,x)=>[x,v,u],    // наружу +X
 xz:(u,v,y)=>[u,y,v]     // наружу +Y
}
const vec=()=>new T.Vector3()

// Параметрические сечения, обжатые торцы и накладки с плоской фаской.
// Координаты в метрах относительно текущего сустава, +Z вперёд.
function forge(build,palette){
 const position=[],color=[],surface=[],coating=[],index=[]
 const v=vec(),q=new T.Quaternion(),e=new T.Euler()
 let frame=null
 function local(xyz,angles,draw){
  const outer=frame
  frame=new T.Matrix4().makeRotationFromQuaternion(q.setFromEuler(e.set(...angles)))
  frame.setPosition(...xyz)
  if(outer)frame.premultiply(outer)
  draw()
  frame=outer
 }
 function vertex(mat,x,y,z,shade=1){
  const layer=mat[4]||0, rgb=linear(layer?palette[layer-1]:mat[0])
  if(frame){v.set(x,y,z).applyMatrix4(frame);position.push(v.x,v.y,v.z)}
  else position.push(x,y,z)
  color.push(rgb[0],rgb[1],rgb[2])
  surface.push(mat[1],mat[2],mat[3]||0,shade)
  coating.push(layer)
  return coating.length-1
 }
 function quad(mat,p0,p1,p2,p3,shade=1){
  const a=vertex(mat,...p0,shade)
  vertex(mat,...p1,shade);vertex(mat,...p2,shade);vertex(mat,...p3,shade)
  index.push(a,a+1,a+2,a,a+2,a+3)
 }
 // Вертикальная поверхность из колец одинакового размера. Шов последней
 // колонки замыкается через индекс без дублирования вершин.
 function grid(mat,n,h,point,closed=false,reverse=false){
  const first=coating.length,step=closed?n:n+1
  for(let j=0;j<=h;j++)for(let i=0;i<step;i++)vertex(mat,...point(i/n,j/h,i,j))
  for(let j=0;j<h;j++)for(let i=0;i<n;i++){
   const a=first+j*step+i,b=first+j*step+(i+1)%step
   if(reverse)index.push(a,a+step,b,b,a+step,b+step)
   else index.push(a,b,a+step,b,b+step,a+step)
  }
 }
 function close(mat,pts,invert=false,shade=.95){
  const s=coating.length
  for(const p of pts)vertex(mat,p[0],p[1],p[2],shade)
  for(let i=1;i<pts.length-1;i++){
   if(invert)index.push(s,s+i+1,s+i)
   else index.push(s,s+i,s+i+1)
  }
 }
 // Для Y запись [высота, радиус X, радиус Z, сдвиг Z, сдвиг X,
 // наклон передней кромки, наклон правой кромки, затенение].
 // Для Z и X две поперечные координаты меняются вместе с осью.
 function hull(mat,rows,power=.72,n=12,axis='y',caps=true){
  const ax=[],az=[]
  for(let i=0;i<n;i++){
   const u=sin(TAU*i/n),v=cos(TAU*i/n)
   ax.push(abs(u)<1e-8?0:sign(u)*abs(u)**power)
   az.push(abs(v)<1e-8?0:sign(v)*abs(v)**power)
  }
  function section(i,k){
   const [h,r,s=r,d=0,c=0,t=0,b=0,shade=1]=rows[k]
   const x=c+ax[i]*r,z=d+az[i]*s,y=h+t*az[i]+b*ax[i]
   if(axis==='z')return [x,z,y,shade]
   if(axis==='x')return [y,z,x,shade]
   return [x,y,z,shade]
  }
  const up=axis!=='z'
  grid(mat,n,rows.length-1,(_u,_v,i,j)=>section(i,j),true,!up)
  if(caps){
   close(mat,ax.map((_,i)=>section(i,0)),up,.83)
   close(mat,ax.map((_,i)=>section(i,rows.length-1)),!up,1.04)
  }
 }
 function boss(mat,x,y,z,r,depth,axis='z',n=12,edge=.14){
  const h=depth*.5,a=axis==='x'?x:axis==='y'?y:z
  const p=axis==='y'?z:y,c=axis==='x'?z:x,b=r<.021||depth<.011?0:min(r*edge,h*.52)
  const rows=b>0?[
   [a-h,r-b,r-b,p,c],[a-h+b,r,r,p,c],[a+h-b,r,r,p,c],[a+h,r-b,r-b,p,c]
  ]:[[a-h,r,r,p,c],[a+h,r,r,p,c]]
  hull(mat,rows,1,n,axis)
 }
 // Профиль в собственной плоскости. Сначала отступаем от среза по
 // биссектрисе и строим лицевую поверхность, затем узкую кромку и ребро.
 function plate(mat,polygon,mid,depth,bevel=.004,plane='xy'){
  const n=polygon.length,F=basis[plane]
  let area=0
  for(let i=0;i<n;i++){
   const p=polygon[i],t=polygon[(i+1)%n]
   area+=p[0]*t[1]-p[1]*t[0]
  }
  const dir=plane==='xy'?1:-1
  const outline=dir*area>0?polygon:polygon.slice().reverse()
  const t=depth*.5,b=min(t*.69,bevel)
  const face=!b?outline:outline.map(([x,y],i)=>{
    const a=outline[(i+n-1)%n],c=outline[(i+1)%n]
    const l=hypot(a[0]-x,a[1]-y),r=hypot(c[0]-x,c[1]-y)
    const ux=(x-a[0])/l,uy=(y-a[1])/l,vx=(c[0]-x)/r,vy=(c[1]-y)/r
    const f=dir*min(b,l*.23,r*.23)/max(.53,1+ux*vx+uy*vy)
    return [x-(uy+vy)*f,y+(ux+vx)*f]
  })
  const low=mid-t,high=mid+t
  const front=face.map(p=>F(p[0],p[1],high)),back=face.map(p=>F(p[0],p[1],low))
  const offset=coating.length
  for(const p of front)vertex(mat,...p)
  for(const p of back)vertex(mat,...p,.91)
  const triangles=T.ShapeUtils.triangulateShape(face.map(p=>new T.Vector2(p[0],p[1])),[])
  for(const [a,i,j] of triangles){
    const l=offset+a,r=offset+i,s=offset+j
    if(dir===1)index.push(l,r,s,l+n,s+n,r+n)
    else index.push(l,s,r,l+n,r+n,s+n)
  }
  const base=outline.map(p=>F(p[0],p[1],low+b)),lip=outline.map(p=>F(p[0],p[1],high-b))
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   quad(mat,base[i],base[j],lip[j],lip[i],.88)
   if(b){
    quad(mat,lip[i],lip[j],front[j],front[i],1.22)
    quad(mat,back[i],back[j],base[j],base[i],1.12)
   }
  }
 }
 function tag(mat,x,y,z,w,h,d,b=.003,rot){
  const a=w/2,l=h/2
  // Утонённые метки остаются объёмными, но их фаска уже не видна.
  if(min(w,h,d)<.011||max(w,h,d)<.042)b=0
  if(rot)local([x,y,z],rot,()=>plate(mat,[[-a,-l],[a,-l],[a,l],[-a,l]],0,d,b))
  else plate(mat,[[x-a,y-l],[x+a,y-l],[x+a,y+l],[x-a,y+l]],z,d,b)
 }
 // Кольцо с прямоугольным сечением, при неполном обороте видны торцы.
 function rim(mat,x,y,z,r,width,depth,axis='z',start=0,span=TAU,n=20){
  const closed=span>TAU-1e-4,t=depth*.5
  const sample=(a,b,h)=>{
   const u=cos(a)*b,v=sin(a)*b
   if(axis==='x')return [x+h,y+u,z+v]
   if(axis==='y')return [x+v,y+h,z+u]
   return [x+u,y+v,z+h]
  }
  const a=r+width*.5,b=r-width*.5
  const bands=[[a,-t,a,t,.86],[a,t,b,t,1.12],[b,t,b,-t,.71],[b,-t,a,-t,.9]]
  for(const [r0,h0,r1,h1,shade] of bands)
   grid(mat,n,1,(u,v)=>[...sample(start+span*u,v?r1:r0,v?h1:h0),shade],closed)
  if(!closed){
   const face=u=>bands.map(([r0,h0])=>sample(start+span*u,r0,h0))
   quad(mat,...face(0));quad(mat,...face(1).reverse())
  }
 }
 // Изогнутый жгут вдоль ломаной с переносом локальной нормали.
 function tube(mat,path,r=.013,n=7){
  const a=vec(),b=vec(),tangent=vec(),normal=vec(),side=vec()
  const rows=[]
  for(let j=0;j<path.length;j++){
    const p=path[j],radius=p[3]??r
    a.fromArray(path[max(0,j-1)]);b.fromArray(path[min(path.length-1,j+1)])
    tangent.subVectors(b,a).normalize()
    if(j===0)normal.set(abs(tangent.y)>.8?1:0,abs(tangent.y)>.8?0:1,0)
    side.crossVectors(tangent,normal).normalize()
    normal.crossVectors(side,tangent).normalize()
    const row=[]
    for(let i=0;i<n;i++){
     v.fromArray(p).addScaledVector(normal,radius*cos(TAU*i/n)).addScaledVector(side,radius*sin(TAU*i/n))
     row.push(v.toArray())
    }
    rows.push(row)
  }
  grid(mat,n,rows.length-1,(_u,_v,i,j)=>rows[j][i],true)
  close(mat,rows[0],true);close(mat,rows[rows.length-1])
 }
 build({local,grid,hull,boss,plate,quad,rim,tube,tag,cap:close})
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geo.setAttribute('color',new T.Uint16BufferAttribute(color,3,true))
 geo.setAttribute('coatingLayer',new T.Uint8BufferAttribute(coating,1))
 geo.setAttribute('surface',new T.Float32BufferAttribute(surface,4))
 geo.setIndex(index)
 geo.computeVertexNormals()
 const normals=geo.getAttribute('normal').array
 geo.setAttribute('normal',new T.Int16BufferAttribute(Int16Array.from(normals,v=>Math.round(v*32767)),3,true))
 geo.computeBoundingSphere()
 return geo
}
