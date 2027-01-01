// Service installations stand behind the northern edge of their 6 m aisle.
// Only the small interactive terminal is on the playable deck. Side doors
// and the routes into the neighbouring rooms remain entirely clear.
import * as T from '../vendor/three.module.min.js'
import {kit,light} from './deckKit.js'
import {displayWeapon} from './hero.js'
import {stand,motor} from './stationInstruments.js'
import {frame,carrier,pivot,joint,vents,tau,sides,shade,ink,seal,steel,nickel,graphite,copper,bronze,rust,honey,ivory,teal,ice} from './stationHull.js'
import {shard,violet} from './stationForms.js'
import {coat} from './stationFinish.js'

const {cos,sin,PI,min,max,hypot}=Math
const paints={shop:0xffae59,repair:0x62ffcb,cache:0xffce68,signal:0x86cfff,ruin:0x91ead2,anomaly:0xe697ff}
const panels={
 shop:['БИРЖА','УЗЕЛ ОБМЕНА'],repair:['ЛАЗАРЕТ','ВИТАЛЬНЫЕ ПОКАЗАТЕЛИ'],cache:['СКЛАД','ГРУЗ В ОЖИДАНИИ'],
 signal:['СВЯЗЬ','ПОИСК НЕСУЩЕЙ'],ruin:['АРХИВ','ЧТЕНИЕ ЗАПИСИ'],anomaly:['РАЗЛОМ','КОНТУР УДЕРЖАНИЯ']
}
const chalk=coat(0xe4e5cf,.31,.16),oxide=coat(0xb3472b,.54,.34),marine=coat(0x226673,.36,.25)
const brass=coat(0xde9753,.33,.57),felt=coat(0x203138,.76,.07)

function printPanel(kind,sector,tint){
 const c=document.createElement('canvas');c.width=1024;c.height=256
 const g=c.getContext('2d'),[name,state]=panels[kind]
 const col='#'+tint.toString(16).padStart(6,'0')
 g.fillStyle='#061117';g.fillRect(0,0,1024,256)
 g.fillStyle=col+'17'
 for(let i=0;i<32;i++)g.fillRect(0,i*8,1024,2)
 g.fillStyle=col
 g.fillRect(12,21,7,213);g.fillRect(766,34,2,188)
 g.font='43px VOIDGLYPH,system-ui';g.fillText('0'+(sector+1)+'   /   '+state,55,216,686)
 g.fillStyle='#f9f2dc';g.font='114px VOIDGLYPH,system-ui';g.fillText(name,52,139,663)
 g.strokeStyle=col;g.lineWidth=12;g.lineJoin='round';g.fillStyle=col
 g.translate(888,128)
 if(kind==='repair'){
  g.beginPath();for(const [x,y] of [[-98,0],[-60,0],[-32,-50],[0,76],[19,-84],[48,0],[95,0]])g.lineTo(x,y);g.stroke()
 }else if(kind==='shop'){
  for(let i=0;i<22;i++)g.fillRect(i*8-93,-59,i%3===0?7:3,118)
  g.fillRect(-94,78,176,3)
 }else if(kind==='cache'){
  for(let j=0;j<3;j++){
   g.rotate(tau/3)
   g.beginPath();g.moveTo(0,0);g.lineTo(0,-95);g.lineTo(82,-47);g.lineTo(82,47);g.closePath();g.stroke()
  }
 }else if(kind==='ruin'){
  for(let j=0;j<17;j++){const v=13+66*sin(j*14)**2*cos(j*.081);g.fillRect(11*j-93,-v,6,2*v)}
 }else if(kind==='signal'){
  for(const a of sides)for(let k=0;k<3;k++){
   g.beginPath();g.arc(0,0,35+k*29,(a>0?0:PI)-1,(a>0?0:PI)+1);g.stroke()
  }
  g.beginPath();g.arc(0,0,12,0,tau);g.fill()
 }else{
  for(const q of sides){
   g.beginPath();g.arc(0,0,89,q>0?-1.27:PI-1.27,q>0?1.27:PI+1.27);g.stroke()
   g.beginPath();g.moveTo(-26*q,86*q);g.lineTo(51*q,0);g.lineTo(-26*q,0);g.closePath();g.fill()
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.userData.ward=true
 return map
}
function panel(o,y,z,w=4.031){
 const {root,kind,i,tint,lit,p}=o
 const group=new T.Group();group.name=panels[kind][0];root.add(group)
 group.position.set(0,y,z);group.rotation.x=-.306
 const b=kit(group),F=frame(b)
 const h=w/4
 F.plate(p.body,0,0,-.309,w+.668,h+.437,.438,.181,steel,.086)
 F.plate(steel,0,0,-.136,w+.358,h+.248,.199,.129,nickel,.054)
 F.plate(ink,0,0,-.039,w+.187,h+.152,.076,.064)
 for(const q of sides){
  const u=q*(w*.5+.217)
  F.plate(ink,u,0,-.031,.197,h*.947,.183,.059,steel,.021)
  F.box(copper,u,-.282,.041,.201,.172,.118)
  F.box(lit,u,.149,.063,.078,.297,.062)
 }
 F.box(bronze,0,.5*h+.135,-.096,w*.744,.076,.181)
 b.finish()
 const map=printPanel(kind,i,tint)
 const screen=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 screen.position.z=.006;group.add(screen)
}
function foundation({B,p,lit}){
 const F=frame(B,0,0,-5.074)
 F.lid(seal,0,-.852,0,11.601,1.386,3.911,.493,steel,.149)
 F.lid(p.body,0,-.137,0,11.472,.303,3.837,.437,nickel,.086)
 F.plate(graphite,0,-.436,1.902,10.937,.519,.233,.125,bronze,.051)
 for(const q of sides){
  const u=q*4.723
  F.turn(u,0,0,[[-8.397,.419],[-2.228,.693,seal],[-2.099,.797,bronze],[-1.761,.817,p.body],
   [-1.671,.763,steel],[-.784,.628,ink]],8)
  F.rod(steel,[u,-3.546,.154],[q*2.081,-1.099,.153],.157,.191,5)
  F.path(graphite,[[u,-4.327,.877],[u,-1.777,1.191],[q*4.248,-.887,1.041],
   [q*2.177,-.593,1.159]],.146,6)
  F.plate(p.pale,q*4.072,-.451,2.053,1.752,.176,.126,.056)
  F.box(lit,q*4.072,-.453,2.119,1.173,.074,.022)
  for(let j=0;j<3;j++)F.box(steel,q*(2.198+.257*j),-.459,2.028,.137,.468,.166)
 }
}
function glyph(F,kind,c){
 // Distinct silhouettes read even after removing all colour from the scene.
 if(kind==='repair'){
  F.plate(c,0,0,0,.194,.641,.118,.053,steel,.027)
  F.plate(c,0,0,.013,.619,.197,.121,.046,steel,.024)
 }else if(kind==='shop'){
  for(let j=-1;j<2;j++)F.plate(c,.166*j,.049*j,0,.127,.326+j*.118,.116,.036,steel,.023)
 }else if(kind==='cache'){
  const pos=[[0,.363,0],[.311,.181,0],[.311,-.181,0],[0,-.363,0],[-.311,-.181,0],[-.311,.181,0]]
  for(let k=0;k<6;k++){
   F.rod(c,pos[k],pos[(k+1)%6],.042,.042,5)
   if(k%2===1)F.rod(ivory,[0,0,.057],pos[k],.032,.032,5)
  }
 }else if(kind==='signal'){
  for(const q of sides)for(let j=0;j<2;j++)
   F.rim(c,0,0,0,.218+.144*j,.059,.071,(q>0?0:PI)-1.041,2.082,9,true,nickel)
  F.axle(ivory,0,0,0,.096,.112,.096)
 }else if(kind==='ruin'){
  for(let k=-2;k<=2;k++)F.plate(c,k*.129,0,0,.073,.484+.216*cos(k*1.418),.092,.027,nickel,.026)
 }else{
  for(const q of sides)F.rod(c,[-q*.076,-q*.391,-.137],[q*.036,q*.056,.071],.013,.217,4)
 }
}
function terminal(o){
 const {root,ctx,kind,lit,metal,p}=o,{s,animated}=ctx
 const z=s.terminal.z-s.world.exit.z
 const b=kit(root),F=frame(b,0,0,z)
 stand(F,.759,lit)
 F.turn(0,0,0,[[.146,.344],[.284,.572,p.body],[.429,.46,metal],[.458,.379,lit],
  [.641,.324,graphite],[.933,.314,seal],[1.032,.432,steel]],8)
 for(const q of sides){
  F.rod(metal,[q*.426,.252,.24],[q*.287,.913,.169],.084,.061,6)
  F.rim(lit,0,.047,0,1.028,.053,0,(q===1?0:PI)-1.207,2.414,15)
  F.box(p.pale,q*.723,.073,.438,.247,.057,.168,-q*.379)
 }
 F.lid(p.body,0,.972,0,1.248,.226,.704,.136,nickel,.063)
 F.lid(ink,0,1.113,0,1.137,.113,.629,.114,steel,.041)
 F.plate(ink,0,.949,.342,.721,.184,.131,.062)
 F.box(lit,0,.947,.414,.491,.049,.036)
 for(let j=-3;j<=3;j++)F.box(j===1?ivory:j%3===0?metal:lit,j*.119,1.191,.06,.081,.038,.251-.071*sin(j))
 const mat=b.finish(ctx.pilot)
 const halo=motor({stat:root,animated,pilot:ctx.pilot},0,1.786,z,G=>{
  G.rim(steel,0,0,-.048,.52,.071,.074,.071,tau,22,true,seal)
  G.rim(lit,0,0,.014,.493,.026,0,-.981,4.729,23,true)
  glyph(G,kind,lit)
 },(g,m,t)=>{
  const d=hypot(s.p.x-s.terminal.x,s.p.z-s.terminal.z)
  const rise=max(0,min(1,(3.47-d)*.713))
  g.position.y=1.778+.04*sin(t*1.84)+.133*rise
  g.rotation.y=.39+.281*sin(t*1.011)*(1-rise)
  g.rotation.x=-.36
  mat.userData.stationPower.value=.831+.244*rise
  m.userData.stationPower.value=.936+.219*rise
 })
 halo.name='Указатель пульта'
}

// Exchange stock is taken from the same run as the transaction. An empty
// shelf stays closed when its last weapon has actually been sold.
function weapon(o,id,x,y,z,width,height,angle,phase=0){
 const gun=displayWeapon(id)
 const dim=new T.Box3().setFromObject(gun).getSize(new T.Vector3())
 gun.scale.multiplyScalar(min(width/max(dim.x,.031),height/max(dim.y,.031),.713/max(dim.z,.031)))
 gun.name=id;gun.position.set(x,y,z);o.root.add(gun)
 o.ctx.animated.push((t,p,dt,reduced)=>{
  const at=reduced?0:t
  gun.rotation.z=angle+.032*sin(at*.726+phase)
  gun.position.y=y+.046*sin(at*1.382+phase)
 })
}
function* exchange(o){
 const {ctx,B,p,lit}=o
 const goods=ctx.s.run.goods
 const guns=goods?goods.filter(g=>g.gun&&!g.sold).map(g=>g.id):['rail','scatter']
 yield
 panel(o,2.321,-3.609)
 const C=frame(B,0,0,-4.891)
 C.plate(graphite,0,1.671,0,4.636,3.719,1.476,.367,steel,.086)
 C.plate(copper,0,1.046,.776,4.552,1.151,.367,.197,bronze,.059)
 C.plate(seal,0,1.097,.988,4.19,.833,.196,.141,steel,.068)
 for(let j=-4;j<=4;j++){
  yield
  const u=j*.414
  C.plate(j%2?p.body:steel,u,.971,1.103,.339,.447,.174,.057)
  C.box(j%3?p.pale:lit,u,1.3,1.146,.212,.074,.123)
 }
 C.lid(bronze,0,.432,.967,4.533,.23,1.154,.121,copper,.062)
 C.plate(steel,0,3.663,-.148,4.974,1.174,1.246,.221,nickel,.091)
 C.plate(felt,0,3.699,.478,3.489,.919,.183,.143,graphite,.034)
 yield
 if(guns[2])weapon(o,guns[2],0,3.673,-3.967,2.321,.782,-.014)
 else vents(C,0,3.672,.614,2.771,.696,4)
 for(const q of sides){
  yield
  const u=q*1.874
  C.rod(copper,[u,.476,.442],[u,3.291,.461],.191,.191,7)
  pivot(C,q*2.081,3.632,.52,.264,graphite)
  const X=q*4.036,G=frame(B,X,0,-4.891)
  const id=guns[q>0?1:0]
  G.face(p.body,[[-1.533,.317],[-1.253,.073],[1.244,.073],[1.552,.314],[1.552,3.444],
    [.986,3.927],[-.916,3.927],[-1.533,3.363]],-.612,1.248,steel)
  G.plate(steel,0,1.888,.031,2.983,3.066,.326,.277,nickel,.096)
  G.plate(felt,0,1.921,.217,2.622,2.422,.183,.229,graphite,.076)
  for(let k=0;k<8;k++){
   const h=1.076+.246*k
   G.box(k===1||k===6?steel:graphite,0,h,.308,2.387,.034,.044)
  }
  G.plate(brass,0,3.309,.323,2.74,.493,.887,.152,copper,.068)
  G.box(lit,0,3.077,.716,2.243,.062,.28)
  G.plate(ink,0,3.344,.781,1.458,.168,.132,.052)
  G.lid(graphite,0,.417,.542,3.042,.837,1.754,.176,steel,.112)
  G.lid(p.pale,0,.809,.634,2.839,.157,1.718,.122,nickel,.061)
  for(let k=-2;k<=2;k++){
   G.plate(k%2?p.body:steel,.478*k,.422,1.451,.403,.503,.163,.066,nickel,.034)
   G.box(k===0?lit:k%2?bronze:copper,.478*k,.451,1.536,.206,.067,.05)
  }
  for(const a of sides){
   const u=a*1.364
   G.plate(ink,u,1.916,.318,.316,2.892,.469,.089)
   G.box(copper,u,1.909,.559,.144,1.848,.102)
   for(const v of [1.029,2.87])pivot(G,u,v,.536,.157)
   G.rod(steel,[u*.556,.878,.921],[u*.611,1.306,.713],.089,.091,6)
   G.plate(graphite,u*.611,1.332,.794,.323,.187,.371,.074,nickel,.039)
   G.box(id?lit:bronze,u*.611,1.414,.932,.177,.071,.104)
  }
  yield
  if(id)weapon(o,id,X,1.962,-4.024,2.209,1.138,.118*q,q)
  else{
   for(let j=0;j<7;j++)G.plate(j===3?p.pale:p.body,0,1.021+j*.284,.847,2.35,.258,.137,.049,steel,.023)
  }
  G.path(ink,[[1.506*q,3.159,-.433],[1.726*q,1.213,-.321],[1.79*q,-.647,.189],[.773*q,-1.741,.126]],.14)
 }
}
function* infirmary(o){
 const {B,p,lit,drive}=o
 yield
 panel(o,2.386,-3.681)
 const C=frame(B,0,0,-4.976)
 C.plate(chalk,0,1.864,.131,4.674,3.605,1.427,.409,nickel,.167)
 C.plate(marine,0,1.017,.882,4.014,1.136,.328,.247,graphite,.081)
 C.plate(chalk,0,1.197,1.089,3.554,.269,.209,.081)
 for(const q of sides){
  yield
  for(let k=0;k<3;k++){
   const u=q*(.51+.489*k)
   C.box(k===1?lit:steel,u,.84,1.039,.327,.099,.111)
  }
  C.rod(marine,[q*1.921,.54,1.113],[q*1.988,1.668,1.049],.119,.121,6)
  C.box(oxide,1.339*q,3.369,.891,1.152,.219,.198)
 }
 C.plate(oxide,0,3.533,.881,.379,.918,.23,.043)
 C.plate(oxide,0,3.536,.891,.874,.338,.233,.061)
 // The empty recliner is cradled between a fan of narrow scanning arcs.
 const X=-4.069,Z=-4.917,F=frame(B,X,0,Z)
 F.lid(marine,0,.257,0,2.923,.568,2.716,.517,steel,.091)
 F.lid(chalk,0,.599,0,2.729,.353,2.426,.378,nickel,.076)
 F.plate(ink,0,2.11,-.328,2.378,3.193,.897,.531,steel,.093)
 F.plate(marine,0,2.109,.147,1.716,2.808,.349,.388,steel,.097)
 F.plate(felt,0,2.177,.387,.911,2.289,.271,.221,marine,.068)
 F.plate(nickel,0,2.931,.541,.811,.624,.289,.136,steel,.072)
 F.lid(marine,0,.846,.746,1.457,.267,1.082,.139,nickel,.046)
 for(const q of sides){
  yield
  const x=q*.973
  F.rod(steel,[x,.869,.427],[x,2.738,.214],.108,.104,6)
  F.rod(lit,[x*.823,1.516,.549],[x*.903,2.56,.556],.036,.036,5)
  F.lid(chalk,x*.663,1.411,.734,.376,.267,1.078,.103,nickel,.061)
  F.box(oxide,x*.667,1.524,1.097,.318,.109,.233)
  pivot(F,x,1.239,.658,.171,marine)
 }
 F.rim(chalk,0,2.388,.077,1.441,.307,.817,-.308,PI+.616,22,true,nickel)
 F.rim(oxide,0,2.388,.488,1.377,.119,.074,-.271,PI+.542,21,true)
 F.rim(ice,0,2.388,.481,1.153,.063,.071,-.214,PI+.428,17,true)
 yield
 drive('Датчик обследования',X,1.967,Z+.627,G=>{
  G.plate(steel,0,0,.361,2.269,.207,.421,.083,nickel,.046)
  G.box(lit,0,0,.581,1.869,.049,.048)
  for(const q of sides){
   G.plate(chalk,q*1.031,0,.114,.449,.406,.911,.123,steel,.053)
   G.box(oxide,q*1.031,0,.584,.182,.193,.091)
  }
 },(g,m,t)=>{g.position.y=2.031+.699*sin(1.37*t)})
 // A service manifold with three supplies and two distinct pressure gauges.
 const R=frame(B,4.068,0,Z)
 R.lid(p.body,0,.238,0,2.933,.398,2.616,.342,steel,.064)
 R.plate(chalk,0,2.015,-.154,2.894,3.637,1.713,.346,nickel,.124)
 R.plate(graphite,0,1.944,.727,2.482,3.154,.364,.24,steel,.063)
 R.plate(marine,0,1.724,.93,2.206,1.888,.171,.187)
 for(let j=-1;j<=1;j++){
  yield
  const u=j*.69
  R.turn(u,0,1.136,[[.711,.231],[.929,.281,nickel],[1.106,.198,steel],
   [1.271,.239,j===1?oxide:lit],[2.133,.239,j===1?0x7d302b:0x328a82],
   [2.216,.208,lit],[2.381,.237,steel],[2.504,.254,chalk],[2.517,0,ink]],8)
  R.path(j===1?oxide:marine,[[u,1.184,1.319],[u,.708,1.411],[u-.221,.576,1.423],[u-.126,.357,.891]],.057)
  R.box(chalk,u,1.743,1.361,.193,.251,.061)
 }
 for(const q of sides){
  yield
  R.axle(steel,q*.561,3.05,.971,.357,.26,.379,12)
  R.axle(ink,q*.561,3.05,1.139,.299,.156,.316,12)
  R.rim(q<0?teal:honey,q*.561,3.05,1.23,.256,.052,.044,.061,q<0?3.713:2.398,13,true)
  R.rod(chalk,[q*.561,3.05,1.249],[q*.456,3.172,1.249],.037,.018,5)
  R.path(steel,[[q*1.351,.709,.394],[q*1.289,3.833,.118],[q*.513,4.033,-.241]],.144,6)
 }
}

// Loading bridge. The travelling crosshead, its clamp and one carrier move
// together. The raised shoes keep hold throughout the short hoist cycle.
function* freight(o){
 const {B,p,drive,lit}=o
 yield
 panel(o,1.914,-3.671,3.911)
 const F=frame(B,0,0,-4.841)
 F.plate(p.body,0,1.239,-.171,4.717,2.952,1.556,.344,steel,.14)
 F.plate(bronze,0,.752,.729,4.427,.957,.754,.194,copper,.068)
 F.plate(seal,0,.721,1.169,3.913,.487,.191,.116,steel,.041)
 for(let k=-6;k<=6;k++)F.box(k%3===0?steel:copper,k*.271,.701,1.282,.173,.307,.041)
 for(const q of sides){
  yield
  const u=q*5.36
  F.plate(graphite,u,1.907,-.52,.782,5.531,1.113,.201,steel,.073)
  F.plate(copper,u,2.026,.061,.54,4.459,.234,.116,brass,.077)
  F.rod(steel,[u,1.809,-.666],[q*3.661,4.519,-.631],.168,.171,5)
  F.path(ink,[[u,-.069,.124],[u,3.623,.167],[u*.913,4.351,.026],[u*.682,4.464,.038]],.131)
  for(let k=0;k<8;k++)F.box(k%3?bronze:steel,u,.679+k*.447,.183,.357,.251,.139)
  F.rod(steel,[q*2.091,1.993,-.273],[q*2.091,4.489,-.273],.147,.167,6)
  pivot(F,q*2.079,2.991,-.064,.274,steel)
 }
 F.plate(p.body,0,4.464,-.189,11.774,.863,1.367,.214,steel,.086)
 F.plate(steel,0,4.468,.518,11.521,.39,.294,.136,nickel,.038)
 F.box(bronze,0,4.417,.698,11.142,.176,.118)
 for(let k=-8;k<=8;k++)F.box(k%4?ink:lit,k*.643,4.464,.762,.337,.089,.059)
 F.path(ink,[[-2.212,4.49,.121],[-1.211,3.739,.299],[.807,3.529,.111],[2.329,4.361,.137]],.107,6)
 // Separate bands on the two static carriers and a spare beside the crane.
 carrier(F,3.697,.047,.317,2.534,1.258,1.918,bronze,lit)
 carrier(F,3.938,1.453,-.026,2.072,1.737,1.447,p.body,p.rim)
 carrier(F,-3.731,.041,.219,2.326,.81,1.681,p.body,honey)
 yield
 drive('Тележка грузового моста',-3.817,3.512,-4.512,G=>{
  G.plate(steel,0,.831,-.341,2.403,.657,1.488,.176,nickel,.079)
  G.plate(brass,0,.841,.412,1.914,.513,.376,.098,copper,.044)
  G.box(ink,0,.834,.606,1.063,.209,.081)
  G.box(lit,0,.816,.657,.716,.066,.046)
  for(const q of sides)pivot(G,q*.989,.841,.503,.21,graphite)
 },(g,m,t)=>{g.position.x=-3.767+.239*sin(t*.614)})
 yield
 drive('Грейфер и груз',-3.817,3.519,-4.512,G=>{
  G.lid(copper,0,.064,0,2.286,.303,1.362,.196,brass,.054)
  G.plate(ink,0,.088,.717,1.467,.291,.176,.09,steel,.044)
  for(let k=-2;k<=2;k++)G.box(k%2===0?honey:nickel,k*.211,.073,.83,.116,.094,.029)
  for(const q of sides){
   const u=q*.89
   G.rod(steel,[u,.164,0],[u,1.316,-.183],.107,.11,6)
   G.rod(ink,[u,-.099,.517],[u*1.173,-.619,.289],.178,.167,5)
   G.box(steel,u*1.143,-.507,.136,.261,.386,.76)
   pivot(G,u,.031,.669,.147)
  }
  carrier(G,0,-1.685,0,1.911,1.314,1.291,marine,lit)
 },(g,m,t)=>{g.position.x=-3.767+.239*sin(t*.614);g.position.y=3.128+.341*cos(t*1.018)})
}
function antenna(F,r,accent){
 const {B}=F,n=16
 function point(j,R,dy=0){
  const t=tau*j/n
  return [r*sin(t)*R,r*(.38*R*R+dy),r*cos(t)*R]
 }
 for(let j=0;j<n;j++){
  const paint=j%3===0?nickel:0x7696a2
  for(let k=0;k<4;k++){
   const a=k*.25,b=(k+1)*.25
   const A=point(j,a),C=point(j+1,a),D=point(j+1,b),E=point(j,b)
   if(k===0)B.tri(paint,A,D,E)
   else B.quad(paint,A,C,D,E)
   if(k===0)B.tri(graphite,point(j,a,-.086),point(j,b,-.086),point(j+1,b,-.086))
   else B.quad(graphite,point(j,a,-.086),point(j,b,-.086),point(j+1,b,-.086),point(j+1,a,-.086))
  }
  B.quad(steel,point(j,1),point(j+1,1),point(j+1,1,-.086),point(j,1,-.086))
  B.path(steel,[point(j,.131,.011),point(j,.331,.007),point(j,.688,.013),point(j,1,.011)],r*.012,4)
  if(j%4===0){
   B.rod(graphite,point(j,.814,.019),[0,1.056*r,0],.054*r,.031*r,6)
   B.rod(bronze,point(j,.818,.018),point(j,.747,.119),.077*r,.056*r,5)
  }
 }
 F.rim(accent,0,.386*r,0,r,.029*r,.029*r,0,tau,n,false,steel)
 F.stem(ink,0,.009,0,r*.177,r*.236,r*.163,8)
 F.stem(copper,0,1.063*r,0,.127*r,.184*r,.168*r,8)
 F.stem(accent,0,1.172*r,0,.143*r,.087*r,.098*r,8)
 F.stem(steel,0,1.241*r,0,.044*r,.097*r,.022*r,6)
}
function* signal(o){
 const {B,p,drive,lit}=o
 yield
 panel(o,1.842,-3.719,3.544)
 const C=frame(B,0,0,-4.884)
 C.plate(p.body,0,1.112,0,4.051,2.368,1.739,.317,steel,.133)
 C.plate(ink,0,.616,.941,3.597,.811,.27,.198,steel,.071)
 vents(C,-.617,.609,1.109,1.646,.419,4)
 pivot(C,.994,.621,1.051,.269,p.pale)
 // Phased receiving bank and its supporting mast.
 for(let k=-2;k<=2;k++){
  yield
  const u=k*.731,H=3.227+.894*cos(.811*k)
  C.turn(u,0,-.863,[[.114,.231],[H-.691,.323,graphite],[H-.614,.323,copper],
   [H-.106,.291,steel],[H,.214,p.pale],[H+.376,.118,ink],[H+.416,.119,lit],[H+.463,.073,steel]],7)
  const n=2+(k===0?2:0)
  for(let j=0;j<n;j++){
   const y=H+j*.178-.564
   C.box(j%2?p.pale:steel,u,y,-.624,.663-j*.071,.068,.168)
  }
 }
 for(const q of sides){
  yield
  const X=q*4.111,Z=-5.331,G=frame(B,X,0,Z)
  G.turn(0,0,0,[[-.267,1.271],[.163,1.389,steel],[.326,1.302,p.body],[.453,1.023,nickel],
   [.546,.843,graphite],[.647,.796,lit],[.754,.649,seal],[1.658,.437,p.body],
   [1.804,.567,bronze],[1.949,.466,steel],[2.123,.367,p.pale]],10)
  G.rim(copper,0,.413,0,1.144,.087,.164,.243,4.513,12,false,bronze)
  for(const d of sides){
   G.rod(graphite,[d*.942,.357,.437],[d*.396,1.763,.137],.128,.14,5)
   G.rod(steel,[d*.833,.471,.447],[d*.641,.964,.362],.158,.156,5)
   G.path(ink,[[d*.349,1.573,-.319],[d*.813,1.237,-.616],[d*1.137,.171,-.727],
    [d*1.391,-1.072,-.98]],.081)
  }
  drive(q<0?'Пеленгатор':'Приёмник',X,2.073,Z,F=>antenna(F,q<0?1.716:1.393,lit),(g,m,t)=>{
   g.rotation.set(.838+.107*cos(.771*t+q),q*.237,.338*sin(.736*t+q*2.07))
  })
  if(q>0){
   G.stem(ink,1.359,1.902,-.738,.172,3.69,.097,6)
   G.stem(steel,1.359,3.899,-.738,.096,2.379,.073,6)
   G.stem(lit,1.359,5.107,-.738,.112,.171,.071,7)
   for(let j=0;j<4;j++)G.box(j%2?p.pale:steel,1.359,3.796+j*.29,-.737,1.543-.263*j,.086,.091)
  }
 }
}

function reel(G,r){
 G.axle(ink,0,0,-.077,r,.196,r,21)
 G.rim(steel,0,0,.026,r,.121,.137,0,tau,22,true,nickel)
 G.rim(bronze,0,0,.053,r-.176,.117,.103,0,tau,21,true)
 G.rim(honey,0,0,.116,r-.194,.029,.047,.044,1.391,9,true)
 for(let j=0;j<5;j++){
  const a=j*tau/5,x=cos(a),y=sin(a)
  G.rod(steel,[x*r*.162,y*r*.162,.121],[x*r*.879,y*r*.879,.116],r*.143,r*.089,5)
  G.axle(ink,x*r*.721,y*r*.721,.192,.044,.061,.041,6)
 }
 pivot(G,0,0,.142,r*.273,graphite)
}
function* archive(o){
 const {B,p,drive,lit}=o
 yield
 panel(o,2.127,-3.591,3.892)
 const C=frame(B,0,0,-4.917)
 C.plate(graphite,0,1.214,-.18,4.676,3.029,1.696,.447,steel,.108)
 C.plate(steel,0,.838,.783,4.463,1.071,.473,.167,nickel,.091)
 C.plate(ink,0,.878,1.059,4.038,.694,.157,.109)
 for(let k=-13;k<=13;k++){
  yield
  const u=k*.137
  C.box(k%7?p.pale:lit,u,.877,1.171,.077,.124+.421*sin(k*1.41)**2,.09)
 }
 for(const q of sides){
  yield
  const u=q*1.841
  C.path(q<0?bronze:ink,[[u,.896,.031],[u,2.659,.148],[u*.893,3.027,.264],
   [u*.471,3.211,-.096],[u*.29,3.089,-.087]],.113)
 }
 const X=-4.046,Z=-4.951,F=frame(B,X,0,Z)
 F.plate(p.pale,0,1.973,-.144,2.841,4.09,1.527,.393,steel,.126)
 F.plate(felt,0,2.124,.706,2.354,3.417,.388,.246,graphite,.099)
 for(let k=0;k<2;k++){
  yield
  const h=1.374+k*1.537
  drive('Катушка записи',X,h,Z+1.061,G=>reel(G,.737),(g,m,t)=>{g.rotation.z=-t*(k===0?.391:.47)})
  joint(F,-.899,h,1.106,.102);joint(F,.928,h,1.106,.102)
 }
 for(const q of sides){
  yield
  F.path(q<0?bronze:0x78554c,[[.54*q,1.309,1.124],[.867*q,1.628,1.179],
   [.77*q,2.071,1.164],[.877*q,2.54,1.131],[.524*q,2.914,1.127]],.038,5)
  F.plate(nickel,q*1.191,2,.924,.146,3.015,.263,.072)
 }
 F.plate(steel,0,2.157,1.314,1.494,.234,.149,.061,nickel,.037)
 F.box(lit,0,2.166,1.403,.74,.071,.047)
 F.plate(ink,0,.33,.693,1.936,.289,.264,.098)
 for(let j=-2;j<=2;j++)F.box(j===1?honey:p.mark,j*.252,.367,.855,.166,.079,.114)
 // Empty and damaged tape drawers are recognisable from the missing
 // cartridges and loose lead. The reader moves along rails on the door.
 const R=frame(B,4.093,0,Z)
 R.plate(p.body,0,1.961,-.382,2.87,4.133,1.813,.271,steel,.095)
 R.plate(ink,0,1.832,.578,2.453,3.181,.221,.162)
 for(let j=0;j<6;j++){
  yield
  const v=.586+j*.491
  for(let k=-2;k<=2;k++){
   const u=k*.413
   if((j+2*k)%7===0)continue
   R.plate(j===1||k===1?bronze:steel,u,v,.856,.354,.426,.392,.044,nickel,.027)
   R.box(ink,u,v+.028,1.061,.234,.251,.041)
   R.box(j===k+2?honey:p.pale,u,v+.109,1.092,.133,.043,.033)
  }
  R.box(steel,0,v-.217,.915,2.283,.048,.327)
 }
 R.path(rust,[[-.032,.644,.698],[-.053,.383,1.126],[.304,.219,1.276],[.43,.327,1.146]],.047)
 for(const q of sides){
  yield
  R.rod(nickel,[q*1.224,.273,1.069],[q*1.224,3.691,1.069],.083,.078,6)
  pivot(R,q*1.111,3.682,.641,.174,brass)
 }
 vents(R,0,3.723,.786,1.535,.401,3,true)
 yield
 drive('Каретка архива',4.093,1.931,Z+1.202,G=>{
  G.plate(bronze,0,0,0,2.616,.213,.313,.092,copper,.041)
  G.box(lit,0,0,.174,2.032,.071,.074)
  G.plate(nickel,1.173,0,.082,.388,.463,.408,.103,steel,.064)
  pivot(G,1.173,0,.273,.136,marine)
 },(g,m,t)=>{g.position.y=1.854+1.231*sin(.817*t)})
}
function* breach(o){
 const {B,drive,lit}=o
 yield
 panel(o,1.293,-3.748,3.841)
 const F=frame(B,0,1.041,-5.509)
 F.plate(graphite,0,.046,.387,4.999,2.153,1.373,.551,steel,.152)
 F.plate(violet[2],0,-.517,1.064,4.259,.544,.561,.148,bronze,.051)
 for(let j=-4;j<=4;j++)F.box(j%3?honey:lit,j*.344,-.542,1.343,.192,.071,.036)
 F.rim(violet[2],0,.444,-.226,3.957,.576,.681,-.341,3.829,33,true,graphite)
 F.rim(brass,0,.444,.142,3.757,.108,.163,-.29,3.716,37,true,bronze)
 F.rim(violet[3],0,.444,.293,3.482,.327,.278,-.32,3.786,32,true,violet[0])
 F.rim(lit,0,.444,.449,3.414,.039,0,.234,2.671,31,true)
 for(const q of sides){
  yield
  pivot(F,q*3.582,.436,.254,.491,bronze)
  F.plate(steel,q*3.562,-.486,.063,1.109,1.497,.859,.193,graphite,.088)
  F.rod(bronze,[q*4.667,-1.167,-.218],[q*3.747,.447,-.259],.241,.204,5)
  for(let k=0;k<3;k++){
   const u=q*(2.944+k*1.079),z=-4.147-.683*k,H=1.377+.995*k
   F.turn(u,-1,z+5.51,[[-.27,.618],[.154,.664,graphite],[.271,.617,brass],
    [.398,.551,violet[1]],[.479,.514,lit],[.513,0,ink]],6)
   shard(B,u,.369,z,H,.681,.391*q,-.148,k+q,violet,5)
   F.rod(k===1?lit:violet[4],[u,-.128,z+5.786],[u+q*.244,H-.954,z+5.713],.084,.019,4)
  }
 }
 yield
 drive('Индуктор удержания',0,1.864,-5.309,G=>{
  for(let j=0;j<12;j++){
   const a=j*tau/12
   const pt=(t,r,d)=>[r*cos(t),r*sin(t),d]
   G.rim(j%2?bronze:graphite,0,0,0,3.233,.343,.193,a,.479,5,true,steel)
   G.rim(lit,0,0,.116,3.061,.059,0,a+.047,.31,5,true)
   const left=pt(a,2.937,.078),right=pt(a+.426,2.903,.113)
   const tip=pt(a+.751,1.169,.243),crest=pt(a+.517,2.193,.471)
   G.B.tri(j%3?violet[3]:violet[2],left,right,crest)
   G.B.tri(violet[1],left,crest,tip)
   G.B.tri(j%2?violet[4]:bronze,right,tip,crest)
   G.B.tri(violet[2],left,tip,right)
  }
 },(g,m,t)=>{g.rotation.z=.173*t})
 yield
 drive('Осколок в индукторе',0,2.693,-4.632,G=>{
  G.turn(0,0,0,[[-.564,0],[-.012,.464,violet[2]],[.079,.514,lit],[.178,.446,brass],
   [.893,0,violet[3]]],5)
  G.rim(lit,0,.094,0,.719,.047,.042,.148,4.831,21)
 },(g,m,t)=>{g.rotation.set(.219,.491*t,.337);g.position.y=2.776+.159*sin(.936*t)})
}

const places={shop:exchange,repair:infirmary,signal,ruin:archive,cache:freight,anomaly:breach}
export function* serviceBay(ctx){
 const {s,i,stat,animated}=ctx,{exit:t}=s.world,kind=s.kind,tint=paints[kind]
 const root=new T.Group();stat.add(root);root.position.set(t.x,t.y,t.z);root.name=s.world.port
 const B=kit(root),lit=light(tint)
 function drive(label,x,y,z,draw,step){
  const g=motor({stat:root,animated},x,y,z,draw,step)
  g.name=label
 }
 const metal=kind==='repair'?chalk:kind==='anomaly'?violet[4]:brass
 const o={root,ctx,B,kind,i,tint,lit,metal,drive,p:shade[i]}
 let mat
 try{
  foundation(o)
  yield* places[kind](o)
  yield
  terminal(o)
  yield
  mat=B.finish()
 }finally{if(!mat)B.cancel()}
 animated.push((t,p,dt,reduced,quality,busy=0)=>{
  mat.userData.stationPower.value=.842-.283*busy
 })
 ctx.glow(s.terminal.x,t.y+1.831,s.terminal.z,tint,1.546)
 ctx.portTint=tint
}
