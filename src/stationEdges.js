// All edges use their parent tile's height function. Positive local depth
// points into the walkable area. Tall structures stand outside it.
import {frame,shade,sides,ink,seal,graphite,steel,nickel,bone,copper,bronze,rust,glass,soft,honey,joint,vents} from './stationHull.js'
import {shard,leaflet,blue,violet,vine,vein,leaf,bloom,pine,mint,spore} from './stationForms.js'
import {light} from './deckKit.js'
const {abs,PI}=Math
const safe=light(0xbe92e6),warning=light(0xffc67c)
const returns=[
 [[-.14,.027],[-.16,.136],[-.077,.219],[.128,.219],[.201,.136],[.201,.028]],
 [[-.162,.021],[-.183,.144],[-.09,.243],[.056,.243],[.121,.205],[.18,.153],[.18,.021]],
 [[-.18,.023],[-.18,.13],[-.101,.21],[.106,.201],[.185,.105],[.185,.021]],
 [[-.237,.027],[-.237,.184],[.071,.238],[.195,.132],[.195,.027]],
 [[-.177,.034],[-.1,.139],[.011,.204],[.188,.11],[.209,.033]]
]
// This outside ladder starts below a sealed hatch, behind an unbroken
// handrail. Its last steps disappear into the machinery, below the deck.
function companionway(F,p,i,serial){
 const {box,rod}=F
 const u=serial%2?1.592:-1.592
 box(ink,u,-.417,-.209,1.123,.753,.226)
 box(i===3?rust:steel,u,-.365,-.327,.853,.451,.077)
 box(ink,u,-.347,-.376,.552,.21,.036)
 box(bronze,u,-.336,-.402,.276,.063,.029)
 for(const q of sides){
  const x=u+q*.378
  box(graphite,x,-2.628,-.439,.097,3.994,.158)
  box(q<0?copper:steel,x,-2.678,-.522,.078,3.878,.053)
  rod(steel,[x,-2.021,-.408],[x,-2.831,.167],.114,.105,4,PI/4)
 }
 for(let k=0;k<11;k++){
  const y=-.727-.373*k
  box(k===1||k===8?p.pale:steel,u,y,-.481,.806,.071,.122)
 }
 // A dangling return hose exits the foot of the ladder frame.
 F.path(ink,[[u+.39,-4.579,-.44],[u+.487,-5.27,-.238],[u+.431,-5.867,.32],[u+.159,-5.958,1.192],[u+.067,-5.374,1.557]],.119,5)
}
function underframe(F,p,serial,span,i,exposed,ladder){
 const {face,box,rod,path}=F
 // Flush apron, stepped shear joint and the service channel below it.
 face(p.body,[[-2.965,-.085],[-2.71,-.746],[-2.49,-.855],[2.67,-.855],[2.97,-.548],[2.97,-.085]],-.071,.141,graphite)
 box(seal,0,-.565,-.166,5.81,.183,.091)
 box(steel,0,-.828,-.145,5.988,.144,.23)
 const key=serial%2?1:-1
 box(i===3?rust:bronze,key*1.168,-.566,-.213,2.52,.083,.061)
 if(span||serial%4===0){
  const half=2.54*key
  rod(graphite,[-half,-.8,-.17],[.53*key,-2.047,-.17],.164,.111,4,PI/4)
  rod(steel,[.51*key,-2.111,-.17],[half,-.842,-.17],.136,.141,4,PI/4)
  box(seal,0,-2.128,-.073,5.92,.201,.361)
  box(i===4?p.pale:copper,0,-1.938,-.16,5.92,.091,.143)
  rod(graphite,[half,-.781,-.141],[half,-2.29,-.141],.184,.174,4,PI/4)
  if(exposed){
   rod(steel,[-half,-.883,-.153],[.32*key,-2.044,-.153],.157,.112,4,PI/4)
   box(graphite,-half,-1.579,-.117,.23,1.315,.266)
   box(p.rim,.416*key,-2.038,-.142,.49,.413,.531)
   box(copper,.416*key,-2.014,-.428,.226,.122,.091)
   if(ladder)companionway(F,p,i,serial)
  }
 }else if(serial%3===0){
  path(graphite,[[-2.47,-.739,-.116],[-1.95,-1.176,-.116],[-.669,-1.376,-.182],[1.16,-1.183,-.205],[2.07,-.801,-.113]],.109,5)
  rod(copper,[-.29,-1.352,-.173],[.137,-1.31,-.183],.134,.132,6)
 }
}
function pillars(F,p,rail,H,ramp,high,i,serial){
 const {box,cheek}=F
 for(const q of sides){
  const u=q*2.445
  // Trapezoidal outboard shoe. The pipe and keeper sit in the V notch.
  cheek(graphite,[[-.229,-.171],[.121,-.171],[.224,.117],[.106,H+.004],[-.141,H+.039],[-.264,.138]],u,.229,steel)
  box(ink,u,H+.027,-.006,.28,.112,.33)
  box(i===3?copper:p.pale,u,H+.082,.013,.207,.064,.305)
  box(ink,u,.045,.346,.257,.069,.352)
  box(q<0&&!high&&serial%5===1?rust:rail,u,.084,.359,.161,0,.172)
  if(high||ramp)box(i===3?bronze:steel,u,.17,.157,.129,.19,.139)
 }
}
function handrail(F,p,H,rail,high,ramp,serial,i){
 const {box,cheek}=F
 cheek(p.body,returns[i],0,5.976,graphite)
 box(ink,0,.025,.291,5.995,.029,.22)
 box(ramp?copper:p.pale,0,.046,.289,5.96,0,.061)
 const warm=serial%4===1&&i===3
 // Leave metal visible in the rail. The light is only a seam, between
 // keeper shoes. Each sector uses a different edge cross-section.
 if(i===4){
  box(ink,0,H-.049,-.006,5.984,.171,.188)
  for(const q of sides)box(p.pale,q*1.533,H+.039,-.021,2.811,.046,.189)
  box(rail,0,H+.05,-.023,.196,.059,.139)
 }else{
  box(seal,0,H-.048,.003,5.976,.103,.188)
  cheek(p.pale,[[-.096,H-.023],[-.083,H+.038],[.069,H+.038],[.108,H-.021]],0,5.992,p.pale)
  const n=high?1.54:ramp?.64:.926
  box(warm?honey:rail,(serial%3-1)*.719,H+.044,.013,n,0,.061)
 }
 if(H>.525)box(i===1?bronze:steel,0,H*.553,-.023,5.982,.069,.092)
 pillars(F,p,rail,H,ramp,high,i,serial)
}
function bulkhead(F,p,a,stamp,rail,serial,i){
 const {box,plate,face,path,axle}=F
 // A windowed spare bay is recessed behind the machine-side barrier.
 // The painted route label sits in its own narrow reader, below the lintel.
 face(ink,[[-2.953,-.15],[2.953,-.15],[2.953,1.88],[2.189,2.379],[-2.251,2.379],[-2.953,1.814]],-.71,.49,graphite)
 plate(glass,0,1.317,-.452,5.134,1.866,.148,.156,steel,.052)
 plate(seal,0,1.497,-.302,3.911,.927,.223,.126,p.pale,.044)
 stamp(2,...F.p(0,1.5,-.177),3.68,1.512,a,0,0,true)
 box(p.pale,0,2.302,-.39,4.173,.132,.557)
 box(ink,0,2.39,-.423,4.277,.098,.584)
 box(steel,0,2.468,-.497,3.368,.076,.307)
 for(let q of sides){
  const u=q*2.691
  box(graphite,u,.944,-.377,.463,2.309,.671)
  plate(p.rim,u,1.19,-.029,.365,1.934,.109,.096,nickel,.038)
  box(ink,u,1.554,.045,.181,.799,.079)
  box(q>0&&serial%3===0?rust:rail,u,1.603,.087,.086,.416,.029)
  axle(copper,u,.76,.072,.134,.151,.117)
  const x=q*2.207
  box(steel,x,1.112,-.221,.341,1.791,.163)
  if(serial%2===0&&q<0)vents(F,x,1.374,-.094,.316,.723,4,true)
  else box(i===0?soft:p.mark,x,1.307,-.106,.227,1.044,.084)
  path(q===1?copper:steel,[[u,1.62,-.444],[u,2.184,-.48],[q*2.28,2.513,-.48],[q*1.514,2.517,-.48]],.087)
 }
}
function locker(F,p,rail,H,serial){
 const {box,plate}=F
 // Three sealed, irregularly staggered archive drawers, not a row of
 // glowing fence posts. The violet seams remain the clue to a hidden deck.
 for(let k=-1;k<=1;k++){
  const u=k*1.589,h=H*(1-.12*((serial+k+1)%3))
  box(seal,u,h*.5,-.328,1.55,h,.465)
  plate(steel,u,h*.495,-.119,1.322,h*.843,.189,.116,p.pale,.042)
  box(graphite,u,h*.519,-.011,1.045,h*.463,.056)
  box(rail,u-.209,h*.5,.027,.41,.057,.032)
  box(p.pale,u,h,-.314,1.43,.083,.449)
 }
}
function dressing(F,i,serial,back,H,p,rail,ramp){
 const {B,box,rod,path}=F
 const u=(serial%5-2)*.526,q=serial%2?1:-1
 if(i===0){
  if(!back||serial%3!==1||ramp)return
  // An unpowered utility hanger with one loose lead.
  box(ink,u,.332,-.386,1.912,.921,.512)
  box(p.body,u,.414,-.153,1.849,.594,.192)
  vents(F,u-.36,.484,-.051,.789,.433,3,true)
  box(copper,u+.43,.393,-.041,.16,.621,.119)
  box(bone,u,.86,-.356,1.927,.157,.594)
  path(seal,[[u+.449,.46,-.08],[u+.83,.653,-.159],[u+1.17,.37,-.31],[u+1.246,-.83,-.47]],.076,5)
 }else if(i===1&&serial%3!==2){
  const up=back&&serial%2===0&&!ramp
  for(let n=-1;n<=1;n++){
   const x=u+n*.413,h=(up?1:-1)*(1.08+.36*((serial+n+1)%4)-.19*abs(n))
   const root=F.p(x,up?.06:-.759,-.41)
   shard(B,...root,h,.33,.23*n,.094*q,serial+n,blue,4)
  }
  if(up)box(p.rim,u,.232,-.227,1.726,.146,.231)
 }else if(i===2&&serial%3!==2){
  const stem=F.p(u,H*.96,-.127)
  path(vine,[[u-.71,-2.84,-.322],[u-1.153,-1.338,-.515],[u-.897,.133,-.414],[u,H*.96,-.127],[u+.723,H,-.078],[u+1.134,.173,-.219]],.127)
  for(let j=0;j<3;j++){
   const h=back?.699:.251
   leaflet(B,...stem,serial+j*1.73,.54+.119*j,h+.119*j,.188,j%2?bloom:leaf,pine,mint,.39)
  }
  rod(spore,[u,H,-.08],[u+.154,H+.363,-.081],.028,.086,4)
 }else if(i===3&&serial%2===1){
  for(const d of sides){
   const x=u+d*.78
   box(seal,x,.091,-.311,.485,.882,.392)
   box(copper,x,.398,-.311,.461,.242,.53)
   box(honey,x,.535,-.317,.264,.063,.193)
   path(d>0?bronze:graphite,[[x,.378,-.349],[x,-1.542,-.382],[u+d*.254,-2.419,-.501],[u+d*.254,-4.22,-.518]],.136)
  }
  box(p.body,u,.153,-.381,1.64,.377,.409)
 }else if(i===4&&serial%3===0){
  for(let k=-1;k<=1;k++){
   const x=u+k*.583
   const h=k===0&&back?1.773:.78
   shard(B,...F.p(x,-.29,-.411),h,.294,.041*q,.024,PI/4,violet,4)
   box(k===0?rail:p.pale,x,.276,-.414,.346,.094,.344)
  }
 }
}
// Pick a real wall for each sign, then keep the next repeat out of the
// immediate field of view. Adjacent walls show the engineering function of
// the hall, with the position of each unit stable across room reloads.
export function wallPlan(rim,i,seed){
 const bays=new Map(),signs=[]
 const serial=g=>abs(g.t.i*17+g.t.j*13+3*g.dx+5*g.dz+seed)
 const priority=g=>(g.t.style==='hall'?0:13)+(g.dz<0?0:4)+
    abs(g.x)*.71+abs(g.z+7)*.91+(serial(g)%23)*.048
 const eligible=rim.filter(g=>{
  const {t,dx,dz,next}=g
  if(next||t.gx||t.gz||t.hidden||t.annex||!(dx<0||dz<0))return false
  return t.style==='corridor'||t.style==='hall'&&(i===0||serial(g)%3!==2)
 }).sort((a,b)=>priority(a)-priority(b))
 let n=seed%3
 for(const g of eligible){
  if(signs.every(o=>(o.x-g.x)**2+(o.z-g.z)**2>269)){
   signs.push(g);bays.set(g,'sign')
  }else{
   const kind=['lookout','supply','repair'][n++%3]
   bays.set(g,kind)
  }
 }
 return bays
}

function windowFrame(F,p,variant,panes){
 const {face,plate,box,rod,path}=F
 // A real opening. The sill, jambs and roof surround a transparent pane
 // with a shallow bevel and sloping closures. Nothing opaque behind it.
 face(graphite,[[-2.973,-.123],[2.973,-.123],[2.973,.758],[2.211,1.022],[-2.368,1.022],[-2.973,.744]],-.377,.677,seal)
 plate(p.body,0,.653,-.056,4.729,.679,.191,.132,steel,.046)
 box(p.pale,0,.954,.054,4.614,.108,.122)
 face(p.body,[[-2.956,2.127],[2.94,2.127],[2.327,2.713],[-2.531,2.713]],-.562,.894,graphite)
 box(ink,0,2.139,-.161,4.473,.169,.241)
 box(nickel,0,2.056,-.109,4.196,.071,.168)
 box(steel,0,2.682,-.398,4.66,.111,.544)
 box(copper,0,2.629,-.108,2.583,.082,.141)
 for(const q of sides){
  const u=q*2.519
  const side=[[2.078,.189],[2.956,.189],[2.956,2.143],[2.473,2.698],[2.078,2.24]]
  face(graphite,side.map(([x,v])=>[x*q,v]),-.486,.691,seal)
  plate(p.pale,u,1.405,-.086,.558,2.136,.174,.156,nickel,.047)
  plate(ink,u,1.717,.039,.384,.572,.124,.084)
  box(steel,u,1.773,.106,.167,.216,.051)
  box(copper,u,.746,.018,.593,.318,.176)
  // Angled inner returns and an exterior load path across the shoulder.
  rod(steel,[u*.789,.94,-.122],[u*.882,1.341,-.114],.113,.113,5)
  rod(steel,[u*.73,2.112,-.096],[u*.847,1.831,-.071],.124,.124,5)
  path(graphite,[[u,1.229,-.753],[u,2.29,-.716],[q*2.037,2.677,-.511],[q*1.713,2.746,-.462]],.1)
 }
 const split=variant%2?.913:-.927
 box(graphite,split,1.523,-.236,.21,1.107,.306)
 box(p.pale,split,1.522,-.071,.079,1.089,.126)
 box(p.mark,split,2.401,-.041,.473,.187,.219)
 // Two areas of glass on either side of the solid centre post.
 panes.add(F,-2.14,split-.067,.962,2.107,-.377)
 panes.add(F,split+.067,2.14,.962,2.107,-.377)
}
function stores(F,p,serial,damaged){
 const {face,box,plate,rod,lid}=F
 face(ink,[[-2.968,-.133],[2.968,-.133],[2.968,1.879],[2.31,2.57],[-2.288,2.57],[-2.968,1.969]],-.772,.714,graphite)
 lid(p.body,0,.467,-.364,5.896,.83,.816,.166,steel,.052)
 lid(steel,0,.893,-.284,5.732,.191,.619,.099,p.pale,.044)
 plate(steel,0,2.34,-.383,4.976,.553,.372,.138,p.pale,.063)
 box(copper,0,2.337,-.138,3.717,.097,.171)
 for(const q of sides){
  const u=q*2.597
  rod(seal,[u,.252,-.311],[u,1.998,-.383],.271,.244,7)
  rod(p.pale,[u,1.037,-.179],[u,1.879,-.229],.164,.157,7)
  rod(steel,[u,1.789,-.263],[u*.819,2.473,-.342],.187,.216,7)
  box(bronze,u,1.384,-.144,.448,.191,.417)
 }
 if(!damaged){
  for(let k=-2;k<=2;k++){
   const u=k*.912,form=(serial+k+2)%5
   plate(p.body,u,1.539,-.212,.843,1.129,.398,.119,steel,.066)
   plate(form===3?rust:p.pale,u,1.646,.014,.716,.724,.139,.081,nickel,.033)
   box(ink,u,1.786,.093,.379,.114,.064)
   box(form===3?bronze:soft,u,1.29,.095,.257,.081,.061)
  }
 }else{
  vents(F,-1.333,1.536,-.322,1.627,.931,6,true)
  plate(seal,1.179,1.509,-.334,2.019,1.134,.129,.124,steel,.042)
  for(let j=0;j<4;j++){
   const u=.409+j*.481
   const c=j===1?bronze:j%2===0?steel:copper
   F.path(c,[[u,2.124,-.189],[u+.157,1.977,-.14],[u-.113,1.491,-.059],
    [u-.264,1.291,-.021],[u-.081,.891,-.089]],.081)
   box(nickel,u+.089,1.881,-.118,.224,.128,.203)
   box(j===0?honey:ink,u+.093,1.906,-.026,.091,.042,.044)
  }
  // An unsecured outer skin hangs from the last keeper. Its scratched
  // return and the two torn leads face the walkable side of the gallery.
  face(p.body,[[.228,.774],[1.407,.534],[1.617,1.027],[.651,1.391],[.318,1.328]],.049,.101,bronze)
  joint(F,.431,1.211,.119,.084)
  F.path(ink,[[1.991,1.447,-.023],[1.872,1.209,.067],[1.94,.828,.125],[1.826,.746,.112]],.068)
  rod(copper,[1.826,.746,.112],[1.761,.785,.106],.058,.031,5)
 }
}
function weather(F,i,p,serial){
 const {B,box,rod}=F
 const q=serial%2?1:-1
 if(i===1){
  for(let j=0;j<4;j++){
   const u=q*(.694+.382*j),h=.379+.427*Math.sin(1.71*j+serial)**2
   shard(B,...F.p(u,2.467,.033),-h,.227,.097*q,.036,j,blue,4)
  }
  box(p.pale,q*1.236,2.533,-.014,1.615,.147,.31)
 }else if(i===2){
  F.path(vine,[[q*2.391,.919,.077],[q*1.941,1.241,.011],[q*1.743,1.853,.071],
   [q*.413,2.38,.034],[-q*.487,2.253,.011,.526]],.116)
  for(let j=0;j<3;j++){
   const u=q*(1.949-.446*j)
   leaflet(B,...F.p(u,1.512+.379*j,.083),j*1.127+.8,.537,.282,.154,j%2?bloom:leaf,pine,j%2?vein:mint)
  }
 }else if(i===3){
  for(let k=-3;k<=3;k++)box(k===2?p.rim:k%2?graphite:bronze,k*.368,2.356,.03,.254,.157,.102,.127)
  rod(graphite,[q*1.932,.337,-.481],[q*2.687,2.298,-.431],.129,.146)
 }else if(i===4){
  F.rim(p.pale,0,1.194,-.261,1.551,.108,.093,.38,2.372,13,true,bronze)
  F.rim(p.rim,0,1.194,-.184,1.436,.033,0,.431,1.282,9,true)
 }
}
export function deckEdge(B,gap,c){
 const {x,y,z,t,dx,dz,a,next}=gap,{gx,gz,style}=t
 const {i,stamp,lum,ao,seed}=c,p=shade[i],angle=a+PI
 const F=frame(B,x,y,z,angle,gx,gz)
 const ramp=!!(gx||gz),span=style==='bridge',sealed=style==='corridor',hall=style==='hall'
 const back=(dx<0||dz<0)&&!next
 const serial=abs(t.i*17+t.j*13+3*dx+5*dz+seed)
 const wall=c.bays.get(gap)
 const rail=t.annex?honey:t.hidden?safe:lum
 const H=wall?.79:sealed&&!ramp?.688:ramp?.529:span?.643:.365
 ao.strip(F.p,6,wall?1.17:.738,wall?.884:.691,.126)
 handrail(F,p,H,rail,wall,ramp,serial,i)
 if(!next||next.y<y){
  const exposed=!back&&!next&&!ramp
  const ladder=exposed&&(span&&t.j===-3&&t.i===0||serial%12===0)
  underframe(F,p,serial,span,i,exposed,ladder)
 }
 if(!ramp&&!next&&((hall&&serial%3!==2)||sealed))stamp(7,...F.p(0,0,.761),2.02,.58,a)
 if(wall==='sign')bulkhead(F,p,angle,stamp,rail,serial,i)
 else if(wall){
  if(wall==='lookout')windowFrame(F,p,serial,c.panes)
  else stores(F,p,serial,wall==='repair')
  weather(F,i,p,serial)
 }
 if(next)return
 if(t.hidden){
  if(!t.sanctum&&!ramp&&!t.annex)locker(F,p,rail,back?1.28:.461,serial)
 }else if(!wall)dressing(F,i,serial,back,H,p,rail,ramp)
}
