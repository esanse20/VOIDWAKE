import {frame,shade,sides,ink,seal,graphite,steel,nickel,copper,bronze,rust,honey,ivory} from './stationHull.js'
import {shard,leaflet,vine,mint,leaf,bloom,pine} from './stationForms.js'
const {PI}=Math

// The carriage can retract towards the back wall. Each pressure line
// ends in an inset lamp, distinguished from the cyan pads on the floor.
function carriage(F,u,i,shell,edge,keeper,lit){
 const {box,rod,path,cheek,axle,B,p}=F
 cheek(graphite,[[-3.167,3.333],[-2.996,3.198],[-1.466,3.18],[-.836,3.314],[-.836,3.451],[-1.121,3.589],[-2.986,3.589]],u,.471,steel)
 if(i===1){
  cheek(shell,[[-3.021,3.577],[-1.397,3.549],[-1.767,3.832],[-2.551,3.864]],u,.41,edge)
  shard(B,...p(u,3.779,-2.324),.503,.241,.052,.044,1.26)
  shard(B,...p(u,3.711,-1.944),.32,.179,-.083,.116,2.13)
 }else if(i===2){
  path(vine,[[u,3.24,-3.18],[u+.078,3.612,-2.761],[u,3.736,-1.739],[u-.193,3.503,-1.217]],.181,6)
  leaflet(B,...p(u,3.637,-2.073),u*.739,.684,.381,.237,leaf,pine,mint)
  leaflet(B,...p(u,3.635,-2.102),-u*.618,.596,.456,.192,bloom,vine,mint)
 }else if(i===3){
  for(let n=-2;n<=2;n++){
   const h=.269-.061*Math.abs(n)
   box(n%2?edge:shell,u,3.555+h*.5,-2.23+.307*n,.428,h,.224,.205)
  }
  path(bronze,[[u-.246,3.386,-2.856],[u-.275,3.696,-2.614],[u-.293,3.737,-1.807],[u-.302,3.434,-1.467]],.065)
 }else if(i===4){
  cheek(keeper,[[-3.044,3.566],[-2.793,3.729],[-1.413,3.857],[-1.631,3.577]],u,.338,shell)
  cheek(shell,[[-2.791,3.683],[-2.689,3.818],[-1.442,3.89],[-1.622,3.714]],u,.178,edge)
  box(lit,u,3.807,-2.088,.063,.029,.662)
 }else{
  F.lid(shell,u,3.603,-2.166,.413,.136,1.727,.087,nickel,.051)
  box(steel,u,3.691,-2.049,.238,.047,.671)
  box(graphite,u,3.723,-2.193,.148,.023,.255)
 }
 // The upper actuator crosses the carriage; its exposed pin faces out.
 rod(ink,[u-.287,3.439,-1.472],[u+.287,3.439,-1.472],.191,.191,7)
 rod(keeper,[u-.316,3.439,-1.472],[u+.316,3.439,-1.472],.091,.091,6)
 box(ink,u,3.459,-1.038,.374,.298,.454)
 box(lit,u,3.636,-1.149,.168,.044,.249)
 axle(keeper,u,3.414,-.863,.157,.197,.133,8)
 axle(ivory,u,3.414,-.747,.082,.046,.071,7)
}

// Folded half-truss with pressure knee. The open part faces the camera.
// Longitudinal members and both uprights follow the exact ramp gradient.
function ribs(F,i,annex,lit,skin,edge){
 const {box,cheek,rod,path,plate}=F,p=shade[i]
 const shell=annex?copper:i===3?rust:p.pale
 const keeper=i===4?bronze:steel
 box(seal,0,2.658,-2.974,5.993,.471,.513)
 box(skin,0,2.797,-2.843,5.934,.304,.487)
 box(keeper,0,2.743,-2.575,5.91,.094,.104)
 const light=i===2?.931:1.482
 box(lit,0,2.719,-2.514,light,.056,.046)
 for(const q of sides){
  const u=q*2.347
  // Horseshoe return, with clearance almost to the last centimetre of deck.
  cheek(graphite,[[-3.197,.01],[-2.782,.01],[-2.727,2.45],[-2.971,2.67],[-3.197,2.73]],u,.42,seal)
  plate(steel,u,.483,-2.731,.548,.818,.173,.086,nickel,.039)
  plate(shell,u,1.601,-2.694,.317,1.409,.163,.078,edge,.035)
  box(ink,u,1.774,-2.592,.161,.673,.062)
  box(lit,u,1.874,-2.556,.07,.337,.033)
  cheek(seal,[[-3.143,1.986],[-2.641,2.083],[-1.293,3.319],[-1.43,3.523],[-1.958,3.486],[-3.194,2.656]],u,.362,steel)
  cheek(shell,[[-2.889,2.428],[-2.467,2.603],[-1.381,3.36],[-1.877,3.381],[-2.818,2.829]],u,.388,edge)
  rod(nickel,[u,1.907,-2.641],[u,3.214,-1.571],.068,.068,7)
  rod(copper,[u,1.958,-2.583],[u,2.523,-2.121],.122,.122,7)
  // Large split pivot is readable at dashboard distance.
  F.rod(ink,[u-.28,2.331,-2.707],[u+.28,2.331,-2.707],.234,.234,8)
  F.rod(keeper,[u-.324,2.331,-2.707],[u+.324,2.331,-2.707],.161,.161,8)
  F.rod(copper,[u-.343,2.331,-2.707],[u+.343,2.331,-2.707],.086,.081,6)
  carriage(F,u,i,shell,edge,keeper,lit)
  // Low near-side hinge. No corresponding roof above the protagonist.
  box(ink,u,.436,2.952,.409,.661,.324)
  plate(steel,u,.476,2.794,.306,.447,.174,.059,shell,.017)
  box(shell,u,.767,2.937,.34,.102,.355)
  box(lit,u,.837,2.993,.097,.038,.156)
 }
 for(let k=0;k<2;k++){
  const z=-2.673-.32*k,y=3.116-.127*k
  path(k===0?graphite:bronze,[[-2.373,3.37,z],[-1.972,y,z],[-.83,y-.046,z],[1.994,y,z],[2.358,3.34,z]],.092)
 }
 if(i===1){
  for(let n=-2;n<=2;n++){
   const h=.19+(n+3)%3*.236
   shard(F.B,...F.p(.433*n,2.581,-2.514),-h,.138,.028,.052,n)
  }
 }else if(i===2){
  path(vine,[[-2.467,1.091,-2.614],[-2.209,2.697,-2.752],[-1.792,3.12,-2.691],[-.87,2.69,-2.429],[.83,2.85,-2.571],[2.473,3.37,-2.497]],.126)
  for(let k=-1;k<=1;k++)leaflet(F.B,...F.p(k+.17,2.799,-2.54),k*1.856,.546,-.615,.142,k?leaf:bloom,pine,mint)
 }else if(i===3){
  for(let j=-4;j<=4;j++)box(j%2?edge:seal,j*.359,2.826,-2.583,.236,.153,.104,.144)
  path(seal,[[-2.45,3.189,-2.55],[-1.427,2.861,-2.149],[0,2.534,-2.087],[1.227,2.683,-2.086],[2.312,3.312,-2.396]],.061)
 }else if(i===4){
  F.rim(edge,0,2.312,-2.44,1.33,.102,.123,.082,PI-.164,12,true,bronze)
  F.rim(lit,0,2.312,-2.438,1.152,.031,0,.196,PI-.392,12,true)
 }
}

export function passage(B,t,ends,wall,lum,edge,i){
 if(!t.annex&&t.style!=='corridor'&&!(t.style==='bridge'&&t.j<0)&&!(t.gz&&t.j<0&&t.i<=0))return
 const {x,y,z,gx,gz}=t
 const straight=ends.length===2&&ends[1].a-ends[0].a===PI
 const c=t.annex?honey:lum
 if(t.annex){
  // Marks follow each available connection, even in a bend. Their gold
  // is the routing colour quoted in the existing safe / bridge prompt.
  for(const {dx,dz,a} of ends){
   const F=frame(B,x,y,z,a,gx,gz)
   for(const q of sides){
    F.box(ink,q*1.889,.039,1.53,.129,0,2.934)
    F.box(c,q*1.883,.042,1.53,.048,0,2.873)
    F.box(ivory,q*1.884,.044,2.522,.188,0,.239)
   }
  }
 }
 if(!straight||t.sanctum)return
 const F=frame(B,x,y,z,ends[0].dx?0:PI/2,gx,gz)
 ribs(F,i,t.annex,c,wall,edge)
}

export function incline(B,t,stamp,lum,i){
 const {x,y,z,gx,gz}=t
 const dir=Math.atan2(gx,gz)
 const F=frame(B,x,y,z,dir,gx,gz),p=shade[i]
 // Recessed transport chain and independent gripper plates. The tread
 // surface itself follows the simulation, with the highest tooth at 43 mm.
 for(let q of sides){
  F.box(seal,q*1.754,.013,0,.727,.018,5.985)
  F.box(steel,q*1.433,.034,0,.071,.016,5.964)
  F.box(i===3?copper:p.pale,q*2.104,.032,0,.068,.017,5.995)
  F.box(ink,q*2.287,.018,0,.097,0,5.992)
  for(let j=-5;j<=5;j++){
   const v=j*.525
   F.box(j%3?p.body:steel,q*1.777,.029,v,.486,.021,.363)
   F.box(j%4?graphite:p.rim,q*1.776,.042,v-.044,.327,0,.058)
   if(j%3===0)F.box(t.annex?honey:lum,q*2.293,.035,v,.113,0,.202)
  }
 }
 for(let j=-5;j<=5;j++){
  const u=j*.525
  F.box(ink,0,.013,u,2.85,.012,.071)
  F.box(steel,0,.023,u-.049,2.833,0,.037)
 }
 const arrow=gz?0:t.j===-3?dir+PI:t.i<0?PI/2:-PI/2
 stamp(1,x,y+.018,z,3.874,5.26,arrow,gx,gz)
}
export function bridge(B,t,a,edge){
 const F=frame(B,t.x,t.y,t.z,a)
 for(const q of sides){
  const x=q*1.814
  F.box(graphite,x,.013,0,.296,.019,5.982)
  F.box(seal,x,.024,0,.149,0,5.995)
  F.box(edge,x+q*.136,.024,0,.039,0,5.985)
  for(let k=-2;k<=2;k++){
   const u=1.16*k
   F.box(k===0?copper:steel,x,.028,u,.341,.021,.181)
   F.box(ink,x,.041,u,.216,0,.078)
  }
 }
}
