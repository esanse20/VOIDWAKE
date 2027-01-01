// A paired sliding lock with a telescoping throat. Each moving half owns
// half the locking dog. The whole throat stays behind the northern stop.
import * as T from '../vendor/three.module.min.js'
import {kit} from './deckKit.js'
import {frame,shade,sides,ink,seal,graphite,steel,nickel,copper,bronze,teal,honey,ivory,pivot} from './stationHull.js'
const {cos,sin,PI}=Math

function throat(F,p){
 const {B,box,face}=F
 const section=(z,r,dy)=>[
  [-1.57,.013],[-1.843,.37],[-1.843,2.597],[-1.386,3.126],
  [1.386,3.126],[1.843,2.597],[1.843,.37],[1.57,.013]
 ].map(([x,y])=>F.p(r*x,y*r+dy,z))
 let edge=section(-.152,1,0)
 for(let n=0;n<4;n++){
  const z=-.152-n*.816,R=1-.069*(n+1),y=-(n+1)*.177
  const stop=section(z-.648,R,y),brace=section(z-.816,R+.022,y)
  for(let k=0;k<8;k++){
   const j=(k+1)%8
   B.quad(k===7?graphite:n%2?seal:ink,edge[k],edge[j],stop[j],stop[k])
   B.quad(n%2?p.body:steel,stop[k],stop[j],brace[j],brace[k])
  }
  box(n%2?steel:bronze,0,y+.016,z-.657,2.95*R,.077,.156)
  for(const q of sides){
   box(n===3?graphite:teal,q*1.717*R,y+.546,z-.656,.119,.544,.082)
   box(copper,q*1.152*R,y+.043,z-.679,.11,.056,.129)
  }
  edge=brace
 }
 box(ink,0,.717,-3.499,3.178,3.051,.212)
 // Reinforcement ribs continue below the visible sill, on the outside.
 for(const q of sides){
  box(graphite,q*1.945,-.994,-1.785,.52,.684,4.32)
  F.path(bronze,[[q*2.712,-.441,-.541],[q*2.364,-1.37,-.972],[q*1.825,-1.919,-1.992],[q*1.825,-1.93,-3.725]],.152)
 }
}
function leaf(ctx,x,y,z,q,p){
 const g=new T.Group()
 g.name=q<0?'Шлюз • левая створка':'Шлюз • правая створка'
 g.position.set(x,y,z);ctx.stat.add(g)
 const b=kit(g),F=frame(b),{plate,box,face,rim}=F
 const shape=pts=>pts.map(([u,v])=>[q*u,v])
 face(seal,shape([[.014,.042],[1.841,.042],[1.989,.383],[1.989,2.923],[1.488,3.329],[.014,3.329]]),.016,.266,ink)
 face(p.body,shape([[.138,.118],[1.616,.118],[1.847,.417],[1.847,2.602],[1.315,3.181],[.138,3.181]]),.179,.127,graphite)
 for(const line of [
   [[.208,.219],[1.517,.219],[1.737,.472],[1.737,1.043],[.879,1.045],[.208,.727]],
   [[.213,2.226],[.863,1.971],[1.742,1.971],[1.742,2.504],[1.264,3.092],[.21,3.092]]
 ]){
  face(p.rim,shape(line),.261,.113,p.pale)
 }
 box(copper,.068*q,1.62,.175,.094,3.122,.096)
 box(graphite,q*1.426,1.516,.286,.591,.703,.129)
 for(let k=-1;k<=1;k++)box(steel,q*1.426,1.525+k*.159,.364,.416,.068,.071)
 box(p.mark,q*.943,2.52,.328,.913,.172,.037)
 box(ink,q*.726,2.672,.343,.468,.084,.052)
 for(let k=0;k<4;k++)box(k===0?ivory:steel,q*(.747+k*.176),.593,.337,.109,.258,.066,.213)
 // A split round dog stays attached to its own leaf as the opening grows.
 const a=q<0?PI/2:-PI/2
 rim(graphite,0,1.526,.326,.943,.812,.166,a+.032,PI-.064,12,true,seal)
 rim(nickel,0,1.526,.419,.826,.073,.052,a+.061,PI-.122,12,true,steel)
 rim(ink,0,1.526,.428,.713,.129,.072,a+.081,PI-.162,12,true)
 rim(honey,0,1.526,.474,.669,.054,0,a+.233,PI-.466,11,true)
 rim(copper,0,1.526,.432,.479,.33,.083,a+.076,PI-.152,8,true,bronze)
 for(let k=0;k<3;k++){
  const t=a+(.5+k)*PI/3
  F.axle(ink,.882*cos(t),1.526+.882*sin(t),.447,.066,.054,.062,6)
 }
 plate(seal,q*.186,1.526,.496,.217,.553,.097,.039,steel,.033)
 box(ivory,q*.168,1.526,.549,.059,.342,.033)
 const surface=b.finish(ctx.pilot)
 let u=0
 ctx.animated.push((t,pilot,dt)=>{
  u+=((ctx.s.complete||ctx.s.leaving?1:0)-u)*(1-Math.exp(-5.4*dt))
  g.position.x=x+q*1.52*u
  surface.userData.stationPower.value=.93-.38*u
 })
}
export function lock(ctx,B,location){
 const {s,i}=ctx,w=s.world,p=shade[i]
 const {x,y,z,arrows=!!w}=location??{x:w.exit.x,y:w.exit.y,z:w.exit.z-w.size*.5-.891}
 B.zone(x,z)
 const F=frame(B,x,y,z),{box,plate,face,path}=F
 throat(F,p)
 box(graphite,0,-.254,.39,5.973,.488,1.024)
 box(steel,0,-.032,.657,4.049,.085,.455)
 for(let k=-7;k<=7;k++)box(k%3?ink:copper,k*.227,.025,.66,.114,0,.328,.359)
 for(const q of sides){
  leaf(ctx,x,y,z,q,p)
  const X=q*2.421
  box(graphite,X,1.514,-.237,1.154,3.746,1.223)
  const shield=[[1.806,.161],[2.217,-.119],[2.991,-.119],[2.991,2.78],[2.457,3.614],[2.084,3.559],[1.806,3.148]]
  face(seal,shield.map(([a,b])=>[q*a,b]),.453,.446,steel)
  plate(p.pale,X,1.911,.639,.707,2.327,.168,.135,p.rim,.057)
  plate(ink,X,1.854,.714,.392,1.595,.142,.077,steel,.027)
  box(teal,X,1.949,.789,.088,1.027,.058)
  box(copper,X,.501,.54,1.028,.727,.368)
  plate(graphite,X,.583,.717,.767,.668,.136,.092,steel,.046)
  pivot(F,X,.581,.806,.263,steel,copper)
  for(let j=0;j<3;j++)box(j===1?honey:nickel,X+q*.117*(j-1),2.851,.74,.064,.148,.037)
  path(copper,[[q*1.921,3.414,-.219],[q*2.768,3.339,-.267],[q*3.018,2.623,-.294],[q*3.028,.835,-.215],[q*2.697,-.427,-.265]],.122)
  box(steel,q*2.929,2.296,-.265,.493,.244,.63)
  box(steel,q*2.929,.943,-.265,.493,.244,.63)
  if(arrows)for(let j=0;j<3;j++)box(j===0?p.rim:honey,q*.276,.036,4.047+j*.269,.694,0,.075,-q*.531)
 }
 face(graphite,[[-2.94,3.064],[-2.593,3.613],[-1.969,3.99],[1.969,3.99],[2.593,3.613],[2.94,3.064]],-.015,1.187,steel)
 plate(p.body,0,3.599,.537,4.246,.716,.271,.217,nickel,.073)
 plate(ink,0,3.656,.698,3.687,.347,.112,.09,steel,.021)
 for(let q of sides){
  box(ivory,q*1.154,3.652,.759,.92,.074,.032)
  box(copper,q*1.764,3.943,.037,.226,.183,.997)
  box(p.pale,q*1.016,4.042,-.067,1.277,.129,.83)
 }
 for(let k=-2;k<=2;k++)box(k%2?p.mark:honey,k*.141,3.65,.763,.082,.182,.041)
 ctx.glow(x,y+3.696,z+.842,0xffac68,3.14)
}
