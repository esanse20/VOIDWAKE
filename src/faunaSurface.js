// Покровы тварей. Сечения замыкаются в объём, фаски сохраняют излом
// нормали. Подвижные узлы сшиваются в одну индексную сетку со скелетом.
import * as T from '../vendor/three.module.min.js';
import {joint,sides,TAU} from './bioMesh.js';
export {joint,sides,TAU};
const {sin,cos,min,max,abs,PI}=Math;
export const P={
  void:0x0c101b,tar:0x171c26,rubber:0x2a2634,iron:0x344354,steel:0x5d7180,
  silver:0xa8bbc0,copper:0xc17443,brass:0xe6a45e,rust:0x93492e,glass:0x101523,
  ivory:0xe0dcc7,bone:0xcdbb97,chalk:0xffecc8,cinder:0x7d3228,oxide:0xce5025,
  blood:0x50112c,organ:0x751a38,tendon:0xaa2943,ruby:0xb4243d,scarlet:0xef3748,
  coal:0x37263c,pulp:0x812040,wine:0x631c45,rose:0xc03960,nerve:0xff3d6c,
  lilac:0xc4a8f4,slate:0x554978,indigo:0x33244f,orchid:0x9951aa,
  night:0x20273e,ice:0xa7cfe9,frost:0xe0ebff,aqua:0x78dedc,
  moss:0x355457,sage:0x7eaa92,acid:0xeec873,amber:0xff862a,hot:0xffcb71
};
const tissue={
  enamel:[0,.44,.17],bone:[.01,.57,.055],metal:[0,.39,.61],alloy:[0,.29,.47],
  rubber:[0,.75,.03],glass:[-.14,.18,.38],basalt:[-.28,.85,.047],void:[-.56,.21,.062],muscle:[.047,.54,.08],
  resin:[.12,.32,.14],vein:[.43,.34,.17],lamp:[1.07,.27,.12],ice:[.087,.26,.33],
  beacon:[1.61,.20,.16],prism:[.182,.215,.454],amber:[.145,.27,.29]
};

// Одна компактная карта на всех животных. R — выработка, G — борозды
// материала вдоль UV, B — сколы. Мипы убирают шум с дистанции боя.
function grain(){
  const n=128,mask=n-1,pixels=new Uint8Array(n*n*4);
  const wave=Float64Array.from({length:n},(_,i)=>sin(i*TAU/n));
  let seed=3739;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const q=4*(i+j*n);
    const streak=sin(i*TAU/n*19+wave[(3*j)&mask]+wave[(2*i-j+n/4)&mask]*1.5);
    pixels[q]=128+wave[(2*i-3*j)&mask]*20+wave[(11*j+5*i)&mask]*22+43*(rand()-.5)+streak*14;
    pixels[q+1]=119+streak*57+33*wave[(41*i+2*j)&mask]+rand()*17;
    // Широкие кремниевые пластины. Заполняем свободный канал без
    // дополнительной выборки. Оба края совпадают на каждом периоде.
    pixels[q+2]=0;
    const strand=wave[(i*4+Math.round(5*wave[(j*2)&mask]))&mask];
    pixels[q+3]=Math.round(255*min(1,max(0,.52+.29*strand+.17*streak+.17*wave[(j*9+i)&mask])));
  }
  // Overlapping scales and capillary folds. The atlas wraps at both seams.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(y*n+x),u=((x+16*((y>>4)%2))%32)/16-1;
    const v=((y+Math.floor(6*u*u))%16)/16;
    pixels[i+3]=min(255,pixels[i+3]*.49+143*v);
    if(v<.13)pixels[i+1]*=.52;
    if(v>.89)pixels[i+1]=min(255,pixels[i+1]+55);
  }
  for(let i=0;i<78;i++){
    const x=rand()*n,y=rand()*n,a=rand()<.48?1.13+rand()*.45:rand()*PI;
    const r=1+rand()*rand()*24;
    for(let k=0;k<r;k++){
      const q=4*(((x+k*cos(a))&mask)+n*((y+k*sin(a))&mask));
      pixels[q+2]=67+rand()*168;
    }
  }
  const texture=new T.DataTexture(pixels,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  return texture;
}
let wear;
// Соперник может закрыть героя во время рывка. Строим короткую ось от
// пояса до шлема в плоскости камеры. Защищаем середину костюма,
// оставляя края силуэта противника читаемыми. В просмотрщике луча нет.
const focusBase=new T.Vector4(0,0,-1,0),focusHead=new T.Vector4();
const noFocus=new T.Vector4(0,0,-1,0),sight={value:noFocus};
const helmets=new WeakMap();
let activeCamera;
export function focusMobHero(hero,camera){
  activeCamera=null;
  if(!hero||!camera)return;
  let anchors=helmets.get(hero);
  if(!anchors){
    anchors={head:hero.getObjectByName('helmet'),belt:hero.getObjectByName('pelvis')};
    helmets.set(hero,anchors);
  }
  const {head,belt}=anchors;
  if(!head||!belt)return;
  head.updateWorldMatrix(true,false);belt.updateWorldMatrix(true,false);
  focusBase.set(0,-.153,0,1).applyMatrix4(belt.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  focusHead.set(0,.15,.014,1).applyMatrix4(head.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  focusBase.z*=-1;focusHead.z*=-1;
  if(min(focusBase.z,focusHead.z)<.1)return;
  const depth=camera.isPerspectiveCamera?(focusBase.z+focusHead.z)*.5:0;
  if(depth){
    focusBase.x*=depth/focusBase.z;focusBase.y*=depth/focusBase.z;
    focusHead.x*=depth/focusHead.z;focusHead.y*=depth/focusHead.z;
  }
  focusBase.w=depth;focusHead.w=.332;
  activeCamera=camera;
}
function setFocus(renderer,scene,camera){
  sight.value=camera===activeCamera?focusBase:noFocus;
}
// Точка принадлежит ровно одному шарниру. На основном проходе
// достаточно считать одну матрицу из boneTexture. Нормаль переносим
// матрицей кофакторов, чтобы дыхание не искажало свет на фасках.
// В глубине и тенях остаётся совместимый стандартный путь Three.js.
function glaze(shader){
  shader.uniforms.focusBase=sight;
  shader.uniforms.focusHead={value:focusHead};
  shader.vertexShader='attribute vec3 bio; varying vec3 vBio;\n'+shader.vertexShader
    .replace('#include <skinbase_vertex>',`
      #ifdef USE_SKINNING
        mat4 jointMatrix=bindMatrixInverse*getBoneMatrix(skinIndex.x)*bindMatrix;
      #endif
    `)
    .replace('#include <skinnormal_vertex>',`
      #ifdef USE_SKINNING
        mat3 j=mat3(jointMatrix);
        objectNormal=mat3(cross(j[1],j[2]),cross(j[2],j[0]),cross(j[0],j[1]))*objectNormal;
      #endif
    `)
    .replace('#include <skinning_vertex>',`
      #ifdef USE_SKINNING
        transformed=(jointMatrix*vec4(transformed,1.)).xyz;
      #endif
    `)
    .replace('#include <begin_vertex>','#include <begin_vertex>\n vBio=bio;');
  shader.fragmentShader='varying vec3 vBio; uniform vec4 focusBase,focusHead;\n'+shader.fragmentShader
    // Удаляем выборку только у фрагментов перед костюмом. Одинаковая
    // штриховка для всех слоёв панциря сохраняет проём независимо от их
    // числа, не требует прозрачной сортировки и не меняет тени.
    .replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      float cover=0.;
      if(focusBase.z>0. && vViewPosition.z<max(focusBase.z,focusHead.z)){
        float s=focusBase.w>0.?focusBase.w/max(.01,vViewPosition.z):1.;
        vec2 delta=-vViewPosition.xy*s-focusBase.xy;
        vec2 span=focusHead.xy-focusBase.xy;
        float h=clamp(dot(delta,span)/max(.0001,dot(span,span)),0.,1.);
        float depth=mix(focusBase.z,focusHead.z,h)-vViewPosition.z;
        float radius=mix(.368,focusHead.w,h)+.523*h*(1.-h);
        float q=length(delta-span*h)/radius;
        cover=(1.-smoothstep(.758,1.167,q))*smoothstep(.013,.183,depth);
        float pattern=fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)));
        if(cover*mix(.877,1.,smoothstep(.19,.71,h))>fract(52.98*pattern))discard;
      }
    `)
    .replace('#include <map_fragment>',`
      vec4 cuticle=texture2D(map,vMapUv);
      vec3 trace=cuticle.rgb;
      float organic=step(.02,vBio.x)*(1.-step(.25,vBio.x));
      float shell=step(-.01,vBio.x)*(1.-step(.02,vBio.x));
      float polish=trace.r-.5;
      float fibre=trace.g-.5;
    `)
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb*=1.+polish*(.46*shell+.63*organic)+fibre*.39*organic;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.335,.29),trace.b*.44*shell);
      // The clear top coat stays distinct from the soft channels. All
      // detail comes from one mip-filtered texel, even on a large boss.
      float lattice=cuticle.a-.5;
      float gloss=step(.24,vBio.z)*step(-.2,vBio.x);
      float raised9=smoothstep(.045,.15,vBio.x)*(1.-step(.25,vBio.x));
      diffuseColor.rgb*=1.+lattice*(.77*raised9+.28*shell);
      diffuseColor.rgb+=vec3(.065,.024,.016)*smoothstep(.65,.97,cuticle.a)*raised9;
      diffuseColor.rgb*=1.+lattice*(organic*.49+.21*gloss);
      diffuseColor.rgb+=trace.b*.13*gloss;
      if(vBio.x<-.21&&vBio.x>-.41){
        float ash=smoothstep(.71,.99,trace.r+.21*trace.g);
        diffuseColor.rgb*=1.+polish*1.1+fibre*.34;
        diffuseColor.rgb+=ash*vec3(.029,.033,.039);
      }
    `)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vBio.y+polish*.22+fibre*.11-.24*lattice,.14,.94);')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=vBio.z;')
    .replace('#include <emissivemap_fragment>',`
      vec3 eyeRay=normalize(vViewPosition);
      float rim=1.-clamp(dot(normal,eyeRay),0.,1.); rim*=rim*rim;
      float albedo=dot(diffuseColor.rgb,vec3(.27,.56,.17));
      totalEmissiveRadiance*=.062+rim*1.08+albedo*.25+max(0.,vBio.x)*.18;
      totalEmissiveRadiance+=diffuseColor.rgb*max(0.,vBio.x);
      totalEmissiveRadiance+=rim*(vec3(.048,.026,.043)+diffuseColor.rgb*.14);
      vec3 r=reflect(-eyeRay,normal);
      float band=1.-smoothstep(.0,.21,abs(r.y-r.x*.48+.03+lattice*.08));
      float pearl9=1.-smoothstep(.02,.15,abs(r.x+r.y*.37-.37+.14*lattice));
      totalEmissiveRadiance+=vec3(.139,.192,.197)*pearl9*(.34*organic+.49*gloss+.22*shell);
      totalEmissiveRadiance+=gloss*band*(.32+.68*rim)*vec3(.128,.191,.268);
      totalEmissiveRadiance+=organic*rim*(.28+cuticle.a*.41)*diffuseColor.rgb;
      if(vBio.x>1.3)totalEmissiveRadiance+=vec3(.29,.089,.018)*(.47+rim);
      float falloff=smoothstep(.04,.76,r.y-.26*r.x);
      totalEmissiveRadiance+=vec3(.068,.103,.132)*vBio.z*falloff;
      if(vBio.x<-.01&&vBio.x>-.21){
        float strip=1.-smoothstep(.0,.112,abs(r.y-.3*r.x-.46));
        float amber=1.-smoothstep(.0,.27,abs(r.x-.59));
        totalEmissiveRadiance+=vec3(.10,.19,.246)*strip*(.34+.66*step(.16,fract(r.x*6.)));
        totalEmissiveRadiance+=vec3(.17,.05,.024)*amber*falloff;
      }
    `)
    .replace('#include <opaque_fragment>',`
      if(vBio.x<-.41){
        float edge=smoothstep(.03,1.,rim);
        outgoingLight=outgoingLight*.032+edge*vec3(.236,.043,.115);
      }
      outgoingLight=mix(outgoingLight,outgoingLight*.41+vec3(.016,.075,.082),cover);
      #include <opaque_fragment>
    `);
}
// Единая программа. Состояние назначается сетке заменой ссылки на
// палитру. Клоны не могут перекрасить соседнего противника или снаряд.
const treatments={
  rest:[0,0],cold:[0x69cffa,.23,0xa9d9ff],guard:[0xffaf39,.15,0xffe6c6],
  coldHit:[0xafe8ff,.35,0xb7e1ff],coldBruise:[0x81d6fc,.262,0xadddff],
  stun:[0x997afa,.14],weak:[0xff9d2c,.19],poison:[0x8cdf65,.13,0xc3e6ba],
  burn:[0xf94a1e,.24,0xffd0b1],hit:[0xffad7e,.34],bruise:[0xff7846,.143],
  hot:[0xff4226,.117],elite:[0xfe5c30,.074],eliteGuard:[0xc487ff,.267,0xefd7ff],wither:[0x821f36,.06,0x806679],
  breach:[0xff9c51,.26]
};
const skins={};
export function skin(key='rest'){
  if(!skins[key]){
    const [emissive,emissiveIntensity,color=0xffffff]=treatments[key];
    const m=new T.MeshStandardMaterial({vertexColors:true,color,emissive,emissiveIntensity,map:wear??=grain()});
    m.onBeforeCompile=glaze;m.onBeforeRender=setFocus;m.customProgramCacheKey=()=> 'voidwake.fauna.9';
    m.name='fauna/'+key;skins[key]=m;
  }
  return skins[key];
}

const bins=new WeakMap(),palette=new Map(),profiles=new Map();
const v=(x,y,z)=>new T.Vector3(x,y,z);
const contours={
  plate:[[.73,1],[-.73,1],[-1,.55],[-1,-.57],[-.69,-1],[.69,-1],[1,-.57],[1,.55]],
  bone:[[0,1.08],[-.77,.62],[-1,-.1],[-.53,-.82],[.43,-.92],[1,-.18],[.79,.61]],
  blade:[[0,1],[-1,.12],[-.85,-.37],[0,-.8],[.83,-.4],[1,.1]],
  flint:[[.22,1],[-.71,.65],[-1,-.33],[-.33,-.91],[.95,-.53],[.83,.42]],
  fin:[[.13,1],[-1,.04],[-.62,-.69],[.37,-.81],[1,-.17]]
};
function circle(n){
  if(!profiles.has(n))profiles.set(n,Array.from({length:n},(_,i)=>[cos(TAU*i/n),sin(TAU*i/n)]));
  return profiles.get(n);
}
function getBin(group){
  let b=bins.get(group);
  if(!b){b={p:[],n:[],uv:[],rgb:[],bio:[],indices:[],points:[]};bins.set(group,b)}
  return b;
}
function vertex(bin,pt,n,uvX,uvY,color,shade,a){
  bin.p.push(pt.x,pt.y,pt.z);bin.n.push(n.x,n.y,n.z);
  bin.uv.push(uvX,uvY);bin.rgb.push(color.r*shade,color.g*shade,color.b*shade);
  bin.bio.push(a[0],a[1],a[2]);
}
function colour(c){
  if(!palette.has(c))palette.set(c,new T.Color(c));
  return palette.get(c);
}
function surfaceGeometry(list,rigged){
  const attributes=[['position','p',3],['normal','n',3],['uv','uv',2],['color','rgb',3],['bio','bio',3]];
  const geometry=new T.BufferGeometry();
  const total=list.reduce((n,b)=>n+b.p.length/3,0);
  const elements=total>65535?Uint32Array:Uint16Array;
  const triangles=new elements(list.reduce((n,b)=>n+b.indices.length,0));
  for(const [name,key,size] of attributes){
    // Keep unit normals and physical coordinates full precision.
    // UVs, per-tissue parameters and linear colour use native WebGL2
    // half-floats. No decode step or extra shader variant is needed.
    const half=key!=='p'&&key!=='n';
    const a=half?new T.Float16BufferAttribute(total*size,size):new T.BufferAttribute(new Float32Array(total*size),size);
    const data=a.array;
    let offset=0;
    for(const b of list){
      const src=b[key];
      if(half)for(let k=0;k<src.length;k++)data[offset+k]=T.DataUtils.toHalfFloat(src[k]);
      else data.set(src,offset);
      offset+=src.length;
    }
    geometry.setAttribute(name,a);
  }
  let base=0,index=0;
  const bones=rigged?new Uint8Array(total*4):null,weights=rigged?new Uint8Array(total*4):null;
  for(let i=0;i<list.length;i++){
    const b=list[i],length=b.p.length/3;
    for(let k=0;k<b.indices.length;k++)triangles[index++]=base+b.indices[k];
    if(rigged)for(let k=base;k<base+length;k++){bones[k*4]=i;weights[k*4]=255}
    base+=length;
  }
  geometry.setIndex(new T.BufferAttribute(triangles,1));
  // Для экранной границы оставляем вершину один раз, без дублей
  // под нормали, UV и торцевые фаски.
  geometry.userData.support=list.map(bin=>({
    bounds:new T.Box3().setFromArray(bin.points),points:new Float32Array(bin.points)
  }));
  if(rigged){
    geometry.setAttribute('skinIndex',new T.BufferAttribute(bones,4));
    geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
  }
  return geometry;
}
export function rigidPart(g){
  const geometry=surfaceGeometry([bins.get(g)],false);
  bins.delete(g);geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}
// У вершины одна кость с весом 1. Координаты уже заданы относительно
// своего шарнира, поэтому обратные матрицы исходной позы единичные.
function bind(mesh,groups){
  const inverses=groups.map(()=>new T.Matrix4());
  mesh.bind(new T.Skeleton(groups,inverses),new T.Matrix4());
}
export function batchFauna(root,boss){
  const groups=[];
  root.traverse(g=>{if(bins.has(g))groups.push(g)});
  if(!groups.length)return root;
  const geometry=surfaceGeometry(groups.map(g=>bins.get(g)),true);
  groups.forEach(g=>bins.delete(g));
  const mesh=new T.SkinnedMesh(geometry,skin());
  mesh.name='покров';mesh.castShadow=true;
  // Один радиус на весь цикл шага и прыжка. Иначе Three.js вычисляет
  // границу по первой позе каждого клона и обрезает распахнутые створки.
  mesh.boundingSphere=new T.Sphere(v(0,boss?1.86:1.13,0),boss?3.77:2.66);
  root.add(mesh);bind(mesh,groups);
  return root;
}
export function bindClone(mesh,rig){
  bind(mesh,mesh.skeleton.bones.map(b=>rig[b.name]));
}
// x,y,z, две полуоси и необязательная закрутка. У бронепластин сечения
// параллельны, у сухожилий базис переносится вдоль линии позвоночника.
function loft(group,rows,c,kind,axis,outline,smooth){
  const b=getBin(group),mat=tissue[kind],color=colour(c);
  const pts=rows.map(p=>v(p[0],p[1],p[2])),end=pts.length-1,count=outline.length;
  const rings=[],lengths=[0],normals=[],depths=[];
  const along=v(),normal=v(),blended=v();
  let right,up;
  if(axis){
    const dir=pts[end][axis]>=pts[0][axis]?1:-1;
    right=axis==='x'?v(0,0,-dir):v(1,0,0);
    up=axis==='y'?v(0,0,-dir):v(0,axis==='z'?dir:1,0);
  }
  for(let i=0;i<=end;i++){
    if(!axis){
      const d=along.subVectors(pts[min(i+1,end)],pts[max(0,i-1)]).normalize();
      if(!right||abs(d.dot(right))>.96)right=abs(d.x)<.8?v(1,0,0):v(0,0,1);
      right.addScaledVector(d,-right.dot(d)).normalize();
      up=v(0,0,0).crossVectors(d,right);
    }
    if(i)lengths.push(lengths[i-1]+pts[i-1].distanceTo(pts[i]));
    const w=rows[i][3],h=rows[i][4]??w,angle=rows[i][5]||0,co=cos(angle),si=sin(angle);
    const ring=[];
    for(let j=0;j<count;j++){
      const x=outline[j][0],y=outline[j][1];
      const p=v().copy(pts[i]).addScaledVector(right,co*w*x-si*h*y).addScaledVector(up,si*w*x+co*h*y);
      ring.push(p);b.points.push(p.x,p.y,p.z);
    }
    rings.push(ring);
    depths.push(.91+.09*sin(PI*i/end));
  }
  for(let i=0;i<=end;i++){
    const ring=rings[i],line=[];
    for(let j=0;j<count;j++){
      const tangent=v().subVectors(ring[(j+1)%count],ring[(j+count-1)%count]);
      along.subVectors(rings[min(i+1,end)][j],rings[max(0,i-1)][j]);
      const n=tangent.cross(along);
      if(n.lengthSq()<1e-14)n.copy(ring[j]).sub(pts[i]);
      line.push(n.normalize());
    }
    normals.push(line);
  }
  const span=rows.reduce((sum,r)=>sum+PI*(r[3]+(r[4]??r[3])),0)/rows.length;
  const offset=pts[0].x+pts[0].y*.7+pts[0].z*.34;
  const width=max(.26,span)*1.45;
  const smoothBody=smooth>.9;
  const shared=smoothBody?new Int32Array((end+1)*(count+1)).fill(-1):null;
  const corners=[0,0,0,0],second=v();
  for(let i=0;i<end;i++)for(let j=0;j<count;j++){
    const k=(j+1)%count,one=rings[i][j];
    normal.subVectors(rings[i][k],one).cross(along.subVectors(rings[i+1][j],one)).normalize();
    if(smoothBody)second.subVectors(rings[i+1][k],rings[i][k]).cross(along.subVectors(rings[i+1][j],rings[i][k])).normalize();
    const value=(j%2?1.04:.91)*(outline[j][1]<0?.89:1);
    const shade=value+(1-value)*smooth;
    for(let z=0;z<4;z++){
      const row=i+(z>>1),index=z%2?k:j;
      const avg=normals[row][index],slot=row*(count+1)+j+z%2;
      // Preserve the spatial seam across the UV break, and local
      // normals on acute bends whose two faces point apart.
      if(smoothBody&&avg.dot(normal)>.12&&avg.dot(second)>.12){
        if(shared[slot]!==-1){corners[z]=shared[slot];continue}
        shared[slot]=b.p.length/3;
        blended.copy(avg);
      }else blended.copy(normal).lerp(avg,smooth).normalize();
      corners[z]=b.p.length/3;
      vertex(b,rings[row][index],blended,offset+width*(j+z%2)/count,lengths[row]*1.45,color,(smoothBody?1:shade)*depths[row],mat);
    }
    b.indices.push(corners[0],corners[1],corners[2],corners[1],corners[3],corners[2]);
  }
  for(const i of [0,end]){
    const l=b.p.length/3,ring=rings[i];
    const n=normal.subVectors(ring[0],pts[i]).cross(along.subVectors(ring[1],pts[i])).normalize();
    if(!i)n.negate();
    for(let j=0;j<count;j++)vertex(b,ring[j],n,outline[j][0]*width*.18,outline[j][1]*width*.18,color,i?.98:.89,mat);
    for(let j=1;j<count-1;j++){
      if(i)b.indices.push(l,l+j,l+j+1);else b.indices.push(l,l+j+1,l+j);
    }
  }
}
export function plate(g,rows,color=P.ivory,kind='enamel',axis='z',profile='plate'){
  loft(g,rows,color,kind,axis,contours[profile],profile==='bone'?.48:.245);
}
export function cable(g,rows,color=P.organ,kind='muscle',n=6){
  loft(g,rows,color,kind,null,circle(n),.92);
}
export function pod(g,[x,y,z],[w,h,d],color=P.organ,kind='muscle',n=9){
  const steps=n>=16?Array.from({length:15},(_,i)=>{
    const a=PI*(i/14-.5)*.973;
    return [sin(a),cos(a)];
  }):[[-.99,.137],[-.71,.68],[-.13,.99],[.42,.91],[.79,.59],[.98,.161]];
  loft(g,steps.map(([f,r])=>[x,y+h*f,z,w*r,d*r]),color,kind,'y',circle(n),.96);
}
// Поворотные муфты. Сектор имеет реальную толщину и собственные торцы.
function radial(axis,x,y,z,u,t,w,asVector=false){
  if(axis==='x')return asVector?v(x+w,y+u,z+t):[x+w,y+u,z+t];
  if(axis==='y')return asVector?v(x+t,y+w,z+u):[x+t,y+w,z+u];
  return asVector?v(x+u,y+t,z+w):[x+u,y+t,z+w];
}
export function arc(g,[x,y,z],axis,r,halfWidth,halfDepth,color=P.copper,kind='alloy',start=0,angle=TAU,n=14){
  // Торцы на радиальных плоскостях сохраняют точную ширину дуги.
  const b=getBin(g),paint=colour(color),mat=tissue[kind];
  const rim=[[1,.56],[.74,1],[-.72,1],[-1,.51],[-1,-1],[1,-1]];
  const sections=Array.from({length:n+1},(_,i)=>{
    const a=start+angle*i/n,co=cos(a),si=sin(a);
    return rim.map(([u,w])=>radial(axis,x,y,z,co*(r+u*halfWidth),si*(r+u*halfWidth),w*halfDepth,true));
  });
  for(const row of sections)for(const p of row)b.points.push(p.x,p.y,p.z);
  const count=rim.length,nrm=v(),along=v();
  // Adjacent sectors share ribs. Keep the two independent normals
  // on a bevel and a separate UV at each end.
  for(let j=0;j<count;j++)for(let i=0;i<=n;i++){
    const k=(j+1)%count,l=b.p.length/3,a=start+angle*i/n;
    const tangent=radial(axis,0,0,0,-sin(a),cos(a),0,true);
    nrm.copy(tangent).cross(along.subVectors(sections[i][k],sections[i][j])).normalize();
    for(let t=0;t<2;t++){
      vertex(b,sections[i][t?k:j],nrm,i/n*angle*r*1.43,(j+t)/count,paint,j===2||j===3?.67:j===0?1.19:1,mat);
    }
    if(i)b.indices.push(l-2,l,l-1,l,l+1,l-1);
  }
  if(angle<TAU-.001)for(const i of [0,n]){
    const a=start+angle*i/n,l=b.p.length/3;
    const dir=radial(axis,0,0,0,-sin(a),cos(a),0,true).multiplyScalar(i?1:-1);
    for(let j=0;j<count;j++)vertex(b,sections[i][j],dir,rim[j][0],rim[j][1],paint,.8,mat);
    for(let j=1;j<count-1;j++)if(i)b.indices.push(l,l+j+1,l+j);else b.indices.push(l,l+j,l+j+1);
  }
}
export function barrel(g,[x,y,z],axis,r,h,color=P.iron,kind='metal',n=9){
  const a=radial(axis,x,y,z,0,0,-h/2),q=radial(axis,x,y,z,0,0,h/2);
  loft(g,[[...a,r],[...q,r]],color,kind,axis,circle(n),.46);
}
export function coupling(g,[x,y,z],axis,side,r,hub=P.copper,lit=false,n=9){
  const at=d=>radial(axis,x,y,z,0,0,d*r*side);
  barrel(g,at(0),axis,r,1.14*r,P.tar,'rubber',n);
  barrel(g,at(.63),axis,.87*r,.23*r,hub,'alloy',n);
  barrel(g,at(.79),axis,r*.55,r*.15,P.iron,'metal',n);
  barrel(g,at(.9),axis,r*.32,r*.12,lit?P.amber:P.silver,lit?'lamp':'alloy',6);
}
