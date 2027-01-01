// The enclosing circle of each mounting plate is the game's existing obstacle.
// Bolts, sample jars and bosses are rendered inside that circle, on the holder
// already handled by the camera. Nothing here participates in movement or AI.
import {kit,light} from './deckKit.js'
import {frame,carrier,shade,sides,tau,ink,seal,steel,nickel,graphite,glass,copper,bronze,rust,bone,honey,ivory,teal,ice} from './stationHull.js'
import {sac,scar,shard,loom,leaflet,polar,blue,violet,vine,bark,vein,leaf,mint,pine} from './stationForms.js'
const {sin,cos,PI}=Math

function feet(F,r,trim){
 F.turn(0,0,0,[[.012,r*.99],[.092,r,seal],[.136,r*.953,steel],[.201,r*.951,graphite],[.269,r*.82,trim],[.277,.63*r,steel],[.283,0,ink]],12)
 for(let j=0;j<4;j++){
  const a=PI*.5*j+.41
  F.box(copper,.825*r*sin(a),.238,.825*r*cos(a),.16*r,.081,.19*r,a)
 }
}

function transport(B,r,j){
 const a=j%2?.064:-.16
 const F=frame(B,0,0,0,a)
 F.turn(0,0,0,[[.012,r*.99],[.066,r,seal],[.091,r*.938,steel],[.093,0,graphite]],12)
 carrier(F,0,.033,0,1.51*r,.86,1.31*r,j%2?shade[0].body:shade[0].mark,nickel)
 const {box,rod,lid,plate}=F
 lid(seal,0,.967,0,1.36*r,.202,1.17*r,.146,steel,.033)
 lid(bone,0,1.116,0,1.34*r,.249,1.13*r,.148,nickel,.054)
 lid(graphite,0,1.255,0,1.01*r,.057,.69*r,.077,steel,.024)
 for(const q of sides){
  const u=q*.51*r
  box(graphite,u,1.144,0,.146*r,.36,1.205*r)
  box(copper,u,1.061,.61*r,.098,.17,.04)
  rod(steel,[u,1.262,0],[.301*r*q,1.434,0],.066,.062,5)
  box(honey,u,1.31,-.34*r,.086,.057,.178)
 }
 rod(seal,[-.337*r,1.439,0],[.337*r,1.439,0],.087)
 plate(seal,0,1.113,.58*r,.61*r,.203,.043,.039)
 box(teal,0,1.125,.61*r,.33*r,.047,.032)
 return 1.53
}
function quarantine(B,r,j){
 if(r<.95)return transport(B,r,j)
 const F=frame(B),pad=shade[0]
 feet(F,r,pad.body)
 // Compressor pot. The dark slit under the cracked collar reads as the
 // intake. A recess in the top exposes the stopped radial vanes.
 F.turn(0,0,0,[[.23,.73*r],[.44,.88*r,graphite],[.55,.88*r,copper],
  [.62,.81*r,bronze],[.66,.77*r,seal],[1.84,.71*r,glass],
  [1.91,.73*r,teal],[1.96,.79*r,steel],[2.12,.87*r,pad.pale],
  [2.28,.88*r,graphite],[2.37,.78*r,nickel],[2.38,.67*r,bone],
  [2.28,.59*r,steel],[2.12,.54*r,seal],[2.12,0,ink]],12)
 for(let k=0;k<6;k++){
  const a=k*PI/3+.1*(j%3-.6),u=sin(a)*r,d=cos(a)*r
  const C=frame(B,0,0,0,a)
  const {box,face,plate}=C
  const c=k===2?rust:k%2===0?bone:pad.body
  const b=.34*r,h=.96*r
  face(graphite,[[-b,.41],[.19*r,.41],[b,.59],[b,1.61],[.24*r,1.81],[-b,1.81]],.72*r,.269*r,seal)
  plate(c,0,1.126,.817*r,.584*r,1.335,.165*r,.112,nickel,.036)
  if(k%2===0){
   plate(ink,0,1.265,.913*r,.284*r,.741,.044,.043,steel)
   box(k===2?honey:pad.mark,.002,1.285,.951*r,.091*r,.487,.034)
   box(k===2?rust:teal,0,1.741,.912*r,.267*r,.077,.055)
   C.axle(copper,0,.709,.91*r,.093,.092,.084,6)
  }else{
   for(let m=0;m<3;m++)box(seal,0,1.478-.157*m,.907*r,h*.415,.076,.049)
   C.rod(copper,[-.18*r,.63,.914*r],[-.18*r,.98,.914*r],.064,.061,6)
  }
  C.box(graphite,0,2.185,.854*r,.29*r,.268,.144)
  C.box(k%3===0?ivory:pad.pale,0,2.296,.908*r,.17*r,.118,.128)
  F.box(pad.body,u*.351,2.201,d*.351,.16*r,.084,.368*r,a+.522)
 }
 F.stem(steel,0,2.216,0,.211*r,.106,.217*r)
 F.stem(honey,0,2.277,0,.103*r,.037,.094*r)
 return 2.43
}

function iceWell(B,r,j){
 const F=frame(B),pad=shade[1]
 feet(F,r,pad.mark)
 F.turn(0,0,0,[[.25,.78*r],[.37,.87*r,steel],[.48,.88*r,bronze],[.53,.81*r,copper],
  [.74,.78*r,pad.body],[.77,.68*r,nickel],[.8,.57*r,ice],[.69,.55*r,blue[0]],[.68,0,glass]],10)
 const a=j*1.76
 shard(B,0,.54,0,2.526,.59*r,.19*r*sin(a),.18*r*cos(a),a,blue,7)
 for(let n=0;n<6;n++){
  const t=a+n*tau/6,h=.64+1.02*cos(3.43*n+j)**2
  const C=frame(B,0,0,0,t)
  const u=.58*r
  shard(B,...C.p(0,.61,u),h,.21*r,.16*r*sin(t),.13*r*cos(t),a+n)
  if(n%2===0){
   C.plate(pad.rim,0,.764,.768*r,.353*r,.746,.164,.081,pad.pale,.031)
   C.box(pad.body,0,.902,.856*r,.271*r,.192,.066)
   C.box(ice,0,.921,.897*r,.152*r,.044,.036)
   C.path(copper,[[-.093,.361,.803*r],[-.126,1.203,.79*r],[-.118,1.35,.67*r],[-.09,1.36,.41*r]],.043)
  }else{
   C.rod(nickel,[-.17*r,.317,.794*r],[.09*r,1.46,.643*r],.129*r,.085*r,6)
   C.rod(bronze,[-.033*r,.829,.722*r],[.026*r,1.08,.689*r],.141*r,.136*r)
  }
 }
 return Math.max(3.08,1.898+.843*r)
}

function graft(B,r,j){
 const F=frame(B),pad=shade[2]
 feet(F,r,pad.body)
 F.turn(0,0,0,[[.18,.71*r],[.37,.76*r,steel],[.44,.78*r,pad.pale],
   [.52,.75*r,bronze],[.61,.62*r,seal],[.69,.43*r,vine],[.691,0,bark]],10)
 const a=j*1.14
 // A low green culture flask with a split pressure band. The only pink
 // is the cut shoot. Tall, warm silhouettes remain reserved for creatures.
 sac(B,0,.391,0,.743*r,1.369,leaf,pine,11)
 F.turn(0,0,0,[[1.026,.739*r],[1.08,.743*r,seal],[1.173,.727*r,pad.pale],
  [1.223,.689*r,graphite],[1.339,.638*r,glass],[1.36,.637*r,mint]],12)
 const cut=polar(0,1.156,0,a,.153*r)
 for(let k=0;k<5;k++){
  const t=k*tau/5+a
  if(k%2===0)loom(B,0,.219,0,1.126+.21*cos(t),.793*r,t,k===2?leaf:vine)
  const q=frame(B,0,0,0,t)
  const wall=k===1||k===4?pad.pale:steel
  q.face(wall,[[-.22*r,.392],[.22*r,.392],[.20*r,.992],[-.092*r,1.169],[-.21*r,1.125]],.706*r,.089*r,graphite)
  q.box(copper,0,.675,.79*r,.314*r,.121,.11*r)
  q.box(ink,-.027,.834,.766*r,.114*r,.16,.088*r)
  leaflet(B,0,1.387,0,t,.776*r,.14+.267*sin(2*t),.211*r,k%2?leaf:pine,pine,mint,.172)
  leaflet(B,...cut,t+.17,.423*r,.354+.367*cos(t*3.61),.138*r,k%2?mint:leaf,pine,k%2?leaf:mint,.26)
  if(k%2===0){
   const tip=polar(cut[0],1.742+.119*sin(t),cut[2],t,.213*r)
   B.rod(leaf,cut,tip,.059*r,.038*r,5)
   B.rod(k===0?vein:mint,tip,[tip[0],tip[1]+.131,tip[2]],.077*r,.03*r,5)
  }
 }
 F.rim(nickel,0,1.492,0,.56*r,.109*r,.135,.323,4.582,13,false,seal)
 scar(B,0,.36,0,.762*r,1.19,.33)
 return 2.013
}
function pressStack(B,r,j){
 const F=frame(B),pad=shade[3]
 feet(F,r,bronze)
 F.turn(0,0,0,[[.222,.762*r],[.51,.817*r,seal],[.603,.81*r,steel],
   [.637,.72*r,copper],[.83,.72*r,graphite],[.865,.537*r,rust],
   [1.01,.537*r,honey],[1.079,.671*r,bronze],[1.319,.68*r,pad.body],
   [1.408,.48*r,copper],[1.76,.47*r,ink],[1.91,.56*r,nickel],
   [2.019,.58*r,copper],[2.28,.6*r,steel],[2.37,.513*r,bronze],[2.37,0,seal]],10)
 const a=(j%3-1)*.52
 const C=frame(B,0,0,0,a)
 for(const q of sides){
  // Riveted jaws around the hot plunger.
  const X=q*.612*r,w=.344*r
  C.cheek(graphite,[[-.452*r,.41],[.371*r,.41],[.428*r,1.77],[.196*r,2.43],[-.281*r,2.52],[-.471*r,2.15]],X,w,steel)
  C.plate(q>0?pad.mark:pad.pale,X,1.219,.387*r,w*.91,1.46,.17*r,.081,copper,.042)
  C.axle(ink,X,.721,.46*r,.165*r,.119,.149*r)
  C.axle(copper,X,.721,.532*r,.104*r,.131,.094*r,6)
  C.box(seal,X,1.438,.467*r,.18*r,.772,.049)
  C.box(q>0?honey:rust,X,1.456,.494*r,.079*r,.536,.037)
  C.rod(q>0?steel:copper,[X,.477,-.452*r],[X,2.207,-.433*r],.11*r)
  C.box(copper,X,2.179,.084*r,.41*r,.236,.713*r)
  C.box(ink,X,2.273,.163*r,.259*r,.205,.48*r)
  C.box(nickel,X,2.379,.173*r,.202*r,.057,.342*r)
 }
 C.lid(seal,0,2.317,0,1.18*r,.216,.953*r,.193*r,bronze,.047)
 C.lid(pad.mark,0,2.512,0,1.123*r,.239,.952*r,.191*r,copper,.054)
 C.lid(ink,0,2.633,0,.823*r,.052,.639*r,.073)
 for(let n=-1;n<=1;n++)C.box(n?copper:ivory,n*.193*r,2.667,0,.103*r,.033,.42*r,-.23)
 return 2.71
}
function cairn(B,r,j){
 const F=frame(B),pad=shade[4],a=j*.36
 feet(F,r,pad.pale)
 F.turn(0,0,0,[[.213,.818*r],[.46,.83*r,pad.body],[.598,.699*r,pad.pale],
  [.701,.712*r,seal],[.76,.58*r,pad.rim],[.98,.49*r,violet[1]],[1.011,.437*r,bronze],
  [1.011,0,ink]],8)
 const gold=light(0xffcc89)
 const C=frame(B,0,0,0,.38+sin(a)*.227)
 C.turn(0,0,0,[[1.133,0],[1.638,.49*r,violet[2]],[1.722,.52*r,pad.pale],
  [1.897,.526*r,violet[0]],[1.913,.518*r,gold],[2.097,.531*r,violet[3]],[2.812,0,violet[3]]],5,a)
 C.rim(pad.pale,0,1.892,0,.836*r,.091*r,.091*r,.52,2.11,9,true,bronze)
 C.rim(gold,0,1.892,.076,.843*r,.039*r,0,.837,1.584,8,true)
 C.rod(pad.pale,[0,1.998,.511*r],[0,2.812,0],.033,.022,4)
 C.rod(pad.pale,[0,1.798,.542*r],[0,1.122,0],.033,.022,4)
 C.rim(pad.rim,0,1.892,.015,.739*r,.042*r,.064,3.54,2.047,9,true,bronze)
 for(const q of sides){
  const u=q*(.48+.11*q)*r,ext=q*.824*r,H=q>0?2.36:1.75
  const shape=[[q*.419*r,.459],[q*.761*r,.337],[ext,H-.559],[ext,H],[u,H-.289]]
  C.face(pad.body,shape,0,.44*r,violet[1])
  C.rod(pad.pale,[q*.73*r,.623,.181*r],[ext,H,.216*r],.079*r,.035*r,4)
  C.rod(pad.rim,[q*.633*r,.62,.207*r],[u,H-.292,.236*r],.118*r,.042*r,4)
  C.rod(gold,[u,H-.173,.105],[u,H-.022,.106],.062*r,0,4)
 }
 for(let k=0;k<4;k++){
  const t=a+k*PI*.5,X=.29*r*sin(t),Z=.29*r*cos(t)
  shard(B,X,1.472,Z,.622,.14*r,.184*r*sin(t),.184*r*cos(t),t,violet,4)
 }
 return Math.max(3.08,1.898+.843*r)
}

export function column({i,o,j,holder,animated}){
 const B=kit(holder)
 const H=[quarantine,iceWell,graft,pressStack,cairn][i](B,o.r,j)
 const m=B.finish()
 holder.name='Опора • '+['дезактивация','оттайка','прививка','пресс','линза'][i]
 animated.push((t,p,dt,reduced,quality,busy=0)=>{
  m.userData.stationPower.value=.82-.17*busy
 })
 return H
}
