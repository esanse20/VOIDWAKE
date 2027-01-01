import {inside} from './sim.js'
import * as T from '../vendor/three.module.min.js'

// One draw per threat. World heights are sampled once for each locked attack.
// The same shape parameters are used by inside() in sim.js.
const vertex=`
 attribute vec2 coverage;
 varying vec2 coord;
 varying vec2 ground;
 varying vec2 visibleAt;
 void main(){
   coord=uv;
   ground=position.xz;
   visibleAt=coverage;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const fragment=`
 varying vec2 coord;
 varying vec2 ground;
 varying vec2 visibleAt;
 uniform vec3 ink;
 uniform vec2 bounds;
 uniform vec2 size;
 uniform float width;
 uniform float radius;
 uniform float progress;
 uniform float cut;
 uniform float now;
 uniform float density;
 uniform float contact;
 uniform int shape;
 void main(){
   if(min(visibleAt.x,visibleAt.y)<.45||any(greaterThan(abs(ground),bounds)))discard;
   vec2 p=(coord-.5)*size;
   float d=length(p);
   float edge=radius-d;
   float u=d/radius;
   float side=atan(p.x,p.y);
   float stripe=sin(22.*p.x+18.*p.y);
   if(shape==1){
     edge=min(width*.5-abs(p.x),size.y*.5-abs(p.y));
     u=coord.y;
     stripe=sin(11.*(p.y+abs(p.x)*.83)-now*7.);
   }
   if(shape==2){
     edge=width*.5-abs(radius-d);
     u=(d-radius)/width+.5;
     stripe=sin(side*36.+now*2.);
   }
   if(shape==3){
     edge=min(edge,d*sin(clamp(cut-abs(side),-1.57,1.57)));
     stripe=sin(d*17.+now*3.);
   }
   // Keep the entire stroke inside the damage volume. A dark inner key
   // separates it even on a white ice floe or under colour-vision simulation.
   float aa=max(fwidth(edge)*.78,.008);
   float sd=max(0.,edge);
   float stroke=.058+clamp(aa*.83,.008,.055);
   float backing=stroke+.058+min(.072,aa*1.08);
   float border=1.-smoothstep(stroke-aa,stroke+aa,sd);
   float skirt=1.-smoothstep(backing-aa,backing+aa,sd);
   float band=1.-smoothstep(backing+.085-aa,backing+.17+aa,sd);
   float guide=max(1.,shape==2?width:radius);
   float sweep=1.-smoothstep(.013,.031+aa*1.52,abs(u-progress)*guide);
   float cover=1.-smoothstep(-aa,aa,u-progress);
   float hot=smoothstep(.70,.995,progress);
   float hash=shape==1 ? p.y*7.+abs(p.x)*4. : side*(shape==3?28.:18.);
   float notches=smoothstep(.10,.51,sin(hash));
   // Inward hazard teeth remain visible without red-green contrast.
   float teeth=abs(fract(hash*.15915494)-.5);
   float chevron=1.-smoothstep(.27,.34,teeth+max(0.,sd-backing)*1.61);
   float hatch=smoothstep(.39,.89,stripe)*(1.-skirt);
   float outside=1.-smoothstep(.048,.052+aa,-edge);
   float timing=cover*.099+.16*hot+.255*sweep;
   vec3 tint=mix(ink,vec3(.99,.068,.025),.24);
   tint=mix(tint,vec3(1.,.51,.19),sweep*.77);
   float alpha=.138+.103*hatch+timing;
   if(shape==1){
     tint=mix(tint,vec3(1.,.57,.237),.36*hatch);
     alpha+=hatch*.155;
   }
   // Do not fill the floor with overlapping stripes. Keep each boundary
   // intact, with paired moving edge marks on the lane that can hit us.
   alpha*=mix(density,1.,contact);
   if(shape==1&&contact>.001){
     float gate=1.-smoothstep(.038,.075,abs(sd-.196));
     float dash=smoothstep(-.32,.08,sin(8.*p.y-now*4.));
     // Paired outward chevrons distinguish an unsafe lane even on a still
     // frame. Keep the centre clear so the pilot's feet remain legible.
     float offset=abs(fract(p.y*.82+.5)-.5);
     float mark=abs(abs(p.x)-width*(.293-offset*.44));
     float arrows=(1.-smoothstep(.033,.065,mark))*(1.-smoothstep(.185,.24,offset));
     float alert=max(gate*dash,arrows)*contact;
     tint=mix(tint,vec3(1.,.113,.016),.63);
     alpha=max(alpha,.32+.14*hot);
     tint=mix(tint,vec3(1.,.94,.53),alert);
     alpha=max(alpha,.98*alert);
   }
   vec3 core=mix(vec3(1.,.34,.082),vec3(1.,.92,.645),max(notches,hot));
   vec3 casing=vec3(.009,.004,.012);
   tint=mix(tint,core,band*chevron*.91);
   alpha=max(alpha,.89*band*chevron);
   tint=mix(tint,casing,skirt*.973);
   tint=mix(tint,core,border);
   alpha=max(alpha,.94*skirt+.06*border);
   gl_FragColor=vec4(tint,clamp(alpha,0.,1.)*outside*smoothstep(-aa,aa,edge));
   #include <colorspace_fragment>
 }`
const shapeIndex={circle:0,line:1,ring:2,cone:3}
// A wide ring spanning several decks can leave two independent slits of
// light inside one 50 cm cell. Only those large, occluded footprints need
// a finer grid. The three sizes use separate slots in the shared mesh pool.
function resolution(s,o){
 if(!o.owner?.type||!s.lineOfSight||o.floor7||o.kind==='line')return 22
 const size=2*o.r+(o.kind==='ring'?o.width:0)
 return size<=11?22:size<=13?48:64
}
function make(field=false,columns=22){
 const geometry=field?new T.PlaneGeometry(1,1,18,18):new T.PlaneGeometry(1,1,columns,columns===22?32:columns)
 const count=geometry.attributes.position.count
 geometry.setAttribute('coverage',new T.BufferAttribute(new Float32Array(count*2),2))
 geometry.attributes.position.setUsage(T.DynamicDrawUsage)
 geometry.attributes.coverage.setUsage(T.DynamicDrawUsage)
 const mesh=new T.Mesh(geometry,warningMaterial(field))
 mesh.renderOrder=field?0:2;mesh.frustumCulled=false
 return mesh
}
export function warningMaterial(field=false){
 const uniforms={ink:{value:new T.Color()},size:{value:new T.Vector2()},bounds:{value:new T.Vector2()},density:{value:1}}
 for(const name of ['width','radius','progress','cut','now','contact','shape'])uniforms[name]={value:0}
 return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:field?fieldFragment:fragment,
   toneMapped:false,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
}
// Interpolate distance to the edge of a shadow, not a binary sample.
// The sign always comes from the same ray test as damage. Only vertices
// near cover can change the contour. Calculated once when a warning locks.
const sightRadius=.01,axes=[[-1,0],[1,0],[0,-1],[0,1]]
function shadowEdges(s,o,reach){
 const planes=[],{world}=s,h=(world?.size||6)*.5,room=world?.complex?.at(o)
 // Normal of the ray tangent to the circular cap of a solid rail.
 const plane=(x,z,side)=>{
  const length=x*x+z*z
  if(length<=sightRadius*sightRadius)return [0,0]
  const c=side*Math.sqrt(length-sightRadius*sightRadius)/length,t=sightRadius/length
  return [x*t-z*c,z*t+x*c]
 }
 for(const tile of world?.tiles||[]){
  if(room&&tile.cell!==room)continue
  const u=tile.x-o.x,v=tile.z-o.z
  if(Math.abs(u)>reach+h||Math.abs(v)>reach+h)continue
  for(const [i,j] of axes){
   const x=u+h*i,z=v+h*j
   if(Math.abs(x)>reach+(i?0:h)||Math.abs(z)>reach+(j?0:h))continue
   const other=world.tileAt(tile.x+world.size*i,tile.z+world.size*j)
   // A walkable join between different rooms still terminates a
   // hostile attack. Its exact cutting plane is the centre of the
   // hatch. Include each seam just once, as for a solid railing.
   if(other&&other.cell===tile.cell&&i+j<0)continue
   const door=other&&world.adjacent(tile,other)
   if(door&&other.cell===tile.cell)continue
   const ax=x-h*j,az=z-h*i,bx=x+h*j,bz=z+h*i
   const side=Math.sign(ax*bz-az*bx)||1
   const [a,b]=plane(ax,az,side),[c,d]=plane(bx,bz,-side)
   const k=i?x:z
   planes.push({a,b,c,d,ex:i?Math.sign(k):0,ez:j?Math.sign(k):0,near:Math.abs(k)-(door?0:sightRadius)})
  }
 }
 // For a circular obstacle the two tangents touch the same body.
 const start=planes.length
 for(const p of s.obstacles||[]){
  const x=p.x-o.x,z=p.z-o.z,r=p.r+sightRadius,d=Math.hypot(x,z)
  if(d>reach+r||d<=r)continue
  const u=x/d,v=z/d,sin=r/d,cos=Math.sqrt(1-sin*sin)
  const q={a:u*sin-v*cos,b:v*sin+u*cos,c:u*sin+v*cos,d:v*sin-u*cos,ex:u,ez:v,near:d-r,second:!!(room||s.guardHall)}
  // Walls use the first component. Keep posts separate unless two
  // opposing tangents are within about 16 degrees of one another.
  if(room||s.guardHall)for(let k=start;k<planes.length;k++){
   const prev=planes[k]
   if(prev.second&&Math.min(q.a*prev.c+q.b*prev.d,q.c*prev.a+q.d*prev.b)<-.96){
    q.second=false
    break
   }
  }
  planes.push(q)
 }
 if(room)planes.bounds={left:room.minX-o.x,right:room.maxX-o.x,top:room.minZ-o.z,bottom:room.maxZ-o.z}
 return planes
}
// A vertex can fall in the shadow of either support of a narrow slit.
// If we interpolate their union, a ray through the middle may appear
// completely dark. Interpolate two distances, then intersect in GLSL.
function shade(planes,x,z,visible,span,buffer,j){
 const b=planes.bounds
 let first=b?Math.max(-span,b.left-x,x-b.right,b.top-z,z-b.bottom):-span
 let second=-span
 for(const p of planes){
  const depth=p.ex*x+p.ez*z-p.near
  if(depth<=(p.second?second:first))continue
  const d=Math.min(depth,p.a*x+p.b*z,p.c*x+p.d*z)
  if(p.second)second=Math.max(second,d)
  else first=Math.max(first,d)
 }
 // Retain the game's exact visibility at each vertex, including caps.
 const a=Math.min(.44,Math.max(.0001,.44*Math.abs(first)/span))
 const c=Math.min(.44,Math.max(.0001,.44*Math.abs(second)/span))
 const blockA=!visible&&(first>=0||first>=second)
 const blockB=!visible&&(second>=0||second>first)
 buffer.setXY(j,blockA ? .45-a : .45+a,blockB ? .45-c : .45+c)
}

function conform(s,m,o){
 const {r,width=0,a=0,kind}=o
 const line=kind==='line'
 const sx=line?width:kind==='ring'?2*r+width:2*r,sz=line?r:sx
 const {position,uv,coverage}=m.geometry.attributes
 const span=Math.hypot(sx/m.geometry.parameters.widthSegments,sz/m.geometry.parameters.heightSegments)
 const dx=Math.sin(a),dz=Math.cos(a)
 const regions=(s.world?.tiles||s.guardHall)&&o.owner?.type&&!o.floor7?shadowEdges(s,o,line?Math.hypot(sz,sx/2):sx/2+span):null
 for(let j=0;j<position.count;j++){
   const h=(uv.getX(j)-.5)*sx,v=(uv.getY(j)-(line?0:.5))*sz
   const x=o.x+dz*h+dx*v,z=o.z-dx*h+dz*v
   const y=s.world?.floor(x,z)||0
   position.setXYZ(j,x,y+.095,z)
   const tile=s.world?.tileAt(x,z)
   const visible=(!s.world||tile&&(!tile.cell||tile.cell===s.world.tileAt(o.x,o.z)?.cell))&&
    (!o.owner?.type||o.floor7||!s.lineOfSight||s.lineOfSight(o,{x,z},sightRadius))
   if(regions?.length)shade(regions,x-o.x,z-o.z,visible,span,coverage,j)
   else coverage.setXY(j,visible?1:0,1)
 }
 position.needsUpdate=coverage.needsUpdate=true
 const u=m.material.uniforms
 if(s.world)u.bounds.value.set(1e4,1e4)
 else u.bounds.value.set(s.w,s.h)
 u.shape.value=shapeIndex[kind]??0
 u.ink.value.set(o.color||0xff4029)
 u.size.value.set(sx,sz)
 u.radius.value=Math.max(.001,r)
 u.width.value=width
 u.cut.value=(o.arc||0)*.5
 m.last=o
}
export function warnings(stage,s){
 const pool=stage.riskPool??=[]
 for(const m of pool)m.visible=false
 for(const o of s.warns){
  let m=pool.find(m=>m.last===o)
  if(!m){
   const columns=resolution(s,o)
   m=pool.find(m=>!m.visible&&!s.warns.includes(m.last)&&m.geometry.parameters.widthSegments===columns)
   if(!m){m=make(false,columns);pool.push(m)}
  }
  if(m.parent!==stage.root)stage.root.add(m)
  if(m.last!==o)conform(s,m,o)
  m.visible=true
  const u=m.material.uniforms
  const touches=s.p&&inside(o,s.p)&&(!o.owner?.type||o.floor7||!s.lineOfSight||s.lineOfSight(o,s.p,sightRadius))
  // Stable order at crossings. The line underfoot stays above distant washes.
  m.renderOrder=touches?2.4:2
  u.density.value=1/(1+Math.max(0,s.warns.length-2)*.19)
  u.contact.value=touches?1:0
  u.progress.value=1-o.time/o.delay
  m.material.uniforms.now.value=stage.reduce?0:s.t
 }
 for(const m of pool)if(!m.visible)m.last=null
}

// A friendly field has an open, interrupted rim and a translucent inward
// curl. Keep its relief on the deck below the solid edges of an attack.
// Sampling once per effect also accommodates sloping decks and gaps.
const fieldFragment=`
 varying vec2 coord;
 varying vec2 ground;
 varying vec2 visibleAt;
 uniform vec3 ink;
 uniform vec2 bounds;
 uniform float radius;
 uniform float progress;
 uniform float now;
 uniform float density;
 uniform int shape;
 void main(){
   vec2 p=coord*2.-1.;
   float d=length(p);
   float aa=max(.002,fwidth(d)*.69);
   if(min(visibleAt.x,visibleAt.y)<.45||d>1.||any(greaterThan(abs(ground),bounds)))discard;
   float t=atan(p.y,p.x)*.15915494;
   float spin=now*.077;
   float l=(1.-d)*radius;
   float edge=aa*radius;
   float split=fract((t+spin)*(shape==1?4.:6.));
   float rim=(1.-smoothstep(.058-edge,.058+edge,l))*smoothstep(.06,.19,split)*(1.-smoothstep(.52,.72,split));
   float inner=abs(l-.12);
   float ticks=(1.-smoothstep(.019-edge,.019+edge,inner))*step(.84,fract(t*36.));
   float wash=.056+.051*d*d;
   float thread=0.;
   if(shape==1){
     float spiral=fract(3.*t+d*.92+spin*4.);
     float span=smoothstep(.15,.43,d)*(1.-smoothstep(.6,.924,d));
     thread=span*(1.-smoothstep(.016,.09,min(spiral,1.-spiral)));
   }else if(shape==2){
     float seed=fract(4.*t+d*1.63-spin);
     thread=smoothstep(.56,.99,seed)*(1.-smoothstep(.45,.94,d))*.4;
   }else if(shape==3){
     thread=(1.-smoothstep(.01,.05+aa,abs(d-progress)))*.76;
   }
   vec3 tint=mix(ink,vec3(.99,.926,1.),rim*.53+thread*.2);
   float inkLevel=(wash+.56*thread+.52*ticks)*density;
   float alpha=inkLevel+rim*(.49+.34*density);
   gl_FragColor=vec4(tint,alpha*smoothstep(0.,aa,1.-d));
   #include <colorspace_fragment>
 }`
export function fields(stage,s,q){
 const pool=stage.fieldPool??=[]
 for(const m of pool)m.visible=false
 const density=1/(1+Math.max(0,(s.zones?.length||0)-1)*.138+s.warns.length*.119)
 for(const o of s.effects){
  if(o.kind!=='zone')continue
  let m=pool.find(m=>m.last===o)
  if(!m)m=pool.find(m=>!m.visible&&!s.effects.includes(m.last))
  if(!m){m=make(true);pool.push(m)}
  if(m.parent!==stage.root)stage.root.add(m)
  const u=m.material.uniforms
  if(m.last!==o){
   conform(s,m,o)
   u.shape.value=o.zone==='well'?1:o.zone==='spores'?2:!o.zone?3:0
  }
  m.visible=true
  u.density.value=density
  u.progress.value=1-o.time/o.ttl
  u.now.value=stage.reduce?0:s.t
  if(q&&!stage.reduce&&density>.45&&o.zone==='spores'){
   const floor=stage.elevation(o.x,o.z)
   for(let j=0;j<7;j++){
    const f=(s.t*.982+j*.671)%1,angle=j*2.41
    stage.radiance.glow(o.x+Math.sin(angle)*o.r*.68,floor+.088+f*.71,o.z+Math.cos(angle)*o.r*.68,.259,o.color,density*.63*Math.sin(f*Math.PI))
   }
  }
 }
 for(const m of pool)if(!m.visible)m.last=null
}
