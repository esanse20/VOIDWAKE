// Одна общая физическая поверхность на шарнир. Свойства разных тканей
// передаются атрибутом bio: свечение, шероховатость, металличность.
import * as T from '../vendor/three.module.min.js';
import {RoundedBoxGeometry} from '../vendor/RoundedBoxGeometry.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';

const skin=new T.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.4});
skin.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 bio; varying vec3 vBio;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBio = bio;');
  shader.fragmentShader='varying vec3 vBio;\n'+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor = vBio.y;')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor = vBio.z;')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vBio.x; float bioRim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); totalEmissiveRadiance+=vec3(.16,.035,.074)*bioRim*(1.-vBio.z*.4);');
};
skin.customProgramCacheKey=()=> 'voidwake.bio';
const glass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.48,depthWrite:false,roughness:.2,metalness:.18,side:T.DoubleSide});
glass.forceSinglePass=true;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const traits={stone:[0,.31,.14],metal:[0,.34,.65],flesh:[.06,.56,.05],soft:[.24,.35,.17],lit:[1.9,.26,.06],glass:[0,.24,.14]};
export const C={
  dark:0x1d152b,muscle:0x752143,vein:0xe8315b,steel:0x564f63,oil:0x2d233b,
  shell:0xb83954,bone:0xffe6c6,gold:0xdf9253,red:0xff3345,light:0xffb98d,
  eye:0xffe7a5,plum:0x5c265b,petal:0xeb5586,pink:0xff4791,lavender:0xc997ef,
  ink:0x100d22,pearl:0xf4c6cf,blue:0x7053ce
};
export const sides=[-1,1];
export const TAU=Math.PI*2;
export function joint(parent,name,x=0,y=0,z=0){
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent?.add(g);return g;
}
const batches=new WeakMap();
function part(g,mesh,color,kind='stone'){
  const geo=mesh.index?mesh.toNonIndexed():mesh;
  geo.deleteAttribute('uv');
  const count=geo.attributes.position.count;
  const col=new T.Color(color),colors=new Float32Array(count*3),bio=new Float32Array(count*3);
  const a=traits[kind];
  for(let i=0;i<count*3;i+=3){colors[i]=col.r;colors[i+1]=col.g;colors[i+2]=col.b;bio[i]=a[0];bio[i+1]=a[1];bio[i+2]=a[2]}
  geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.setAttribute('bio',new T.BufferAttribute(bio,3));
  if(!batches.has(g))batches.set(g,[[],[]]);
  batches.get(g)[kind==='glass'?1:0].push(geo);
}
export function batch(root){
  const nodes=[];
  root.traverse(g=>{if(batches.has(g))nodes.push(g)});
  for(const g of nodes){
    batches.get(g).forEach((list,k)=>{
      if(!list.length)return;
      const mesh=new T.Mesh(mergeGeometries(list,false),k?glass:skin);
      mesh.castShadow=!k;mesh.receiveShadow=false;mesh.matrixAutoUpdate=false;mesh.updateMatrix();
      g.add(mesh);
    });
    batches.delete(g);
  }
  return root;
}
function pose(mesh,p,rot){
  if(rot)mesh.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
  return mesh.translate(...p);
}
// Вытянутые суставы и купола. size — полуоси.
export function oval(g,p,size,color,kind,rot,n=10){
  part(g,pose(new T.SphereGeometry(1,n,Math.max(4,Math.floor(n*.64))).scale(...size),p,rot),color,kind);
}
export function panel(g,p,size,color,kind,rot,round=.05){
  part(g,pose(new RoundedBoxGeometry(...size,1,round),p,rot),color,kind);
}
export function hoop(g,p,r,w,color,kind,rot,n=24){
  part(g,pose(new T.TorusGeometry(r,w,5,n),p,rot),color,kind);
}
// Переменное сечение вдоль ломаной. Овальные срезы с параллельным переносом
// базиса дают изогнутые мышцы, шипы, пластины, когти и раскрывающиеся лепестки.
export function sweep(g,rows,color,kind,n=7){
  const pts=rows.map(r=>V(...r)),v=[],ix=[];
  let right;
  for(let i=0;i<rows.length;i++){
    const u=pts[i],d=pts[Math.min(i+1,rows.length-1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
    if(!right||Math.abs(d.dot(right))>.99)right=Math.abs(d.x)<.85?V(1,0,0):V(0,0,1);
    right.addScaledVector(d,-right.dot(d)).normalize();
    const up=V(0,0,0).crossVectors(d,right),w=rows[i][3],h=rows[i][4]??w;
    for(let j=0;j<n;j++){
      const a=j*TAU/n;
      const vert=u.clone().addScaledVector(right,Math.cos(a)*w).addScaledVector(up,Math.sin(a)*h);
      v.push(...vert.toArray());
      if(i){
        const k=(i-1)*n+j,l=(i-1)*n+(j+1)%n;
        ix.push(k,l,k+n,l,l+n,k+n);
      }
    }
  }
  const last=(rows.length-1)*n;
  for(let j=1;j<n-1;j++)ix.push(0,j+1,j,last,last+j,last+j+1);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();
  part(g,geo,color,kind);
}
