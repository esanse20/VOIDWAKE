// Small objects for the art inspector and the offline contact sheet.
// 100 units on the template. +Z points out of the embossed face.
// The production game uses the atlas and never imports this builder.
import * as T from '../vendor/three.module.min.js'
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js'

const {sin,cos,PI}=Math,turn=PI/180
const stocks={
 shell:[0xe6e1d1,.29,.26],white:[0xffefd7,.275,.36],blade:[0xedf6f7,.196,.53],
 graphite:[0x1b2532,.46,.34],core:[0x050e18,.235,.45],steel:[0x677988,.351,.61],
 metal:[0x334151,.31,.59],copper:[0xcb7037,.27,.54],gold:[0xffb662,.245,.47],
 black:[0x0d1523,.61,.09],lens:[0x08233a,.164,.54],green:[0x3eae92,.4,.19],
 red:[0xb5392d,.36,.25],pearl:[0xe2c1f3,.229,.34],amber:[0xff953a,.22,.11,.44],
 pilot:[0xfff8d8,.22,.18,1.51],mint:[0x52fce5,.19,.12,.89],pink:[0xf05286,.34,.23],
 frost:[0x76c7ff,.27,.34],violet:[0x8651c4,.28,.22]
}
const palettes={
 'Темп':[0x4055b2,0x729cff,0xe3f3ff],
 'Риск':[0xa13822,0xff6a44,0xffd393],
 'Контроль':[0x358479,0x94ffda,0xe1ffff],
 'Клинок':[0xdf4b32,0xff7546,0xffdf8d],
 'Защита':[0x266896,0x5cd2fa,0xb7fbff],
 'Рывок':[0x25736e,0x2defc8,0xbdffeb],
 'Импульс':[0xa9662e,0xffae33,0xffec94],
 'Удар':[0xcb552a,0xff8430,0xffe6a4],
 'Разряд':[0x406fc8,0x69acff,0xd3eeff],
 'Поле':[0x4b4daf,0x9790ff,0xc0e5ff],
 'Энергия':[0x96842a,0xf6d136,0xfff09d],
 'Споры':[0x4d8c33,0x9fe557,0xe8ff82],
 'Дрон':[0x216d82,0x3fe2ef,0xa9ffff],
 'Взрыв':[0xa42c24,0xff6247,0xffcf6e],
 'Резонанс':[0x8c4eb6,0xe381ff,0xffebb2]
}
const metal=new Map()
function ceramic(rgb,r,m,l=0){
 const key=rgb+'/'+r+'/'+m+'/'+l
 if(!metal.has(key)){
   const mat=new T.MeshStandardMaterial({color:rgb,roughness:r,metalness:m,emissive:rgb,emissiveIntensity:l})
   mat.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 registerPos;\n'+shader.vertexShader.replace(
       '#include <begin_vertex>','#include <begin_vertex>\nregisterPos=position;')
     shader.fragmentShader='varying vec3 registerPos;\n'+shader.fragmentShader
       .replace('#include <color_fragment>',`#include <color_fragment>
         vec3 mill=fract(floor(registerPos*vec3(3.1,7.3,1.83))*.1031);
         mill+=dot(mill,mill.yzx+33.33);
         float speck=fract((mill.x+mill.y)*mill.z);
         float worn=step(.992,speck)*(1.-roughness);
         float score=sin(registerPos.y*7.77+.8*sin(registerPos.x*.25));
         float t=registerPos.x-.74*registerPos.y;
         float edgeWear=1.-smoothstep(.0,.32,abs(vNormal.z));
         float castTone=clamp(.68+.0071*registerPos.y+.0056*registerPos.z,.33,1.04);
         float sheen=1.-smoothstep(0.,19.,abs(t+13.));
         diffuseColor.rgb*=castTone*(.89+.19*speck+.027*score);
         diffuseColor.rgb+=sheen*(.044+.175*metalness)*vec3(.73,.941,1.);
         diffuseColor.rgb+=vec3(.091,.139,.174)*edgeWear*step(.91,speck);
         diffuseColor.rgb+=worn*.156;
       `)
       .replace('#include <opaque_fragment>',`
        vec3 face=normalize(vViewPosition);
        vec3 strip=reflect(-face,normal);
        float edge=pow(1.-clamp(dot(face,normal),0.,1.),2.6);
        float k=abs(strip.y-.64+strip.x*.3);
        float polished=(1.-roughnessFactor)*metalnessFactor;
        vec3 sky=mix(vec3(.13,.058,.035),vec3(.39,.54,.67),strip.y*.5+.5);
        outgoingLight+=sky*(.17+.77*edge)*polished;
        outgoingLight+=vec3(.84,.923,1.)*polished*(.47+.61*edge)*(1.-smoothstep(.021,.164,k));
        outgoingLight+=vec3(.54,.86,.96)*edge*(.17+.31*polished);
        #include <opaque_fragment>`)
   }
   mat.customProgramCacheKey=()=> 'emboss.4'
   metal.set(key,mat)
 }
 return metal.get(key)
}

// Closed artwork profiles accept a first point followed by line endpoints,
// Q and C for quadratic and cubic segments. Patterns use a local 2D origin.
function profile(path){
 const s=new T.Shape()
 const d=path.replace(/[QC]/g,' $& ').trim().split(/[ ,]+/)
 let i=0
 const v=()=>{
   const p=Number(d[i++])
   if(!Number.isFinite(p))throw Error('Malformed profile '+path)
   return p
 }
 s.moveTo(v(),-v())
 while(i<d.length){
   if(d[i]==='Q'){i++;s.quadraticCurveTo(v(),-v(),v(),-v())}
   else if(d[i]==='C'){i++;s.bezierCurveTo(v(),-v(),v(),-v(),v(),-v())}
   else s.lineTo(v(),-v())
 }
 s.closePath()
 return s
}

export function forgeRelic(m){
 const [paint,vivid,plasma]=palettes[m.tags[0]]
 const finishes={...stocks,paint:[paint,.371,.36],vivid:[vivid,.263,.29,.125],lamp:[vivid,.186,.12,.72],hot:[plasma,.22,.08,1.14]}
 const batches=new Map()
 const matrix=new T.Matrix4(),stack=[]
 function local(x,y,a=0,s=1,fn){
   stack.push(matrix.clone())
   matrix.multiply(new T.Matrix4().makeTranslation(x,-y,0))
   matrix.multiply(new T.Matrix4().makeRotationZ(-a*turn))
   matrix.scale(new T.Vector3(s,s,1))
   fn()
   matrix.copy(stack.pop())
 }
 function repeat(n,a,fn,x=50,y=50){
   for(let j=0;j<n;j++)local(x,y,a+360*j/n,1,()=>fn(j))
 }
 function shape(color,geo,dx=0,dy=0,z=0,a=0){
   const f=finishes[color]
   if(!f)throw Error('Missing finish '+color)
   const mat=ceramic(...f)
   if(!batches.has(mat))batches.set(mat,[])
   if(geo.index){const p=geo;geo=p.toNonIndexed();p.dispose()}
   geo.deleteAttribute('uv')
   geo.rotateZ(-turn*a).translate(dx,-dy,z).applyMatrix4(matrix)
   batches.get(mat).push(geo)
 }
 function relief(c,p,z=3,d=4,e=1){
   const g=new T.ExtrudeGeometry(p,{depth:d,bevelEnabled:e>0,bevelSegments:2,steps:1,bevelSize:e,bevelThickness:e,curveSegments:10})
   shape(c,g,0,0,z-d)
 }
 function cast(c,path,z=3,d=4,e=1,voids=[]){
   const p=profile(path)
   for(const hole of voids)p.holes.push(profile(hole))
   relief(c,p,z,d,e)
 }
 function tile(c,x,y,w,h,z=3,d=4,b=2,a=0,e=.81){
   const X=w*.5,Y=h*.5
   b=Math.min(b,X*.9,Y*.9)
   const p=new T.Shape()
   p.moveTo(b-X,Y);p.lineTo(X-b,Y);p.lineTo(X,Y-b);p.lineTo(X,b-Y);p.lineTo(X-b,-Y)
   p.lineTo(b-X,-Y);p.lineTo(-X,b-Y);p.lineTo(-X,Y-b);p.closePath()
   local(x,y,a,1,()=>relief(c,p,z,d,e))
 }
 function band(c,x,y,X,Y,w,z=3,d=3,e=.43){
   const b=Math.atan2(Y-y,X-x)/turn
   tile(c,(x+X)/2,(y+Y)/2,Math.hypot(X-x,Y-y),w,z,d,w*.19,b,e)
 }
 function disk(c,x,y,r,z=3,d=4,N=26,e=.71){
   const p=new T.Shape()
   for(let i=0;i<N;i++){
     const a=turn*360*i/N,b=r*sin(a),h=r*cos(a)
     if(!i)p.moveTo(b,h)
     else p.lineTo(b,h)
   }
   p.closePath()
   local(x,y,0,1,()=>relief(c,p,z,d,e))
 }
 function arc(c,x,y,r,w,z=3,start=0,degrees=360,d=3,e=.54){
   const s=new T.Shape(),a=Math.PI/2-turn*start,b=a-turn*degrees
   const ri=r-w
   s.absarc(0,0,r,a,b,true)
   if(degrees>=359.999){
     const u=new T.Path()
     u.absarc(0,0,ri,b,a,false);s.holes.push(u)
   }else{s.lineTo(ri*cos(b),ri*sin(b));s.absarc(0,0,ri,b,a,false)}
   s.closePath()
   local(x,y,0,1,()=>relief(c,s,z,d,e))
 }
 function gem(c,x,y,r,z=3,h=r*.61,scale=1,a=0){
   shape(c,new T.SphereGeometry(r,20,12).scale(1,scale,h/r),x,y,z,a)
 }
 function tube(c,points,w){
   const line=new T.CatmullRomCurve3(points.map(([x,y,z=4])=>new T.Vector3(x,-y,z)))
   shape(c,new T.TubeGeometry(line,points.length*5,w,8,false))
 }
 function stud(x,y,r,z=6){
   disk('graphite',x,y,r,z,2,8,.35)
   disk('steel',x,y,r*.54,z+.42,1,6,.22)
   if(r>2.9)band('black',x-r*.36,y,x+r*.36,y,.63,z+1,.52,.11)
 }
 function eye(x=50,y=50,r=11,z=9){
   disk('black',x,y,r,z,5,20,.89)
   arc('gold',x,y,r*.92,r*.186,z+1,0,360,1.56,.51)
   gem('lens',x,y,r*.79,z+.88,r*.42)
   gem('lamp',x-r*.061,y-r*.072,r*.51,z+.93+r*.34,r*.221)
   gem('pilot',x-r*.14,y-r*.22,r*.21,z+1.1+r*.51,r*.132)
 }
 function finish(){
   const g=new T.Group()
   g.name=m.name
   for(const [mat,parts] of batches){
     const geo=mergeGeometries(parts,false)
     geo.translate(-50,50,0)
     for(const q of parts)q.dispose()
     const mesh=new T.Mesh(geo,mat)
     mesh.castShadow=true;mesh.receiveShadow=true
     g.add(mesh)
   }
   g.userData.tone=vivid
   return g
 }
 return {cast,tile,disk,arc,gem,tube,stud,eye,band,local,repeat,finish}
}
