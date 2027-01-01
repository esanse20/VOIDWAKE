// Equipment shares the established deck materials and instancing pass.
// Only this module owns the presentation. Every cue reads encounter state.
import {roomOf} from './compartments.js'
import * as T from '../vendor/three.module.min.js'
import {copies} from './stationStage.js'
import {frame,shade,sides,tau,ink,seal,graphite,steel,nickel,bone,copper,bronze,rust,glass,teal,honey,ivory,ice} from './stationHull.js'
import {light} from './deckKit.js'

const {min,max,abs,cos,sin,PI}=Math
const alarm=light(0xff6633)
function pedestal(F,p){
 F.turn(0,0,0,[[.012,.62],[.067,.667,seal],[.133,.622,p.body],[.158,.568,nickel],
  [.181,.512,graphite],[.255,.421,steel],[.275,.417,seal],[.278,0,ink]],12)
 for(const i of sides){
  F.lid(p.mark,i*.466,.18,0,.224,.24,.591,.065,steel,.025)
  F.lid(nickel,i*.462,.305,0,.139,.023,.376,.032,seal)
  for(const z of sides)F.stem(ink,i*.466,.328,z*.094,.043,.046)
 }
}
function winding(F){
 F.turn(0,0,0,[[0,.337],[.138,.32,steel],[.21,.244,glass],[1.045,.244,ice],[1.155,.336,glass],
  [1.223,.341,copper],[1.25,.305,nickel],[1.251,.225,seal],[1.28,.182,teal],[1.281,0,glass]])
 for(let j=0;j<6;j++){
  const y=.223+j*.144
  F.rim(copper,0,y,0,.357,.132,.093,.22,5.84,16,false,bronze)
  F.box(ivory,0,y,.248,.085,.098,.103)
 }
 for(const i of sides){
  F.stem(steel,.415*i,.562,0,.065,1.103,.049)
  F.path(copper,[[i*.415,1.02,0],[i*.414,1.177,0],[i*.223,1.203,0]],.045)
 }
}
function socket(F,p,grid){
 const c=grid?ice:honey
 F.lid(graphite,0,.145,0,.751,.314,.601,.08,steel,.034)
 F.plate(p.pale,0,.469,0,.839,.672,.525,.124,nickel,.041)
 F.plate(ink,0,.483,.267,.681,.502,.065,.066,steel,.012)
 if(grid){
  F.face(c,[[.062,.697],[-.213,.455],[.115,.455]],.303,.035)
  F.face(c,[[-.062,.263],[-.115,.513],[.213,.513]],.303,.035)
 }else{
  F.plate(c,0,.48,.316,.445,.255,.033,.031,bronze)
  F.box(c,.252,.48,.316,.066,.096,.043)
  for(const i of sides)F.box(graphite,.068*i,.48,.341,.036,.191,.021)
 }
 for(const i of sides){
  F.stem(bronze,.229*i,.777,0,.113,.305)
  F.stem(c,.229*i,.951,0,.099,.063,.071)
  F.lid(c,.368*i,.552,.009,.101,.052,.548,.03)
 }
}
function valve(F){
 F.turn(0,0,0,[[0,.292],[.179,.327,bronze],[.253,.356,rust],[.346,.354,copper],
  [.391,.229,steel],[.506,.223,graphite],[.647,.198,nickel],[.678,.12,ink],[.841,.094,steel]])
 for(const i of sides){
  F.path(bronze,[[.257*i,.283,0],[.448*i,.283,0],[.548*i,.163,0],[.548*i,-.063,0]],.093)
  F.stem(nickel,.545*i,.038,0,.124,.08)
 }
 F.rim(rust,0,.841,0,.48,.115,.118,0,tau,16,false,copper)
 F.stem(steel,0,.853,0,.149,.174)
 for(let j=0;j<3;j++)F.box(bronze,0,.839,0,.803,.081,.068,j*PI/3)
}
function pressure(F,hot){
 const c=hot?alarm:teal
 F.stem(c,0,.943,0,.102,.049)
 for(let j=0;j<6;j++){
  const a=j*PI/3
  F.rim(c,0,.903,0,.46,.069,.024,a-.354,.708,3)
  if(hot)F.stem(honey,.455*sin(a),.971,.455*cos(a),.052,.295,.021)
 }
}
function cradle(F,p){
 F.lid(ink,0,.086,0,1.18,.148,1.364,.177,steel,.03)
 F.lid(graphite,0,.195,0,1.104,.137,1.311,.15,p.mark,.041)
 F.rim(steel,0,.274,0,.435,.048,.021)
 for(const i of sides){
  F.lid(p.pale,i*.527,.228,0,.184,.302,1.001,.059,nickel,.031)
  for(const z of sides)F.box(copper,.528*i,.391,.297*z,.151,.023,.182)
 }
}
function capsule(F,p,cover){
 const c=cover?ice:honey
 F.lid(graphite,0,-.224,0,.778,.218,1.237,.19,steel,.067)
 F.lid(p.rim,0,-.026,0,.831,.347,1.293,.179,nickel,.068)
 F.lid(glass,0,.18,.257,.761,.27,.711,.189,steel,.065)
 F.lid(graphite,0,.186,-.346,.751,.128,.453,.079,steel,.039)
 if(cover){
  F.box(c,0,.255,-.338,.108,.031,.311)
  F.box(c,0,.259,-.338,.351,.034,.104)
 }else for(const i of sides)F.box(c,i*.117,.255,-.338,.092,.03,.301,.277)
 F.lid(c,0,.321,.377,.481,.024,.081,.025,seal)
 for(const i of sides){
  F.lid(p.mark,.445*i,-.057,0,.166,.273,.625,.063,steel,.037)
  for(const z of sides){
   const x=.465*i,k=.341*z
   F.turn(x,0,k,[[-.301,0],[-.298,.114,c],[-.25,.151,c],[-.049,.183,steel],
    [.03,.166,bronze],[.085,.129,graphite],[.092,0,c]],8)
  }
  F.box(c,i*.232,-.075,-.649,.14,.08,.04)
 }
}
function dock(F){
 for(const i of sides)for(let k=0;k<3;k++){
  F.box(teal,i*.531,.066,.49*k+.156,.772,.023,.123,.593*i)
 }
}
function decoder(F,p){
 F.lid(p.body,0,.357,0,.642,.733,.483,.112,nickel,.043)
 F.plate(steel,0,.721,.006,.996,.611,.55,.084,p.pale,.035)
 F.plate(ink,0,.721,.292,.861,.469,.074,.047)
 for(let j=-3;j<=3;j++)F.box(teal,j*.095,.719,.338,.043,.093+.25*abs(cos(j*1.35)),.024)
 F.lid(nickel,0,.384,.393,.917,.123,.473,.079,steel,.03)
 for(let j=-3;j<=3;j++)F.box(j===1?honey:graphite,j*.099,.459,.418,.063,.038,.165)
}
function mast(F,p){
 F.stem(p.mark,0,.324,0,.185,.667,.125)
 for(let j=0;j<3;j++)F.stem(steel,0,.236+j*.1,0,.211,.039)
 F.plate(p.pale,0,.798,0,1.023,.827,.191,.143,nickel,.034)
 F.plate(ink,0,.796,.102,.906,.705,.102,.095,steel,.027)
 for(const i of sides){
  F.rod(steel,[i*.316,.504,0],[i*.564,1.357,0],.045,.031)
  F.stem(copper,i*.564,1.361,0,.061,.084)
 }
}
function band(F){
 F.plate(ice,0,.801,.175,.149,.508,.067,.041,ivory,.015)
}
export function missionGoals({s,i,stat,animated}){
 const m=s.mission,palette=shade[i],pilot=new T.Vector3(),bank=copies(stat,animated,pilot)
 const floor=(x,z)=>s.world.floor(x,z)
 function part(o,name,shape,h=0){
  const pose=bank.add(name,B=>shape(frame(B),palette),.975,.156)
  pose.position.set(o.x,floor(o.x,o.z)+h,o.z)
  return pose
 }
 const units=s.items.map(o=>{
  const pod=o.kind==='lifeboat'
  if(o.kind==='dock')return {o,foot:part(o,'Створ шлюза',dock)}
  const foot=pod?part(o,'Ложемент',cradle):part(o,'Узловой пост',pedestal)
  const h=pod?.632:.28
  const head=(name,shape)=>part(o,name,shape,h)
  const u={o,foot,h,y:foot.position.y}
  if(o.kind==='coilBank')u.head=head('Дроссель',winding)
  if(o.kind==='coupler'){
   u.head=head(o.name,(F,p)=>socket(F,p,o.line==='grid'))
   u.ring=[]
   // Mark the actual hold radius. Do not draw over an adjacent void,
   // obstacle or wall when a socket is close to the side of a platform.
   for(let j=0;j<24;j++){
    const a=j*tau/24,r=m.radius-.061,q={x:o.x+r*sin(a),z:o.z+r*cos(a)}
    if(s.blocked(q,.091)||!s.lineOfSight(o,q,.035))continue
    const arc=c=>F=>F.box(c,0,0,0,.437,.027,.123)
    const dim=part(q,'Контур линии',arc(nickel),.064)
    const lit=part(q,'Заряд линии',arc(teal),.068)
    dim.rotation.y=lit.rotation.y=a
    u.ring.push({dim,lit,j})
   }
  }
  if(o.kind==='bleed'){
   u.head=head('Задвижка',valve)
   u.hot=head('Выброс',F=>pressure(F,true))
   u.cool=head('Сброс',F=>pressure(F,false))
  }
  if(pod)u.head=head(o.name,(F,p)=>capsule(F,p,o.aid==='cover'))
  if(o.kind==='decoder')u.head=head('Приёмник',decoder)
  if(o.kind==='antenna'){
   u.head=head('Мачта',mast)
   u.bars=Array.from({length:o.signal},(_,k)=>{
    const b=head('Полоса сигнала',band)
    b.position.x+=.239*(k-(o.signal-1)*.5)
    return b
   })
  }
  return u
 })
 animated.push((t,p,dt,reduced,quality,busy,cam)=>{
  const y0=floor(p.x,p.z)
  pilot.set(p.x,y0+.89,p.z)
  const u=cam?cam.position.x-p.x:.399,v=cam?cam.position.z-p.z:.917
  const dist=Math.hypot(u,v)||1
  const dx=u/dist,dz=v/dist,grade=cam?(cam.position.y-y0-.89)/dist:.8
  function scale(x,y,z){
   const along=(x-p.x)*dx+(z-p.z)*dz,side=abs((x-p.x)*dz-(z-p.z)*dx)
   const mask=min(1,(1.097-side)*2.617,(along+.769)*2.12,(y-y0+1.794-grade*along)*1.71)
   return 1-.785*max(0,mask)
  }
  for(const b of units){
   const {o,foot,head,y,h}=b
   if(o.kind==='dock'){foot.visible=!o.used;continue}
   const lift=scale(o.x,y,o.z)
   foot.scale.y=lift
   if(o.kind==='lifeboat'){
    const c=s.renderCell
    foot.visible=!c||roomOf(s,o)===c
    head.visible=!c||roomOf(s,o.pod||o)===c
    if(!head.visible)continue
   }
   if(o.pod){
    const q=o.pod
    head.visible=!q.docked&&!m.result
    if(!head.visible)continue
    const f=floor(q.x,q.z),k=scale(q.x,f,q.z)
    const bob=reduced?0:sin(t*3+o.x)*.04
    head.position.set(q.x,f+k*(.713+bob),q.z)
    const diff=q.heading-head.rotation.y
    head.rotation.y+=Math.atan2(sin(diff),cos(diff))*min(1,dt*11)
    head.scale.y=k
    continue
   }
   function place(a,on){
    a.visible=on
    a.scale.y=lift
    a.position.y=y+h*lift
   }
   place(head,!o.used||o.kind==='antenna'||o.kind==='coupler'||o.kind==='lifeboat'&&!m.result)
   if(b.bars)for(const bar of b.bars)place(bar,!o.used&&o.heard)
   if(b.hot){
    place(b.hot,!o.used&&o.hot)
    place(b.cool,!o.used&&!o.hot)
   }
   if(b.ring){
    const on=m.stage==='hold'&&m.sink===o&&!o.used
    const progress=m.progress/m.hold
    for(const {lit,dim,j} of b.ring){
     lit.visible=on&&j<progress*24
     dim.visible=on&&!lit.visible
    }
   }
  }
 })
 bank.finish()
}
