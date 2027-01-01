// Irregular ice, fractured basalt, ribs, folded leaves and flexible feed lines.
// The same profiles recur on a column, on a balcony and deep in the shaft.
import {coat} from './stationFinish.js'
import {tau,ink,copper,nickel} from './stationHull.js'
const {cos,sin,PI}=Math
export const blue=[
 coat(0x163754,.38,.28),coat(0x255473,.26,.23),coat(0x447fa5,.28,.14),
 coat(0x53a4c1,.19,.09),coat(0x85cadd,.22,.07),coat(0xc8e5e2,.43,.09)
]
export const violet=[
 coat(0x100f20,.51,.34),coat(0x211c36,.21,.56),coat(0x382746,.24,.42),
 coat(0x60456c,.28,.37),coat(0x886897,.29,.26),coat(0xe4be9e,.34,.47)
]
export const vine=coat(0x372039,.61,.09),bark=coat(0x67364a,.54,.06),vein=coat(0xb05d6a,.41,.13)
export const leaf=coat(0x1e615e,.51,.11),mint=coat(0x63b796,.41,.09),pine=coat(0x123b39,.57,.11)
export const bloom=coat(0x904060,.47,.08),pearl=coat(0xe9909c,.34,.17),spore=coat(0xffaf91,.26,.07,.45)
export const polar=(x,y,z,a,r)=>[x+r*sin(a),y,z+r*cos(a)]

// A cleft goes across the grain instead of merely shrinking a cone. The far
// slope catches reflected light and the near slope exposes the dark volume.
export function shard(B,x,y,z,h,r,leanX=0,leanZ=0,spin=0,rock=blue,n=5){
 const low=[],waist=[],high=[]
 const tip=[x+leanX,y+h,z+leanZ]
 for(let j=0;j<n;j++){
  const a=spin+j*tau/n,rad=r*(.89+.14*cos(a*3+spin))
  const pt=(t,s,d)=>[x+leanX*t+sin(a+d)*rad*s,y+t*h,z+leanZ*t+cos(a+d)*rad*s]
  low.push(pt(0,.84,0))
  waist.push(pt(.35+.12*sin(2*a),1,.033))
  high.push(pt(.71+.17*cos(a+spin),.7+.17*sin(a),.21))
 }
 for(let j=0;j<n;j++){
  const k=(j+1)%n,mark=(j+Math.abs(Math.floor(spin*3)))%4
  B.quad(rock[mark%2],low[j],low[k],waist[k],waist[j])
  B.tri(rock[1+mark%3],waist[j],waist[k],high[j])
  B.tri(rock[2+mark%3],waist[k],high[k],high[j])
  B.tri(rock[2+mark],high[j],high[k],tip)
  if(j===0||j===3){
   const b=waist[j],q=high[j]
   const near=[q[0]+r*.075*cos(spin),q[1]-.02*h,q[2]+r*.1]
   B.tri(rock[5],b,q,near)
   B.tri(rock[4],near,q,tip)
  }
 }
}
// A double-curved corolla, with a folded crest and a return underneath.
// Breathing is performed on the joint root, never by deforming a bitmap.
export function leaflet(B,x,y,z,a,len,h,w,top=leaf,under=pine,tip=mint,bend=.38){
 let old
 for(let j=0;j<=4;j++){
  const t=j/4,f=sin(t*PI),A=a+bend*t,L=t*len,Y=y+t*h+f*.23*len
  const p=(u,v)=>[x+L*sin(A)+u*cos(A),Y+v,z+L*cos(A)-u*sin(A)]
  const W=(f+.021)*w
  const next=[p(-W,.07*W),p(0,-.21*W),p(W,.24*W),p(0,-.43*W)]
  if(old){
   for(let m=0;m<4;m++){
    const k=(m+1)%4
    B.quad(m<2?(j===4?tip:top):under,old[m],old[k],next[k],next[m])
   }
  }
  old=next
 }
}
// The faceted housing follows a profile with no caps between adjacent tiers.
export function sac(B,x,y,z,r,h,skin,shade,n=8){
 const rows=[[.02,.16],[.21,.82],[.61,1],[.85,.78],[.98,.19]]
 let last
 for(const [t,R] of rows){
  const ring=[]
  for(let j=0;j<n;j++){
   const a=tau*j/n+t*.27
   ring.push([x+r*R*sin(a),y+h*t,z+r*R*.83*cos(a)])
  }
  if(last)for(let j=0;j<n;j++){
   const k=(j+1)%n
   B.quad(j%3===0?shade:skin,last[j],last[k],ring[k],ring[j])
  }
  if(t===.98)for(let j=2;j<n;j++)B.tri(skin,ring[0],ring[j-1],ring[j])
  last=ring
 }
}

export function loom(B,x,y,z,h,r,start,c=vine){
 const ribs=[]
 for(let j=0;j<5;j++){
  const t=j*.25,a=start+1.18*t
  ribs.push([...polar(x,y+h*t,z,a,r*(.61+.28*sin(PI*t))),1.16-.37*t])
 }
 B.path(c,ribs,r*.15,6)
 const small=ribs.map(([u,v,d,k])=>[u+.052,v-.033,d+.076,k])
 B.path(c===vine?vein:mint,small,r*.048,4)
}

export function scar(B,x,y,z,r,h,a){
 const broken=polar(x,y+h*.61,z,a,r*.98)
 const begin=polar(x,y+.28*h,z,a-.69,r*.77)
 B.path(ink,[begin,polar(x,y+.68*h,z,a-.52,r),broken],r*.073,5)
 B.rod(copper,broken,polar(x,y+.57*h,z,a+.31,r),r*.055,r*.041,5)
 B.rod(nickel,broken,polar(x,y+.81*h,z,a+.16,r),r*.045,r*.019,4)
}
