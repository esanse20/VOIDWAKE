// The big pressure lock and the crane foundation exist outside the room
// collider. A pressure leaf is a single opaque batch in its own local frame.
import * as T from '../vendor/three.module.min.js'
import {kit,light} from './deckKit.js'
import {frame,shade,sides,tau,ink,seal,graphite,steel,nickel,bone,copper,bronze,rust,glass,teal,honey,ivory,ice,pivot,joint,vents,carrier} from './stationHull.js'
import {lock} from './stationDoor.js'
const {cos,sin,PI,min,max}=Math
const approach=[light(0x74e1d3),ice,light(0xf49eae),honey,light(0xd0afff)]
const openEase=u=>u*u*(3-2*u)
function chamber({stat,s,h,i,animated,glow,ao},B){
 const y=1.79,z=-h-1.11,p=shade[i],n=[12,8,10,8,14][i],r=1.846
 const a=tau/n,lamp=approach[i]
 const F=frame(B,0,y,z),{rim,plate,box,face,path,turn,axle}=F
 // Service passage beyond the final barrier, with a second smaller bulkhead.
 axle(ink,0,-.01,-5.18,1.93,.26,1.93,24)
 for(let j=0;j<5;j++){
   const off=-.45-.95*j,d=1.862-.056*j
   rim(graphite,0,-.043*j,off,d,.072,.946,0,tau,24,true,ink)
   rim(j%2?steel:bronze,0,-.043*j,off+.35,d+.04,.139,.11,0,tau,24,true,steel)
   for(const q of sides){
    box(steel,q*1.1,-1.55,off,.061,.17,.931)
    box(j===4?seal:teal,q*(d-.22),-.52,off+.351,.077,.32,.094)
   }
   box(j%2?graphite:steel,0,-1.786+j*.014,off,1.78,.17,1.065)
   for(let k=0;k<4;k++)box(ink,0,-1.693+j*.014,off-.34+.213*k,1.43,.026,.067)
 }
 // A cage around the drive. The ribs have a different count per hull.
 rim(ink,0,0,-.175,2.573,.685,1.024,0,tau,32,true,graphite)
 rim(p.body,0,0,.386,2.413,.614,.417,0,tau,36,true,steel)
 rim(seal,0,0,.599,2.347,.435,.099,0,tau,36,true)
 rim(bronze,0,0,.64,1.967,.099,.099,0,tau,36,true)
 rim(nickel,0,0,.617,1.84,.045,.099,0,tau,36,true,steel)
 for(let j=0;j<n;j++){
   const t=a*j
   rim(j%3?p.pale:p.mark,0,0,.601,2.425,.296,.183,t+.025,a-.054,5,true,steel)
   rim(j%2===0?lamp:steel,0,0,.676,2.073,.056,.049,t+.049,a-.099,4,true)
   if(j%2===1)rim(copper,0,0,.69,2.458,.113,.132,t+a*.15,a*.69,3,true,bronze)
   if(j%2===0)joint(F,2.261*cos(t+.096),2.261*sin(t+.096),.72,.073)
 }
 for(const q of sides){
   const X=2.39*q
   face(graphite,[[1.81,-1.867],[2.84,-1.85],[2.84,1.05],[2.274,1.773],[1.87,1.097]].map(([x,y])=>[x*q,y]),-.024,1.094,ink)
   plate(p.body,X,-.616,.54,.795,2.564,.247,.155,steel,.091)
   plate(p.pale,X,-.896,.715,.539,1.955,.195,.122,nickel,.047)
   plate(ink,X,-1.277,.829,.403,.576,.06,.065)
   box(copper,X,-1.249,.86,.216,.224,.111)
   pivot(F,X,-.106,.788,.347,p.mark)
   box(steel,X,-1.764,.34,1.11,.261,1.19)
   vents(F,X,-.691,.892,.369,.426,5)
   for(let k=0;k<3;k++){
    const u=q*(2.738+k*.066)
    path(k===1?bronze:ink,[[u,-1.88,-.28],[u,-.82,-.37],[u*.928,.77,-.32],[u*.724,1.895,-.21],[u*.32,2.387,-.26]],.079,6)
    box(k===1?lamp:nickel,X+q*(k-1)*.111,-1.622,.86,.063,.133,.038)
   }
   ao(2.07*q,-h+.123,3.8,2.86)
 }
 if(i===0){
   plate(copper,0,2.204,.121,2.428,.625,.891,.162,bronze,.09)
   for(const q of sides){
    plate(graphite,q*1.683,1.721,.081,.778,1.027,.861,.274,steel,.073)
    pivot(F,q*1.683,1.745,.563,.309)
   }
 }else if(i===1){
   for(const q of sides)for(let k=0;k<4;k++){
    const u=q*(1.982+k*.195),y=1.541-(k%2)*.195
    F.stem(k%2?p.pale:p.mark,u,y,.117,.154,1.73+.27*cos(u*9),.231,6)
    F.stem(steel,u,y-.508,.117,.179,.104,.179,6)
   }
   for(let j=0;j<15;j++){
     const a=j*PI/16+.11
     const x=1.827*cos(a),y=1.815*sin(a)
     F.rod(j%2?p.rim:p.pale,[x,y,.672],[x-.027,y-.19-.475*absin(19*j),.718],.121,.017,5)
   }
 }else if(i===2){
   for(let j=0;j<5;j++){
    const a=PI*.5+.369*(j-2),x=2.281*cos(a),y=2.233*sin(a)
    F.rod(j%2?p.mark:bronze,[x*.86,y*.86,.168],[x*1.12,y*1.12,.245],.223,.117,7)
    pivot(F,x,y,.513,.288,p.body,p.rim)
   }
   for(const q of sides)for(let j=0;j<3;j++)
    path(j%2?p.mark:bronze,[[2.48*q,-1.84,-.32],[2.63*q,-.35,.78],[2.3*q,1.004+j*.18,.73],[1.58*q,1.63+j*.17,.58],[.9*q,2.29,-.06]],.095)
 }else if(i===3){
   for(const q of sides){
    plate(bronze,1.57*q,1.772,.161,1.245,.894,.751,.142,steel,.086)
    for(let k=0;k<4;k++)box(k===2?honey:ink,q*(1.235+k*.217),1.804,.583,.139,.445,.1)
    F.rod(copper,[2.734*q,.58,-.34],[1.607*q,2.006,-.34],.352,.3,8)
    F.rod(steel,[2.61*q,.73,-.34],[2.095*q,1.394,-.34],.406,.406,8)
   }
 }else{
   for(let j=0;j<7;j++){
    const a=.344+j*.41
    const x=2.482*cos(a),y=2.482*sin(a)
    F.rod(p.pale,[.888*x,.878*y,-.136],[x*1.128,y*1.13,-.221],.114,.01,4)
    F.rim(j%2?bronze:p.rim,0,0,-.092,2.697,.057,.118,a-.174,.339,3,true)
   }
 }
 glow(0,y+1.79,z+.789,0xffcb9a,2.69)
 // A single, articulated circular shutter. Its sliding plates lie just
 // behind the collar. Vertex offsets are evaluated only while it is opening.
 const wheel=new T.Group()
 stat.add(wheel);wheel.position.set(0,y,z+.245);wheel.name='Блокировка · диафрагма'
 const M=kit(wheel),G=frame(M)
 for(let j=0;j<n;j++){
   const a=j*tau/n,t=(j+1)*tau/n,b=(j+.5)*tau/n
   const pt=(a,d)=>[d*cos(a),d*sin(a)]
   const pts=[[0,0],pt(a,r*1.119),pt(b,r*1.145),pt(t,r*1.119)]
   G.face(j%2?p.body:steel,pts,0,.202,graphite)
   G.face(j%3?p.pale:p.mark,[pt(b,.475),pt(a+.022,1.929),pt(t-.026,1.978)],.123,.059,seal)
   G.rim(graphite,0,0,.175,r*.68,.108,.078,a+.046,t-a-.092,3,true)
   G.rim(j%2?copper:lamp,0,0,.222,r*.709,.029,.03,a+.09,t-a-.18,3,true)
   G.rim(ink,0,0,.178,r*.985,.108,.052,a+.046,t-a-.092,3,true)
 }
 M.finish()
 const iris=wheel.children[0],pos=iris.geometry.attributes.position
 const copy=pos.array.slice(),shift=new Float32Array(pos.count*2)
 pos.setUsage(T.DynamicDrawUsage)
 // All leaves use exactly the same profile. Assign each leaf as a whole,
 // including its bevels and metal bands, to its radial slide.
 const stride=pos.count/n
 if(!Number.isInteger(stride))throw Error('Shutter tessellation mismatch')
 for(let j=0;j<n;j++){
   const a=(j+.5)*tau/n,x=cos(a),y=sin(a)
   for(let k=j*stride;k<(j+1)*stride;k++){
    shift[2*k]=x;shift[2*k+1]=y
   }
 }
 const spindle=new T.Group();stat.add(spindle)
 spindle.position.set(0,y,z+.543)
 const Q=kit(spindle),P=frame(Q)
 P.turn(0,0,0,[[-.064,.72],[.028,.727,ink],[.093,.637,copper],[.159,.599,nickel],[.186,.524,seal],[.214,.468,p.body],[.219,0,graphite]],16,0,true)
 P.rim(lamp,0,0,.22,.411,.026,.031,0,tau,18,true)
 for(const q of sides)P.box(q<0?lamp:p.pale,q*.084,0,.233,.061,.398,.026)
 Q.finish()
 let previous=-1,phase=1
 animated.push((t,p,dt,reduced)=>{
   const open=s.complete?openEase(min(1,max(0,(t-(s.climax?.at??s.ended??0))*.9))):0
   if(!s.complete)phase=s.enemies.find(e=>e.boss)?.phase||1
   const wind=reduced?0:openEase(min(1,t/2.26))*.248+.095*(phase-1)
   spindle.rotation.z=-wind-open*1.31
   spindle.scale.setScalar(max(.001,1-min(1,open*4)))
   wheel.rotation.z=wind+open*.611
   wheel.visible=open<.99
   if(previous===open)return
   previous=open
   for(let j=0;j<pos.count;j++)pos.setXYZ(j,copy[3*j]+shift[2*j]*open*1.992,copy[3*j+1]+shift[2*j+1]*open*1.992,copy[3*j+2]-open*.31)
   pos.needsUpdate=true
 })
}
const absin=x=>Math.abs(sin(x))


// Inscriptions are physically separate from the luminous attack contour.
// Never draw a closed red circle on the floor as part of the decoration.
function apron({s,i,w,h,ao},B){
 const F=frame(B),p=shade[i],{box,rim}=F,vault=s.kind==='vault'
 const width=vault?.65:.904
 const Y=.023
 for(const q of sides){
  // two maintenance rails sit flush with the ground
  const x=q*(w-width*.59)
  box(seal,x,.006,0,width,.018,h*2)
  for(const a of sides){
    box(steel,x+q*a*width*.414,.016,0,.074,.025,h*2)
    box(a>0?bronze:ink,x+q*a*width*.33,.017,0,.053,.025,h*2)
  }
  for(let j=0;j<h*4;j++){
    const z=-h+.212+j*.5
    box(j%4===0?p.pale:graphite,x,.017,z,width*.514,.032,j%4===0?.077:.276)
    if(j%4===0)box(copper,x,.018,z+.137,width*.314,.033,.048)
  }
  // The break at the centre leads to a real door. Width is kept constant.
  const gateWidth=vault?1.26:1.689
  box(graphite,q*gateWidth,Y,-h+1.93,.178,0,3.789)
  box(p.pale,q*(gateWidth-.097),Y+.001,-h+1.934,.035,0,3.789)
  for(let j=0;j<7;j++){
    const d=1.242+j*.247
    box(j%2?bronze:p.mark,q*(gateWidth+.21),Y+.002,-h+d,.387,0,.11,q*.51)
  }
  for(let j=0;j<3;j++)
   box(j===0?p.pale:bronze,q*.33,Y+.006,-h+.633+j*.34,.685,0,.123,-q*.443)
  for(const end of sides){
    if(end<0){
      const X=(w+gateWidth)*.5
      box(p.mark,q*X,.009,-h+.137,w-gateWidth,0,.09)
    }else{
      box(p.pale,q*w*.5,.014,h-.119,w,0,.054)
      for(let j=0;j<(vault?5:10);j++)box(j%5===0?copper:steel,q*(j+.55),.018,h-.225,.615,0,.103)
    }
  }
 }
 if(vault)return
 // The ground of each guardian has the pattern of its industrial purpose.
 const cnt=[8,6,5,12,4][i],d=[4.12,3.87,4.87,4.75,4.18][i]
 for(let j=0;j<cnt;j++){
   const a=tau*j/cnt
   if(i===2){
    const x=sin(a)*2.65,z=cos(a)*2.65
    rim(graphite,x,.022,z,2.77,.141,0,-a+PI*1.319,1.172,18)
    rim(p.mark,x,.023,z,2.714,.049,0,-a+PI*1.328,.839,11)
   }else if(i===4){
    for(const k of [.81,1]){
     box(k===1?bronze:steel,sin(a+.785)*d*k,.022,cos(a+.785)*d*k,d*k*1.619,0,.053,a+.785)
     box(p.pale,sin(a+.785)*d*k,.023,cos(a+.785)*d*k,.31,0,.092,a+.785)
    }
   }else{
    const arc=tau/cnt
    rim(graphite,0,.021,0,d,.137,0,a+.071,arc-.144,9)
    rim(i===1?p.pale:bronze,0,.022,0,d-.031,.043,0,a+.077,arc-.198,9)
    if(i===0)rim(steel,0,.019,0,d-.201,.034,0,a+.149,.24,7)
    if(i===3)for(let k=0;k<4;k++){
      const b=a+.031+k*.029
      box(k%3?bronze:p.mark,sin(b)*(d+.24),.023,cos(b)*(d+.24),.054,0,.254,b-.244)
    }
    box(graphite,sin(a)*(d-.141),Y,cos(a)*(d-.141),.19,0,.514,a)
    box(nickel,sin(a)*(d-.132),Y+.001,cos(a)*(d-.132),.083,0,.255,a)
    if(i===1)for(let k=0;k<4;k++){
     const radius=d-.63-k*.38
     box(p.mark,sin(a)*radius,.021,cos(a)*radius,.046,0,.286,a)
    }
   }
 }
}
function cradle({s,i,w,h},B){
 const p=shade[i],large=s.kind==='boss',N=large?8:5
 for(const side of sides){
  const F=frame(B,side*(w+.235),0,0,-side*PI*.5)
  const {plate,box,rod,path}=F
  const d=2*h/N
  // These bars stay below the pilot's knees on the camera side.
  for(let j=0;j<N;j++){
   const x=-h+(j+.5)*d
   const c=j%3===0?p.body:graphite
   box(ink,x,-.456,-.068,d-.023,1.12,.738)
   plate(c,x,-.196,.209,d-.058,.69,.198,.122,steel,.052)
   box(steel,x,.112,.008,d-.049,.108,.574)
   const X=x-d*.396
   if(j%2===0)box(p.pale,X,.168,.008,.182,.033,.466)
   const high=side<0||x*side<-1
   const top=high?.57:.287
   for(const a of sides){
    const u=x+d*a*.448
    box(seal,u,top*.47,-.103,.144,top,.16)
    box(copper,u,top*.77,-.103,.158,.061,.161)
   }
   box(j%3?p.body:steel,x,top,-.106,d*.962,.076,.157)
   if(high)box(j%2?p.mark:bronze,x,.284,-.085,d*.917,.056,.09)
   box(j%3===1?approach[i]:nickel,x-d*.27,top+.036,-.104,.26,.024,.153)
   box(steel,x-d*.39,-1.23,-.27,.232,1.49,.62)
   rod(graphite,[x-d*.37,-1.81,-.29],[x+d*.316,-.61,-.27],.148,.148,4)
  }
  // Structural columns, gantries and suspended power cables below the deck.
  const start=-h+.49,step=large?4.25:3.88
  box(steel,0,-2.14,-.393,2*h+.51,.263,.733)
  for(let j=0;j<(large?4:3);j++){
   const x=start+j*step
   const sidecar=j%2===0
   F.stem(ink,x,-6.73,-.658,.592,9.413,.673)
   F.stem(p.body,x,-3.04,-.658,.758,1.337,.889)
   F.stem(bronze,x,-3.737,-.658,.767,.181)
   rod(steel,[x,-2.387,-.74],[x+step*.59,-4.73,-.744],.131,.177,5)
   if(sidecar){
    F.stem(graphite,x,-5.62,-2.897,.762,5.837,.847)
    // Tie the outrigger back to the hull. The bearing and its straps
    // are fully below the floor, with no emissive cue for a pickup.
    F.turn(x,-2.79,-2.897,[
     [-.373,.731],[-.256,.88,steel],[.19,.88,p.mark],[.31,.793,bronze],
     [.336,.661,p.pale],[.251,.55,seal],[.259,.38,graphite],
     [.318,.313,steel],[.318,0,ink]
    ],8)
    for(const delta of [-.365,.365]){
     rod(steel,[x+delta,-2.491,-2.274],[x+delta,-1.768,-.482],.118,.118,4,PI/4)
     box(copper,x+delta,-2.444,-2.245,.205,.168,.294)
    }
    for(let k=-1;k<=1;k++)box(steel,x,-2.459,-2.897+.111*k,.384,.047,.049)
    rod(steel,[x,-2.32,-.53],[x,-6.11,-2.88],.18,.18,6)
    box(graphite,x,-2.758,-1.813,.38,.311,2.227)
   }
  }
  for(let j=0;j<2;j++){
    const y=-2.43-j*.31
    path(j?seal:bronze,[[-h,y,-.927],[-.64*h,y-.97,-1.127],[0,y,-.718],[h*.52,y-1.17,-1.35],[h,y,-.718]],.127)
  }
 }
 // The foundation ends at h + .50. Set the girder face *outside*
 // it. Everything below the lip is scenery, not a second walking plane.
 for(const side of sides){
   const F=frame(B,0,0,side*(h+.49),side<0?PI:0)
   const {box,rod,path,plate}=F
   const bays=large?8:4,pitch=(2*w+.71)/bays
   const end=bays*pitch/2
   box(steel,0,-.124,-.035,w*2+.91,.226,.231)
   box(seal,0,-.626,.016,w*2+.87,.748,.17)
   box(p.body,0,-1.126,-.063,w*2+.67,.199,.401)
   for(let j=0;j<bays;j++){
    const x=-end+pitch*j,m=x+pitch*.5
    box(j%4===0?p.rim:p.body,m,-.084,.111,pitch-.039,.174,.149)
    box(j%2?copper:steel,m,-.401,.136,pitch-.067,.116,.14)
    box(j%3?p.body:p.mark,m,-.76,.157,pitch-.077,.272,.133)
    box(ink,m,-.76,.233,pitch*.68,.117,.072)
    for(const k of sides)box(k<0?steel:approach[i],m+k*pitch*.257,-.753,.272,.237,.048,.045)
    box(p.rim,x+.21,-.019,-.16,.27,.078,.405)
    plate(j%2?p.mark:graphite,x+.09,-.585,.226,.447,1.21,.166,.11,steel,.033)
    box(nickel,x+.089,-.355,.314,.244,.134,.075)
    if(side<0)continue
    // Open gaps between the struts let the orbital panorama show through.
    rod(steel,[x+.06,-1.052,-.079],[x+pitch*.87,-2.14,-.146],.139,.083,4)
    if(j%2===0){
     box(ink,x+.108,-1.72,-.44,.48,1.5,1.17)
     box(p.body,x+.108,-2.125,-.139,.72,.461,.859)
     rod(graphite,[x+.11,-2.116,-.18],[x+.11,-4.084,-2.47],.23,.287,6)
     rod(j%4?copper:p.pale,[x+.106,-2.116,.01],[x+.105,-2.83,-.57],.266,.201,6)
     box(approach[i],x+.105,-2.119,.291,.394,.071,.061)
    }
   }
   if(side<0)continue
   box(graphite,0,-2.181,-.254,2*end,.157,.394)
   for(let j=0;j<2;j++){
    const d=-.4-j*.37,y=-1.24-j*.211
    path(j?steel:bronze,[[-end,y,d],[-end*.76,y-.407,d],[0,y-.248,d],[end*.62,y-.49,d],[end,y,d]],j?.071:.104,5)
   }
   for(const k of sides){
    const u=k*end
    path(ink,[[u*.921,-1.07,-.12],[u*.846,-2.715,-.163],[u*.67,-3.324,-.319],[u*.5,-3.142,-.473],[u*.31,-2.08,-.42]],.064,4)
    box(graphite,u,-.64,-.25,.601,1.26,.841)
    box(p.mark,u,-.33,.217,.43,.288,.157)
   }
 }
}
// The archive wing is a bank of sample carriers, never a traversable ledge.
function cabinet({i,h,glow,ao},B){
 const p=shade[i]
 for(const q of sides){
  const F=frame(B,4.412*q,0,-h-.844)
  const {box,plate,stem,path,lid}=F
  lid(graphite,0,-.29,0,2.83,.567,1.848,.24,steel,.078)
  plate(ink,0,1.484,-.418,2.606,3.285,.366,.263,steel,.059)
  plate(p.body,0,2.756,.02,2.846,.774,.886,.201,steel,.057)
  vents(F,.406*q,2.749,.489,1.38,.431,4,q<0)
  pivot(F,-.847*q,2.753,.502,.257,bronze)
  for(const d of sides){
   box(steel,d*1.264,1.287,.119,.101,2.479,.656)
   box(p.pale,d*1.264,1.54,.414,.181,1.567,.114)
  }
  for(let j=-1;j<2;j++){
   const x=.784*j,cracked=j===q
   stem(steel,x,.342,.146,.367,.492,.312)
   for(const h of [.153,.653,2.191])stem(bronze,x,h,.146,.36,.076,.353)
   if(!cracked){
    stem(glass,x,1.425,.146,.299,1.516,.324,10)
    plate(p.mark,x,1.402,.442,.222,1.123,.081,.087)
    stem(approach[i],x,2.023,.151,.323,.063,.323)
    for(const b of sides)box(nickel,x+.203*b,1.386,.391,.046,1.297,.043)
   }else{
    stem(p.body,x,1.928,.138,.187,.61,.29)
    path(rust,[[x-.221,2.101,.15],[x-.184,1.142,.235],[x+.146,.631,.342]],.062)
    box(honey,x,.415,.476,.164,.058,.06)
   }
   box(j===0?ivory:graphite,x,.865,.451,.133,.122,.069)
  }
  for(const b of sides)path(b>0?copper:seal,[[1.27*b,.15,.22],[1.339*b,2.284,.21],[1.089*b,3.28,-.43],[.56*b,3.445,-.82]],.091)
  glow(q*4.381,1.432,-h+.125,0x71dcff,1.76)
  ao(4.412*q,-h+.164,4.528,2.886)
 }
}
export function perimeter(ctx){
 const {s,i,h,stat,animated}=ctx
 const B=kit(stat)
 apron(ctx,B)
 cradle(ctx,B)
 if(s.kind==='vault'){
  cabinet(ctx,B)
  lock(ctx,B,{x:0,y:0,z:-h-.901,arrows:false})
 }else chamber(ctx,B)
 const mat=B.finish()
 if(mat) animated.push((t,p,dt,reduced,q,busy)=>{
    const cue=s.complete?1.14:reduced?.912:.75+min(t/2,1)*.201
    mat.userData.stationPower.value=cue*(1-busy*.29)
 })
}
