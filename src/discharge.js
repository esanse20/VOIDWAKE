// All positions here are render data. Simulation owns collision, time and XZ.
// Attachment points are remembered by effect identity, not written to a
// projectile. A camera switch, pause, replay or death never advances a timer.
import {recoil} from './contact.js'
import * as T from '../vendor/three.module.min.js'
const {abs,min,max,sin,cos,hypot,PI}=Math,tau=PI*2
const memories=new WeakMap()
const mech=new Set(['cutter','mortar','shell','sentinel','coil','orb','suit','heart'])
const iodine=0xffb468,steam=0xc4e4ff
const mix=(x,y,k)=>x+(y-x)*k
function start(v,stage){
 let at=memories.get(v)
 if(!at){
   const {x,y,z}=stage.mouth
   at={x,y,z};memories.set(v,at)
 }
 return at
}
export function armFlash(stage,model,s,q){
 const {t,p,weapon:w}=s,L=stage.radiance
 const out=stage.mouth??=new T.Vector3()
 if(model.userData.muzzle)model.userData.muzzle.getWorldPosition(out)
 else out.copy(model.position).y+=1.25
 if(!p.shoot||!p.attack||p.attack<p.atkDur-.105||p.death)return
 const b=(p.atkDur-p.attack)/.105,a=p.a,c=w.color,h=p.heavy
 const k=(1-b)*(stage.reduce?.31:1)*(stage.flash??1)*(stage.intensity??1)
 if(k<.005)return
 const {x,y,z}=out,d=recoil[w.id]?.size||.64
 const X=x+sin(a)*d,Z=z+cos(a)*d
 L.glow(x,y,z,d*(h?2.36:1.75),c,k*.82)
 L.line(x-.067*sin(a),y,z-.067*cos(a),X,y+.021,Z,d*(h?.54:.38),c,.89*k,2)
 if(q&&!stage.reduce){
   const phase=2*s.shots
   if((w.id==='arc'||w.id==='disc')&&k>.24){
    L.crescent(x,y,z,d*(.15+b),.1,c,k,a-tau*b,4.7,.04,.06,9)
   }
   if(w.id==='rail')L.line(x,y,z,x+sin(a)*1.88,y,z+cos(a)*1.88,.127,0xffecc8,k,1,.24)
   if(w.id==='bio')for(const sign of [-1,1])L.glow(X+sign*.09*cos(a),y,Z-sign*.09*sin(a),d*.48,c,k)
   for(let j=0;j<(w.id==='scatter'?5:3);j++){
    const u=j*2.39+phase,dx=cos(a)*cos(u)*d*.277,dz=-sin(a)*cos(u)*d*.277
    L.line(x,y,z,X+dx,y+sin(u)*.195,Z+dz,.085,c,k*.88,1,.6)
   }
   if((s.kit.boost||h)&&k>.35)L.sparks(x,y,z,d,iodine,b,4,true,a,2.218)
 }
}
// Friendly weapons differ in the shape of the energy they release. Hostile
// rounds keep their physical ground ring and bright core at every setting.
export function tracer(stage,v,q){
 const {x,z,r,color:c,weapon:id,vx,vz}=v,{s,radiance:L,reduce}=stage
 const t=s.t,f=stage.elevation(x,z)
 if(!v.friend||v.boomerang||v.orbit!==undefined)return false
 const speed=hypot(vx,vz)||1,ux=vx/speed,uz=vz/speed
 const gun=id&&v.owner===s.p
 const at=gun?start(v,stage):null
 const d=gun?(x-at.x)*ux+(z-at.z)*uz:8
 const base=gun?max(0,1-max(0,d)/4.3):0
 const y=mix(f+.917,gun?at.y:f+.917,base)
 const span=id==='scatter'?.927:id==='plasma'?1.23:id==='gravity'?1.11:id==='bio'?.691:1.57
 const weight=gun?max(0,min(1,d/span)):1
 const arc=id==='arc',flare=reduce?.62:1
 let X=x-ux*span,Z=z-uz*span,H=f+.901
 // Until the full tail fits, use the actual socket for its start. The
 // physical round underneath the device remains at its simulated position.
 if(gun&&d<span){
   X=at.x;Z=at.z;H=at.y
 }else if(gun&&d<5.9)H=mix(f+.91,at.y,max(0,1-(d-span)/4.3))
 if(gun&&d<0){
   L.glow(x,y,z,r*1.77,c,.33*flare)
   return true
 }
 if(id==='gravity'){
   const k=t*5
   stage.singularity(x,y,z,r)
   L.crescent(x,y,z,r*1.36,.175,c,.91,k,5.896,.61,.205,16)
   L.crescent(x,y,z,r*1.61,.14,c,.88,k+PI,4.11,-.54,-.27,14)
   L.glow(x,y,z,r*7,c,.55*flare)
   L.line(X,H,Z,x,y,z,r*1.7,c,.45,1,.23)
 }else if(v.burst||v.capsule){
   L.line(X,H,Z,x,y,z,1.9*r,c,.91,1,.43)
   L.glow(x,y,z,4.9*r,c,.87*flare)
   L.glow(x,y,z,2*r,0xfffcf1,.93,2*r,4)
   const d=v.capsule?.42:.83
   for(const k of [-1,1]){
     const dx=k*r*uz,dz=-k*r*ux
     L.line(x+dx-d*ux,y,z+dz-d*uz,x+dx+d*ux*.23,y,z+dz+d*uz*.23,.111,c,.947)
   }
 }else if(id==='bio'){
   const k=sin(t*16+z)*r
   L.line(X,H,Z,x,y,z,r*2,c,.85,1,.15)
   L.glow(x,y,z,r*5.16,c,.53*flare)
   L.glow(x,y,z,r*1.76,c,.96,r*1.84,4)
   if(q)for(const m of [-1,1])L.glow(x+m*uz*r*1.09-.172*ux,y+k*m,z-m*ux*r*1.09-.172*uz,r*.98,0xb8ff8d,.927,r,4)
 }else if(arc){
   const a=t*24
   L.line(X,H,Z,x,y,z,.225,c,.51)
   bolt(L,X,H,Z,x,y,z,r*.751,c,.97,a,4,reduce?.024:.154)
   L.glow(x,y,z,5.54*r,c,.72*flare)
   L.glow(x,y,z,1.886*r,0xf5ffff,.94,1.89*r,4)
 }else{
   const hot=id==='plasma'
   L.line(X,H,Z,x,y,z,r*(hot?2.48:v.pellet?1.175:1.635),c,v.pellet?.8:.89,1,.145)
   if(hot&&q)L.line(X,H,Z,x,y,z,r*4.18,0xff548c,.48*flare,1,.12)
   L.glow(x,y,z,r*(hot?7.34:v.pellet?2.86:5.043),c,(hot?.73:.51)*flare)
   L.line(x-ux*r*2.11,y,z-uz*r*2.11,x+ux*r,y,z+uz*r,1.47*r,hot?0xffead1:0xddfff4,.97,2)
   if(q&&gun&&!v.pellet&&!hot)L.line(x-ux*.34,y+.061,z-uz*.34,x+ux*r,y+.066,z+uz*r,.036,c,.674*weight)
 }
 return true
}
function bolt(L,x,y,z,X,Y,Z,d,c,alpha,t,count,flow){
 let a=x,b=y,f=z
 for(let k=1;k<=count;k++){
   const h=k/count,u=sin(h*PI)*flow
   const j=mix(x,X,h)+sin(t+k*9.41)*u
   const l=mix(y,Y,h)+sin(k*23.72+t*.9)*u
   const m=mix(z,Z,h)+cos(t*.7+k*7.9)*u
   L.line(a,b,f,j,l,m,d*3.4,c,alpha*.47)
   L.line(a,b,f,j,l,m,d*1.31,0xbbefff,alpha)
   a=j;b=l;f=m
 }
}
function droneSocket(s,v){
 let m=memories.get(v)
 if(!m){
   let best=Infinity,orbit=false
   for(const g of s.drones){
     const d=(g.x-v.x)**2+(g.z-v.z)**2
     if(d<best){best=d;orbit=g.orbit}
   }
   const a=Math.atan2(v.X-v.x,v.Z-v.z),d=orbit?.355:.452
   m={x:v.x+sin(a)*d,z:v.z+cos(a)*d,h:orbit?1.54:.876}
   memories.set(v,m)
 }
 return m
}
export function beamLight(stage,v,q){
 const {x,z,X,Z,r,color:c,ttl,time}=v,L=stage.radiance,s=stage.s
 let a=x,b=stage.elevation(x,z)+1.2,f=z
 const u=time/ttl,h=stage.elevation(X,Z)+.91
 const rail=s.weapon.id==='rail'&&c===s.weapon.color&&ttl===.24
 if(rail){
   const m=start(v,stage),socket=stage.mouth
   // The visible slide retracts over the first 100 ms. Bridge only that
   // short recoil. A turn or dash must leave the fired ray in world space.
   a=m.x;b=m.y;f=m.z
   if((socket.x-a)**2+(socket.y-b)**2+(socket.z-f)**2<.41**2&&u>.43){
     L.line(socket.x,socket.y,socket.z,a,b,f,.143,c,u,6)
     L.glow(socket.x,socket.y,socket.z,.42,c,u*(stage.reduce?.45:.76))
   }
   L.glow(a,b,f,.46,c,u*.64)
 }
 if(c===0x57ffe2&&r===.082){
   const mount=droneSocket(s,v)
   a=mount.x;b=stage.elevation(v.x,v.z)+mount.h;f=mount.z
   L.glow(a,b,f,.52,c,u*(stage.reduce?.36:.75))
 }
 const hot=stage.reduce?.57:1
 if(c===0x6abaff||c===0x88fff1||c===0x89ecff){
   const count=min(12,2+Math.ceil(hypot(a-X,f-Z)*1.62))
   bolt(L,a,b,f,X,h,Z,.085,c,u,stage.reduce?0:s.t*24,count,stage.reduce?.056:.177)
 }else{
   const d=r*(.16+.84*u)
   L.line(a,b,f,X,h,Z,max(.17,d*2.56),c,u*.515*hot)
   L.line(a,b,f,X,h,Z,max(.071,d),c,.97*u,rail?6:1)
   if(q||rail)L.line(a,b,f,X,h,Z,max(.063,d*.364),0xfffce4,u,rail?6:1)
   if(rail&&!stage.reduce&&q){
     const xz=hypot(X-a,Z-f)||1
     const ox=(Z-f)/xz,oz=-(X-a)/xz
     for(let j=0;j<min(16,xz*1.52);j++){
       const w=j/16,tau=sin(j*3.111+u*5.6)
       const xx=mix(a,X,w)+ox*r*tau,zz=mix(f,Z,w)+oz*r*tau
       L.line(xx,mix(b,h,w),zz,xx-oz*.54,mix(b,h,w)+r*.234,zz+ox*.54,.054,c,u*.8)
     }
   }
 }
 L.glow(X,h,Z,min(2.77,.67+r*5.7),c,u*.65*hot)
}

const amber=0xffc767,white=0xffe6ba
function material(s,x,z){
 let d=1.8,b
 for(const e of s.enemies){
  const k=(e.x-x)**2+(e.z-z)**2
  if(k<d){d=k;b=e}
 }
 if(!b)return s.sector===1?'ice':s.sector===2?'spore':'iron'
 if(b.frozen>s.t||b.type==='mirror')return 'ice'
 return mech.has(b.type)?'iron':'spore'
}
function burst(stage,v,y,b,q){
 const {x,z,color:c,r,kind}=v,L=stage.radiance,s=stage.s
 const small=kind==='spark',broken=kind==='shatter',crit=kind==='critical',large=kind==='blast'
 const k=v.material||material(s,x,z),frost=k==='ice'||broken&&c===0x99ecff
 const plate=k==='metal'||k==='plate'||k==='iron'||c===0xffc164,soft=!frost&&!plate
 const color=crit?0xffdb8b:v.material?c:frost?0xafe9ff:plate?iodine:small?0xff9d82:c
 const strength=(1-b)*(stage.reduce?.47:1)*(stage.flash??1),center=small?1.076:crit?1.36:.97
 const n=small?3+2*q:4+q*4
 L.glow(x,y+center,z,small?.79:min(3.2,r*1.53),color,strength*(crit?1.22:.73))
 if(crit){
   L.glow(x,y+center,z,1.24,color,strength,.118,4)
   L.glow(x,y+center,z,.166,color,strength,1.28,4)
 }
 if(!stage.reduce){
   L.sparks(x,y+center,z,max(.39,r*(small?.91:1.021)),color,b,n,plate&&!frost,v.a??0,v.material?(plate?2.16:3.74):tau)
   if(v.material==='plate'&&q)L.crescent(x,y+.9,z,.29+.57*b,.085,0xd3f7ff,strength,v.a-1.24,2.48,.14,.12,9)
   if(v.material==='spore'&&q)L.glow(x,y+.87+b*.66,z,.54+b,color,.41*strength,.67,5)
   if(large||broken)L.sparks(x,y+.34,z,r*.73,c,b,n,true,.28)
   if(q&&(soft||large)){
    for(let j=0;j<2+(q>1);j++){
     const a=j*2.39+z
     L.glow(x+sin(a)*.441*r*b,y+.55+b*(.81+j*.23),z+cos(a)*r*b*.392,(.48+b)*r,
      k==='spore'?0xa4eb68:soft?0xeca8af:steam,.43*strength,(.59+b)*r,5)
    }
   }
 }
 if(crit&&stage.reduce)L.sparks(x,y+.9,z,.91,color,b,4,false)
 if(!small&&(large||broken)&&q){
   const f=min(1.,b*1.17)
   for(let j=0;j<3;j++){
    const a=2.0944*j+x
    L.crescent(x,y+.163+f*.174,z,r*(.289+.681*f),r*(.09+.13*(1-b)),color,.82*strength,a,1.8,.031,.009,11)
   }
 }
}
// A ribbon is not a forecast. It appears only on the already committed
// animation event and shrinks inside the simulation's angular range.
function swipe(stage,v,y,b,q){
 const {x,z,r,color:c,arc:span=2.42,a=0}=v,L=stage.radiance,{p,weapon:w}=stage.s
 const dist=hypot(x-p.x,z-p.z),mine=(v.kind==='echo'||v.heavy!==undefined)&&dist<=3
 // The edge is anchored to the strike. The bright moving lip and the
 // fading perimeter share the hit radius and clip to the same arc.
 if(v.edge){
  const dir=v.reverse?-1:1,full=span>6,fade=(1-b)**1.35
  // armFlash has already sampled the animated blade socket. Anchor the
  // energy extension to it, but never let the contact leave the hit sector.
  const tip=stage.mouth,live=tip&&p.attack&&!p.dash&&!p.death&&stage.s.shots===v.shot
  const follow=live&&(full||p.attack>=p.atkDur*.416)
  const ray=follow?Math.atan2(tip.x-x,tip.z-z)-a:full?tau*b:dir*span*.5
  const signed=dir*Math.atan2(sin(ray),cos(ray))
  const lead=full?signed:min(span*.5,max(-span*.5,signed))
  const width=full?span*(1-b)*.326:max(.001,min(lead+span*.5,span*(1-b)*.65))
  const angle=a+dir*lead,heading=angle-dir*width*.5
  const level=y+.96+(v.reverse?1:-1)*.16*b
  L.crescent(x,level,z,r,.055,c,.53*fade,a,span,0,0,full?46:32)
  L.crescent(x,level,z,r,.38,c,.86*fade,heading,width,.079*dir,0,32)
  L.crescent(x,level+.012,z,r*.993,.079,0xf5ffff,fade,heading,width,.079*dir,0,30)
  L.crescent(x,level-.075,z,r*.82,.115,c,.53*fade,heading,width,.079*dir,0,25)
  if(follow&&!stage.reduce){
   const X=x+sin(angle)*r,Z=z+cos(angle)*r,Y=level+.079*dir*r*sin(angle-heading)
   L.line(tip.x,tip.y,tip.z,X,Y,Z,.058,c,.77*fade,1)
   if(q)L.glow(X,Y,Z,.78*fade,c,fade)
  }
  return
 }
 const hammer=mine&&w.id==='hammer',pair=mine&&w.id==='twins'
 const tilt=mine&&p.combo%2===0?-1:1,hot=stage.reduce?.61:1
 const d=(1-b)*hot,t=1-(1-b)**2
 const radius=r*(.793+.207*t),alpha=d*(v.kind==='echo'?.72:1)
 const start=.19+.81*min(1,.17+2.6*b),end=min(.79,max(0,(b-.44)*1.32))
 const arc=span*(start-end),heading=a+tilt*span*((start+end)*.5-.5)
 const height=y+(hammer?.24:.905)
 const slope=hammer?.016:tilt*(pair?.207:.138)
 L.crescent(x,height,z,radius,hammer?.337:r*(v.heavy?.354:.262),c,alpha,heading,arc,slope,0,25)
 L.crescent(x,height+.068,z,radius*.928,.077,c,alpha*.95,heading,arc,slope,0,23)
 if(pair||v.kind==='echo')L.crescent(x,y+1.049,z,radius*.848,.362,pair?0xddb0ff:0xffddaa,alpha,heading,arc*.89,-slope*.9,0,21)
 if(!stage.reduce&&q){
   const head=heading+tilt*(arc*.5-.051)
   const tipY=height+slope*radius*sin(head-heading)
   L.glow(x+radius*sin(head),tipY,z+radius*cos(head),.813,c,d)
   if(hammer)for(let k=0;k<6;k++){
     const u=heading+arc*(k-2.5)/6
     const m=x+sin(u)*radius*.85,n=z+cos(u)*radius*.85
     L.line(m,y+.12,n,m+sin(u)*.192,y+.14+.51*(1-b)*abs(sin(k)),n+cos(u)*.18,.108,c,d*.82,2)
   }
 }
}
export function eventLight(stage,v,t,q){
 const {kind,x,z,r,color:c,a=0}=v,L=stage.radiance,low=stage.reduce
 const b=max(0,min(1,1-v.time/v.ttl)),o=1-b,y=stage.elevation(x,z)
 // A restrained line still communicates the attack's footprint at zero
 // particle intensity. Rounds, hostile warnings and damage are separate.
 if(stage.intensity<.24&&(kind==='beam'||kind==='slash'||kind==='echo')){
   const old=L.envelope
   L.envelope=1
   if(kind==='beam')L.line(x,y+1,z,v.X,stage.elevation(v.X,v.Z)+.91,v.Z,.064,c,o*.76,1)
   else L.crescent(x,y+.55,z,r,.082,c,o*.78,a,v.arc||2.42,0,0,16)
   L.envelope=old
   return true
 }
 if(kind==='ribbon'){
  const d=.32*(1-.32*b)
  for(const k of [-1,1]){
    const h=x+cos(a)*d*k,l=z-sin(a)*d*k
    L.line(h-.66*sin(a),y+.509,l-.66*cos(a),h+.22*sin(a),y+.571,l+.22*cos(a),.21*o,c,o*(low?.49:1),1,.2)
  }
  if(!low&&q)L.glow(x,y+.64,z,.762*o,c,.54*o,1.531,5)
 }else if(kind==='beam'){
   beamLight(stage,v,q)
 }else if(kind==='slash'||kind==='echo'){
   swipe(stage,v,y,b,q)
 }else if(kind==='wave'){
   const release=c===0xffbc41&&r===6,loose=c===0x82e0ff&&r<1
   const D=r*(1-(1-b)**1.62)
   const count=release?8:4
   for(let j=0;j<count;j++){
    const a=j*tau/count+.45*(low?0:b)
    L.crescent(x,y+.137+b*(release?.78:.216),z,D,min(.53,D*.192),c,o*(release?.67:.813),a,tau/count-.051,0,0,q?11:7)
   }
   if(!low&&(release||loose||q>1))L.sparks(x,y+.434,z,min(3.22,r),c,b,release?16:6,true)
 }else burst(stage,v,y,b,q)
 return true
}

const gold=0xffb95c,silver=0xffefd7,jade=0x75eddb
// All ten resonance effects live at the existing player position, stay
// within the silhouette and immediate vicinity and never trace targets.
export function resonance(stage,s,y,q){
 const {p,role}=s,{x,z,a}=p,L=stage.radiance,low=stage.reduce
 const left=cos(a),back=-sin(a),aheadX=-back,aheadZ=left
 const phase=low?.2:s.t,age=(s.has('halo')?10:7)-p.res
 const power=(low?.67:.86+.056*sin(phase*3.11))*(s.warns?.length>5?.76:1)
 const pulse=low?0:1-min(1,age/.63)
 const flare=phase*2.19,open=low?0:Math.sin(Math.PI*min(1,age/.56))
 if(p.res<.25&&!low)L.glow(x,y+.67,z,1.12*min(1,p.res*5),gold,.47)
 if(!low&&pulse>0){
   // The release follows the real activation. Its trail dies before the
   // first quarter-second of the ability can cover the nearest attack.
   const h=1.05+(.7-pulse)*.81
   L.glow(x,y+h,z,1.21,gold,.46*pulse,3.54,5)
   for(let j=0;j<7+q*3;j++){
    const u=j*2.399+a,r=(1.03-pulse*.499)*(1+.22*sin(j))
    const dx=x+sin(u)*r,dz=z+cos(u)*r
    L.line(dx,y+.057,dz,dx+sin(u)*.065,y+.14+pulse*(.29+1.6*abs(cos(j*44))),dz+cos(u)*.065,.047,j%3?amber:silver,.73*pulse,1,.46)
   }
 }
 switch(role.id){
 case 'cryo':
   for(let j=0;j<6;j++){
    const u=j*PI/3+phase*.28,d=.94+open*.31,h=y+.33+.213*(j%2)
    const X=x+d*sin(u),Z=z+d*cos(u)
    L.line(X,h,Z,X+.17*sin(u),h+.45,Z+.17*cos(u),.092,0x88e9ff,power,5)
    L.crescent(x,h,z,d,.079,white,power,u,.524,0,0,6)
   }
   break
 case 'marrow':
   for(let j=0;j<5;j++){
    const u=j*tau/5+phase*.64,d=1+.14*sin(phase*3+j),h=y+.28+.43*open
    L.crescent(x,h,z,d,.139,0xbdf579,power,u,.94,.642,0,9)
    L.glow(x+sin(u)*d,h,z+cos(u)*d,.26,0xd4ff87,.62)
   }
   break
 case 'diver':
   for(let j=0;j<3;j++){
    const d=.79+((phase*.62+j/3)%1)*.84
    L.crescent(x,y+.22+.224*j,z,d,.132,j===1?gold:0x84e8ff,power,a,2.77,.079,0,16)
   }
   break
 case 'beacon':
   for(let j=0;j<3;j++){
    const u=j*tau/3+phase,d=1.09+.18*open,h=y+.67+.34*sin(phase*3+j)
    const X=x+sin(u)*d,Z=z+cos(u)*d
    L.line(X,h,Z,X,h+.43,Z,.098,0xffbbd0,power,5)
    L.glow(X,h+.43,Z,.42,0xff90b9,.54)
    L.crescent(x,h,z,d,.081,gold,power,u,1.52,0,0,10)
   }
   break
 case 'vanguard':
   for(const k of [-1,1]){
    const u=flare+a+(k<0?PI:0),d=1.044+.297*open
    const h=y+.48+.336*open
    L.crescent(x,h,z,d,.292+.29*open,gold,power,u,2.726,k*.422,0,18)
    L.crescent(x,h+.056,z,d*.906,.108,white,power,u+.158,2.193,k*.461,0,15)
    L.glow(x+sin(u)*d,h,z,.48,gold,.61)
   }
   break
 case 'sniper':
   for(const side of [-1,1]){
     const dx=side*left*(.89+.152*open),dz=side*back*(.89+.152*open)
     const X=x+dx,Z=z+dz
     L.line(X-aheadX*.853,y+.35,Z-aheadZ*.853,X+aheadX*1.163,y+.35,Z+aheadZ*1.163,.101,gold,power,6)
     const depth=.78+open*.52
     L.line(X,y+.38,Z,X-aheadX*depth,y+1.12*depth,Z-aheadZ*depth,.128,0x87ceff,.94*power,6)
     L.line(X,y+.38,Z,X+aheadX*.337,y+.53,Z+aheadZ*.337,.158,silver,power)
     L.glow(X+aheadX*.337,y+.53,Z+aheadZ*.337,.291,0xc3ebff,.69)
     L.crescent(x,y+.46,z,.798,.123,amber,power,a+side*PI/2,1.348,.22*side,0,12)
     for(let k=0;k<3;k++){
      const d=(k-1)*.172
      L.line(X+aheadX*d-.07*dx,y+.325,Z+aheadZ*d-.07*dz,X+aheadX*d+.18*dx,y+.325,Z+aheadZ*d+.18*dz,.065,silver,power)
     }
   }
   break
 case 'titan':
   for(let j=0;j<6;j++){
    const u=tau*j/6+a+.22
    const radius=1.047+.124*open,dx=x+sin(u)*radius,dz=z+cos(u)*radius
    const X=x+sin(u+PI/3)*radius,Z=z+cos(u+PI/3)*radius
    const h=.396+.16*(1+sin(phase*2))+.493*open
    L.line(dx,y+.14,dz,X,y+.14,Z,.155,gold,power,6)
    L.line(dx,y+h,dz,X,y+h,Z,.104,white,power*.84,6)
    L.line(dx,y+.08,dz,dx,y+h+.129,dz,.163,0xff8844,power,6)
   }
   break
 case 'ghost':
   for(const side of [-1,1]){
    const u=side*1.911+a+.21*sin(phase*3)
    const k=sin(flare)*.16
    const d=1.079+.169*open
    L.crescent(x,y+.922,z,d,.414,0xc075ff,power,u,1.86,side*(.46+k),0,16)
    L.crescent(x,y+.85,z,d+.126,.149,gold,power*.85,u+.17,1.82,side*.47,.03,16)
    L.crescent(x,y+1.08,z,d*.899,.183,0xe6b3ff,.857*power,u-.121,1.427,side*.58,.03,16)
   }
   break
 case 'engineer':
   for(let j=0;j<4;j++){
    const u=flare+j*PI/2
    const h=.751+.146*sin(phase*2+j*3)
    const d=.994+.24*open,X=x+d*sin(u),Z=z+d*cos(u)
    L.crescent(x,y+h,z,d,.167,amber,power,u-.515,.871,.093,0,8)
    L.line(X,y+h-.235,Z,X,y+h+.235,Z,.261,gold,power,2)
    L.glow(X,y+h,Z,.583,silver,.62)
    for(const k of [-1,1]){
     const xa=X+k*.149*cos(u),za=Z-k*.149*sin(u)
     L.line(xa,y+h-.163,za,xa,y+h+.19,za,.106,amber,power*.9,6)
    }
   }
   break
 case 'conduit':
   for(let j=0;j<3;j++){
    const u=j*2.0944+phase*1.614,h=.66+.291*sin(phase*4+j*2.092)
    const d=1.081+.261*open,X=x+d*sin(u),Z=z+d*cos(u)
    const m=x+d*sin(u+2.0944),n=z+d*cos(u+2.0944)
    bolt(L,X,y+h,Z,m,y+.383,n,.072,j%2?gold:jade,power,u,5,low?.041:.146)
    L.glow(X,y+h,Z,.336,0xffd498,power,.396,4)
    L.glow(X,y+h,Z,.63,jade,power*.492)
    bolt(L,X,y+h,Z,x,y+1.22,z,.042,jade,power*.71,u,4,low?.02:.095)
   }
   break
 }
 if(q&&!low&&s.warns.length<3)for(let k=0;k<5;k++){
  const h=(phase*.872+k*.571)%1,zeta=flare*.4+k*2.17
  const dx=x+.71*sin(zeta),dz=z+.71*cos(zeta)
  L.line(dx,y+h*1.44,dz,dx,y+h*1.44+.096,dz,.054,amber,sin(PI*h)*.84,2)
 }
}
const bossColours=[0xffaa61,0x88deff,0xfb87ae,0xff7c39,0xd69bff]
// Mechanical, glacial, organic, thermal and optical signatures. No gameplay
// object is created. The warning pass is always drawn above these traces.
export function entrance(stage,s,reveal,q){
 const L=stage.radiance,i=s.sector,c=bossColours[i],low=stage.reduce
 const e=s.enemies.find(v=>v.boss)||s.spawns[0],end=s.climax
 if(!e&&!end)return
 const x=(end||e).x,z=(end||e).z,alt=stage.elevation(x,z)
 if(end){
   const f=min(1,(s.t-end.at)/1.69),exit=1-f
   if(low||f>=1)return
   const D=.63+2.44*exit*exit
   for(let j=0;j<5+i;j++){
     const a=j*tau/(5+i)+f*(i%2?-.89:.78)
     const dx=x+sin(a)*D,dz=z+cos(a)*D
     const h=alt+.21+f*2.21
     L.crescent(dx,h,dz,D*.33,.146,c,exit*.69,a,3.091,.414,-.091,9)
     if(q)L.line(dx,h,dz,dx-.286*sin(a),h+.61,dz-.286*cos(a),.073,c,.89*exit,2)
   }
   if(q)L.glow(x,alt+1.074+f,z,3.316,c,.57*exit,3.73,5)
   return
 }
 if(low)return
 const phase=e.phaseTime==null?5:e.age-e.phaseTime
 // A short phase accent gives way immediately to a queued hit.
 if(phase<.662&&!s.warns.length){
   const amp=max(0,1-phase/.662)
   for(let j=0;j<4;j++)L.crescent(x,alt+.47+.52*amp,z,1.43+.75*amp,.213,c,amp,j*1.571+phase,1.217,.27,0,12)
 }
 if(!reveal)return
 const t=s.t,v=min(1,t/.85),k=reveal*Math.max(.2,1-s.warns.length*.47),h=alt+.156
 const radius=1.956+(1-v)*.489
 const N=[8,6,5,10,7][i],slope=[.033,.136,.152,0,.238][i]
 for(let j=0;j<N;j++){
   const a=j*tau/N+((i===4||i===1)?t*.74:.36)
   L.crescent(x,h+.064,z,radius,.179,c,k*.95,a,tau/N*.78,slope,0,9)
   const dx=x+sin(a)*radius,dz=z+cos(a)*radius
   const y=h+(.37+abs(sin(t+j*2.309))*2.36)*k
   if(i===0){
    L.line(dx,h,dz,dx,y,dz,.091,j%2?c:white,k*.84)
    L.line(dx,y,dz,dx-.25*sin(a),y,dz-.25*cos(a),.074,c,k*.82)
   }else if(i===1){
    L.line(dx,h,dz,dx+.12*sin(a),y+.32,dz+.12*cos(a),.278,c,k*.96,2)
    L.glow(dx,y,dz,.49,c,.45*k)
   }else if(i===2){
    L.crescent(dx,h+.31,dz,.357,.24,c,k,a-t*.63,4.775,1.552,.514,12)
   }else if(i===3){
    L.line(dx,h,dz,dx,y,dz,.23,j%3?c:white,k*.81,1,1.45)
    L.glow(dx,h,dz,.98,c,k*.41,1.68,5)
   }else{
    L.line(dx-.091,h,dz,dx+.291,y+.181,dz,.079,c,k*.87)
    L.line(dx+.061,y,dz,dx-.193,y+.45,dz-.07,.181,white,k,2)
   }
 }
}

