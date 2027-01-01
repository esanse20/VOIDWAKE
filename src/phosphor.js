// World-space light, trails and impact fragments. A fixed number of quads
// share one draw for the room. Attack areas remain a separate later pass.
import * as T from '../vendor/three.module.min.js'
const {sqrt,abs,cos,sin,PI,min,max,hypot}=Math
const TAU=2*PI,V=T.Vector3
const vertexShader=`
  attribute vec4 tone;
  attribute vec3 local;
  varying vec4 pigment;
  varying vec3 uvw;
  void main(){
    gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
    pigment=tone;
    uvw=local;
  }`
const fragmentShader=`
  varying vec4 pigment;
  varying vec3 uvw;
  void main(){
    vec2 p=uvw.xy*2.-1.;
    float d=dot(p,p);
    float glow=0.;
    float core=0.;
    if (uvw.z<.5){
      float a=max(0.,1.-d);
      // compact source, no fullscreen bloom
      glow=a*a*(.12+.92*exp2(-7.5*d));
      core=.7*exp2(-29.*d);
    }else if (uvw.z<1.5){
      float flank=max(0.,1.-abs(p.y));
      float taper=pow(max(0.,1.-p.x*p.x),.38);
      glow=flank*flank*taper;
      core=flank*flank*flank*flank*.87;
    }else if (uvw.z<2.5){
      float t=1.-abs(p.x)*.91-abs(p.y)*.95;
      glow=smoothstep(.04,.31,t);
      core=.73*smoothstep(.1,.8,t);
    }else if (uvw.z<3.5){
      // A cutting ribbon. y=1 is the sharp lip of a moving blade.
      float tip=1.-smoothstep(.85,1.,uvw.x);
      float body=smoothstep(0.,.09,uvw.x)*tip;
      float edge=abs(uvw.y-.92);
      glow=(pow(uvw.y,2.)*.53+1.-smoothstep(.01,.085,edge))*body;
      core=(1.-smoothstep(.012,.081,edge))*.9;
    }else if (uvw.z<4.5){
      glow=1.-smoothstep(.017,1.,d);
      core=.67*(1.-smoothstep(.1,.36,d));
    }else if(uvw.z<5.5){
      // Distant wisps have no hard outline.
      float a=max(0.,1.-d);
      glow=a*a*.54*(.59+.24*sin(p.y*6.+8.*p.x)+.16*sin(p.x*15.+d*27.));
    }else{
      // A sustained arc has two connected sockets, no taper at either end.
      float flank=max(0.,1.-abs(p.y));
      glow=flank*(.56+.44*flank);
      core=.93*flank*flank*flank;
    }
    gl_FragColor=vec4(mix(pigment.rgb,vec3(1.,.995,.93),core),clamp(glow*pigment.a,0.,1.));
  }`
const capacity=2304
function buffer(size){
 const a=new T.BufferAttribute(new Float32Array(4*size*capacity),size)
 a.setUsage(T.DynamicDrawUsage)
 return a
}
export class Phosphor{
 constructor(){
   const geo=this.geometry=new T.BufferGeometry()
   const idx=new Uint16Array(capacity*6)
   for(let j=0;j<capacity;j++){
     const a=j*6,v=j*4
     idx[a]=v;idx[a+1]=v+1;idx[a+2]=v+2;idx[a+3]=v;idx[a+4]=v+2;idx[a+5]=v+3
   }
   this.pt=buffer(3);this.tone=buffer(4);this.local=buffer(3)
   geo.setAttribute('position',this.pt)
   geo.setAttribute('tone',this.tone);geo.setAttribute('local',this.local)
   geo.setIndex(new T.BufferAttribute(idx,1))
   this.material=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
   this.mesh=new T.Mesh(geo,this.material)
   this.mesh.frustumCulled=false;this.mesh.renderOrder=1;this.mesh.name='Ионизация и осколки'
   this.left=new V();this.top=new V();this.z=new V()
   this.peak=0;this.clip=0
 }
 begin(stage){
   if(this.mesh.parent!==stage.root)stage.root.add(this.mesh)
   this.left.setFromMatrixColumn(stage.camera.matrixWorld,0)
   this.top.setFromMatrixColumn(stage.camera.matrixWorld,1)
   this.z.setFromMatrixColumn(stage.camera.matrixWorld,2)
   this.envelope=1;this.count=0;this.stage=stage;this.fxCap=capacity
 }
 end(){
   const n=this.count,m=this.mesh
   m.visible=n>0
   if(!n)return
   this.peak=max(this.peak,n)
   this.geometry.setDrawRange(0,n*6)
   for(const a of [this.pt,this.local,this.tone]){
     a.clearUpdateRanges()
     a.addUpdateRange(0,n*4*a.itemSize)
     a.needsUpdate=true
   }
 }
 shade(j,col,intensity,style,s=0,e=1){
   const red=(col>>16&255)/255,g=(col>>8&255)/255,b=(col&255)/255
   intensity*=this.envelope??1
   const c=this.tone.array
   for(let k=j*4;k<j*4+16;k+=4){c[k]=red;c[k+1]=g;c[k+2]=b;c[k+3]=intensity}
   this.local.setXYZ(j,s,0,style);this.local.setXYZ(j+1,e,0,style)
   this.local.setXYZ(j+2,e,1,style);this.local.setXYZ(j+3,s,1,style)
 }
 glow(x,y,z,w,c,alpha=1,h=w,mode=0){
   if(mode===0)alpha*=this.gain??1
   if(alpha<.004||w<.001)return
   if(this.count>=this.fxCap){this.clip++;return}
   const i=this.count++*4,P=this.pt,u=this.left,v=this.top
   const dx=.5*w*u.x,dy=.5*w*u.y,dz=.5*w*u.z
   const px=.5*h*v.x,py=.5*h*v.y,pz=.5*h*v.z
   P.setXYZ(i,x-dx-px,y-dy-py,z-dz-pz);P.setXYZ(i+1,x+dx-px,y+dy-py,z+dz-pz)
   P.setXYZ(i+2,x+dx+px,y+dy+py,z+dz+pz);P.setXYZ(i+3,x-dx+px,y-dy+py,z-dz+pz)
   this.shade(i,c,alpha,mode)
 }
 line(x,y,z,X,Y,Z,width,c,alpha=1,style=1,taper=1){
   if(alpha<.003||width<.001)return
   if(this.count>=this.fxCap){this.clip++;return}
   const f=this.z,a=X-x,b=Y-y,d=Z-z
   let dx=b*f.z-d*f.y,dy=d*f.x-a*f.z,dz=a*f.y-b*f.x
   const scale=width*.5/sqrt(dx*dx+dy*dy+dz*dz+.0000001)
   dx*=scale;dy*=scale;dz*=scale
   const i=this.count++*4,P=this.pt
   P.setXYZ(i,x-dx*taper,y-dy*taper,z-dz*taper);P.setXYZ(i+1,X-dx,Y-dy,Z-dz)
   P.setXYZ(i+2,X+dx,Y+dy,Z+dz);P.setXYZ(i+3,x+dx*taper,y+dy*taper,z+dz*taper)
   this.shade(i,c,alpha,style)
 }
 // Tilted or horizontal crescent, clipped to one plane at the point of blow.
 crescent(x,y,z,r,w,c,alpha,a,span,slope=0,roll=0,segments=22){
   if(alpha<.012)return
   if(this.count+segments>this.fxCap){this.clip+=segments;return}
   const P=this.pt
   let A,B,C,D,E,G
   for(let j=0;j<=segments;j++){
    const u=j/segments,angle=a+(u-.5)*span,right=sin(angle),front=cos(angle)
    const lift=slope*sin(angle-a)+roll*cos(angle-a),ri=max(.01,r-w*(.15+.85*sin(PI*u)))
    const X=x+ri*right,Y=y+ri*lift,Z=z+ri*front
    const l=x+r*right,m=y+r*lift,n=z+r*front
    if(j){
      const k=this.count++*4
      P.setXYZ(k,A,B,C);P.setXYZ(k+1,X,Y,Z);P.setXYZ(k+2,l,m,n);P.setXYZ(k+3,D,E,G)
      this.shade(k,c,alpha,3,u-1/segments,u)
    }
    A=X;B=Y;C=Z;D=l;E=m;G=n
   }
 }
 // Fragments use analytic travel over the existing effect lifetime. There
 // are no render-side timers, so a pause and a replay show the same impact.
 sparks(x,y,z,r,c,b,count,metal=true,direction=0,spread=TAU){
   const rate=1-b,sequence=x*.89-z*1.77
   for(let j=0;j<count;j++){
    const u=(j*.61803398875%1)-.5
    const a=direction+spread*u+(spread>5?sequence:.07)
    const s=sin(a),f=cos(a),l=(.41+.55*abs(sin(sequence+j*711.42)))
    const wa=.032+.046*l,R=r*l,d=R*b*(2-b),length=R*rate*(metal?.42:.185)
    const dx=x+d*s,dz=z+d*f,h=y+(.32+.45*l)*sin(PI*b)-b*b*.53
    const hue=metal&&j%3===0?0xffffba:c
    this.line(dx-s*length,h+(b-.46)*length,dz-f*length,dx,h,dz,wa*(metal?.87:1.55),hue,.9*rate,metal?1:2,.2)
    if(j%4===0)this.glow(dx,h,dz,wa*5,c,.45*rate)
   }
 }
}

