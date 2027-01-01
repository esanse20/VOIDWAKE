// Fabrication profiles for pressure doors, equipment racks and deck supports.
// Work in a local right / up / front basis. A sloping tile always passes its
// original gradients: crosspieces do not introduce new steps or collision.
import {coat} from './stationFinish.js'
import {light} from './deckKit.js'

const {sin,cos,min,PI}=Math
export const tau=PI*2,sides=[-1,1]
export const ink=coat(0x080e17,.81,.08),seal=coat(0x111823,.75,.1),graphite=coat(0x1b2a35,.52,.49)
export const steel=coat(0x546a79,.39,.61),nickel=coat(0xa6b6b9,.32,.52),bone=coat(0xd0d2bd,.43,.18)
export const copper=coat(0xb66a3d,.36,.56),bronze=coat(0x84472d,.51,.44),rust=coat(0x733727,.76,.31)
export const glass=coat(0x122931,.17,.4),soft=coat(0x6aaca7,.27,.12,.19),dull=coat(0x57443d,.76,.25)
export const teal=light(0x77f1d8),honey=light(0xffa54a),ivory=light(0xffe6b5),ice=light(0x89d7ff)
export const shade=[
 {body:coat(0x324d59,.48,.36),pale:coat(0x91aaa5,.34,.22),mark:coat(0x33777b,.38,.38),rim:bone},
 {body:coat(0x365679,.40,.43),pale:coat(0x96bfd2,.32,.24),mark:coat(0x4c97b2,.23,.13),rim:coat(0xc8e3e5,.29,.12)},
 {body:coat(0x38283d,.67,.15),pale:coat(0x9f8275,.45,.18),mark:coat(0x396c68,.38,.14),rim:coat(0xe4b8a8,.32,.09)},
 {body:coat(0x59423c,.66,.42),pale:coat(0xc07643,.47,.47),mark:coat(0xa14e2e,.61,.41),rim:coat(0xf1ba71,.51,.29)},
 {body:coat(0x332940,.37,.31),pale:coat(0xb79976,.36,.49),mark:coat(0x6b507c,.23,.33),rim:coat(0xe5cfad,.29,.34)}
]
export function chamfer(w,h,r=min(w,h)*.15){
 const x=w*.5,y=h*.5,f=min(x*.98,y*.98,r)
 if(f<=0)return [[-x,-y],[x,-y],[x,y],[-x,y]]
 return [[-x+f,-y],[x-f,-y],[x,-y+f],[x,y-f],[x-f,y],[-x+f,y],[-x,y-f],[-x,-y+f]]
}
function sheet(B,paint,points){
 for(let j=2;j<points.length;j++)B.tri(paint,points[0],points[j-1],points[j])
}
function wrap(B,paint,a,b,closed=true){
 const n=a.length
 for(let j=0;j<(closed?n:n-1);j++){
  const k=(j+1)%n
  B.quad(paint,a[j],a[k],b[k],b[j])
 }
}
export function frame(B,x=0,y=0,z=0,a=0,gx=0,gz=0){
 const X=cos(a),Z=sin(a)
 function p(u,v,d){
  const dx=X*u+Z*d,dz=X*d-Z*u
  return [x+dx,y+v+dx*gx+dz*gz,z+dz]
 }
 function box(c,u,v,d,w,h,b,turn=0){B.box(c,...p(u,v,d),w,h,b,a+turn,gx,gz)}
 function path(c,pts,r,n=5){
  B.path(c,pts.map(([u,v,d,k])=>{
   const pt=p(u,v,d)
   if(k!==undefined)pt.push(k)
   return pt
  }),r,n)
 }
 function rod(c,A,D,r,R=r,n=6,s=0){B.rod(c,p(...A),p(...D),r,R,n,s)}
 // Convex sections only. The side material also becomes the folded return
 // under the machine. Back panels can be hidden against another solid.
 function press(c,profile,at,depth,side=c,back=true){
  const front=profile.map(([u,v])=>at(u,v,depth*.5))
  sheet(B,c,front)
  if(depth<=0)return
  const rear=profile.map(([u,v])=>at(u,v,-depth*.5))
  wrap(B,side,rear,front)
  if(back)sheet(B,side,rear.reverse())
 }
 function face(c,profile,d,b,side=c,back=true){
  press(c,profile,(u,v,t)=>p(u,v,d+t),b,side,back)
 }
 function cheek(c,profile,u,w,side=c,back=true){
  press(c,profile,(d,v,t)=>p(u+t,v,d),w,side,back)
 }
 // A milled front bevel is cut into the same profile as the outside wall.
 // No coplanar decals. The smallest version uses one eight-sided lamination.
 function plate(c,u,v,d,w,h,b,r,edge=c,bevel=0,top=false){
  const f=min(bevel,w*.21,h*.21,b*.89)
  const at=top?(s,t,e)=>p(u+s,v+e,d-t):(s,t,e)=>p(u+s,v+t,d+e)
  const profile=chamfer(w,h,r)
  if(f<=0){press(c,profile,at,b,edge,b>0);return}
  const back=profile.map(([s,t])=>at(s,t,-b*.5))
  const lip=profile.map(([s,t])=>at(s,t,b*.5-f))
  const inner=chamfer(w-f*2,h-f*2,r===0?0:Math.max(.002,(r??min(w,h)*.15)-f*.58))
  const front=inner.map(([s,t])=>at(s,t,b*.5))
  sheet(B,c,front);wrap(B,edge,lip,front)
  wrap(B,c,back,lip);sheet(B,c,back.reverse())
 }
 function lid(c,u,v,d,w,h,b,r,edge=c,bevel=0){plate(c,u,v,d,w,b,h,r,edge,bevel,true)}
 function axle(c,u,v,d,r,h,R=r,n=8){
  B.rod(c,p(u,v,d-h/2),p(u,v,d+h/2),r,R,n,PI/n)
 }
 function stem(c,u,v,d,r,h,R=r,n=8){
  B.rod(c,p(u,v-h/2,d),p(u,v+h/2,d),r,R,n,PI/n)
 }
 // Turned sections share their shoulder. Each row terminates the band of
 // the given material. A zero radius closes an end without an interior cap.
 function turn(u,v,d,rows,n=12,spin=PI/n,front=false){
  let previous,prevRadius
  for(const [h,r,c] of rows){
   const pts=[]
   for(let j=0;j<n;j++){
    const t=tau*j/n+spin,U=u+r*cos(t),V=r*sin(t)
    pts.push(front?p(U,v+V,d+h):p(U,v+h,d-V))
   }
   if(previous){
    if(!r||!prevRadius){
     const ring=r?pts:previous,center=r?previous[0]:pts[0]
     for(let j=0;j<n;j++)B.tri(c,center,ring[j],ring[(j+1)%n])
    }else wrap(B,c,previous,pts)
   }
   previous=pts;prevRadius=r
  }
 }
 // Recessed arc, optionally a solid annulus or a wall-mounted segment.
 function rim(c,u,v,d,r,w,b=0,start=0,len=tau,n=Math.ceil(len*4),front=false,side=c){
  const plus=b*.5
  const pt=(t,r,b)=>{
   const U=u+r*cos(t),V=r*sin(t)
   return front?p(U,v+V,d+b):p(U,v+b,d-V)
  }
  let A=pt(start,r,plus),C=pt(start,r-w,plus)
  let a,bottom
  if(b>0){
   a=pt(start,r,-plus);bottom=pt(start,r-w,-plus)
   if(len<tau-.001)B.quad(side,a,A,C,bottom)
  }
  for(let j=1;j<=n;j++){
   const t=start+len*j/n,D=pt(t,r,plus),E=pt(t,r-w,plus)
   B.quad(c,A,D,E,C)
   if(b>0){
    const l=pt(t,r,-plus),m=pt(t,r-w,-plus)
    B.quad(side,a,l,D,A);B.quad(side,C,E,m,bottom)
    B.quad(side,bottom,m,l,a)
    if(len<tau-.001&&j===n)B.quad(side,D,l,m,E)
    a=l;bottom=m
   }
   A=D;C=E
  }
 }
 return {B,p,box,plate,lid,press,face,cheek,rod,path,axle,stem,turn,rim}
}

export function pivot(F,x,y,z,r,body=steel,pin=copper){
 F.turn(x,y,z,[[0,r],[.09*r,r*1.03,seal],[.28*r,r,body],[.39*r,.82*r,nickel],
  [.4*r,.59*r,body],[.42*r,.54*r,seal],[.49*r,.36*r,pin],[.49*r,0,pin]],8,PI/8,true)
}
export function joint(F,x,y,z,r){
 F.axle(ink,x,y,z,r,.07,r,8)
 F.axle(copper,x,y,z+.046,r*.67,.049,r*.58,6)
}
// A slotted repair panel, with a disabled relay at one end.
export function vents(F,x,y,z,w,h,n,off=false){
 const step=h/n
 F.plate(ink,x,y,z,w,h,.064,min(w,h)*.09,graphite)
 for(let j=0;j<n;j++){
  const cy=y+h*.5-step*(j+.5)
  if(off&&j===1){F.box(rust,x-w*.16,cy,z+.049,w*.49,step*.42,.084);continue}
  F.box(j===0?nickel:steel,x,cy,z+.042,w*.77,step*.38,.077)
 }
}
export function carrier(F,x,y,z,w,h,d,c,tag){
 const {lid,plate,box}=F
 lid(ink,x,y+h*.45,z,w,h*.88,d,.16,steel)
 lid(c,x,y+h*.49,z,w*.98,h*.73,d*1.02,.16,nickel,.043)
 lid(graphite,x,y+h*.946,z,w*1.016,h*.129,d*1.045,.16,steel,.033)
 lid(c,x,y+h*1.011,z,w*.78,.045,d*.68,.12,nickel,.022)
 for(const q of sides){
  const X=x+q*w*.324
  box(steel,X,y+h*.5,z,w*.089,h*.96,d*1.076)
  box(nickel,X,y+h*1.022,z,w*.079,.053,d*1.063)
  plate(ink,X,y+h*.63,z+d*.52,w*.123,h*.26,.093,.027,steel,.02)
  box(copper,X,y+h*.69,z+d*.57,w*.078,h*.061,.05)
 }
 plate(seal,x,y+h*.49,z+d*.52,w*.453,h*.43,.069,.056,steel,.018)
 box(tag,x,y+h*.529,z+d*.559,w*.281,h*.059,.044)
 box(steel,x,y+h*.412,z+d*.547,w*.294,h*.054,.063)
 box(dull,x,y+h*1.047,z,w*.34,.037,d*.19)
}
