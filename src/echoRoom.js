// The same five physical assemblies are shown in the annex and on the
// turntable in the codex. Local +z faces the observer. The pedestal ends at
// z=-3, outside the playable tile, and its centre is aligned to the turntable.
import * as T from '../vendor/three.module.min.js'
import {emptyArmor} from './hero.js'
import {kit,light,cutaway} from './deckKit.js'
import {pad} from './stationInstruments.js'
import {frame,shade,sides,tau,ink,steel,nickel,graphite,glass,copper,bronze,rust,bone,teal,ice,honey,ivory,pivot,joint} from './stationHull.js'
import {blue,violet,leaf,pine,mint,vein,bark,bloom,vine,spore,shard,loom,leaflet,sac,polar} from './stationForms.js'
import {fragments} from '../data/transmissions.js'
const {cos,sin,PI}=Math
const dirs=[[0,-1],[-1,0],[1,0],[0,1]]
const Z=-4.257
function supports(F,p,i){
 F.lid(ink,0,-.196,0,5.936,.724,2.369,.267,steel,.091)
 F.lid(p.body,0,.107,0,5.877,.27,2.331,.292,nickel,.054)
 F.lid(graphite,0,.251,0,5.343,.087,1.94,.274,steel,.038)
 F.box(steel,0,.14,1.149,4.939,.153,.106)
 for(let k=0;k<8;k++)F.box(k===7?honey:bronze,(k-3.5)*.564,.143,1.21,.464,.052,.041)
 for(const q of sides){
  const u=q*2.669
  F.plate(p.pale,u,.113,1.011,.303,.431,.237,.061,steel,.042)
  joint(F,u,.077,1.129,.098)
  F.rod(steel,[u,-.067,.654],[u,-.057,-.699],.113,.113,6)
  if(i===2||i===4)continue
  const H=i===0?2.978:i===1?1.405:3.413
  F.plate(graphite,u,H*.5,-.724,.411,H,.528,.097,steel,.046)
  F.box(copper,u,H*.594,-.446,.217,H*.673,.108)
  F.box(honey,u,H*.733,-.387,.089,H*.214,.031)
  pivot(F,u,H-.177,-.383,.146,p.pale)
 }
}
function isolation({B,F,p}){
 // Imported capsules share a cap and one high-pressure manifold. The eighth
 // has a copper cap, separate feed, irregular weld bead and reinforcing straps.
 F.plate(ink,-.349,1.57,-.731,4.698,2.747,.409,.221,steel,.067)
 F.plate(p.body,-.364,3.396,-.244,4.791,.513,.803,.139,nickel,.049)
 F.rod(copper,[-2.533,3.213,.097],[1.813,3.213,.097],.103,.097)
 for(let j=0;j<8;j++){
  const last=j===7,U=(j-3.5)*.674,D=.094+.021*(j-3.5)**2
  const shell=last?bronze:p.pale,lamp=last?honey:teal
  const G=frame(B,U,0,Z+D)
  G.turn(0,0,0,[[.281,.243],[.343,.332,graphite],[.491,.333,shell],[.528,.311,copper],
   [.658,.298,ink],[.772,.269,steel],[2.329,.268,glass],[2.44,.311,steel],
   [2.523,.318,lamp],[2.677,.327,shell],[2.826,.298,last?rust:bone],
   [2.897,.201,graphite],[2.921,0,ink]],9)
  G.plate(last?0x86412a:0x1d5158,0,1.568,.226,.389,1.621,.173,.091,steel,.032)
  G.plate(ink,0,1.573,.338,.284,1.291,.079,.081)
  G.plate(last?rust:p.mark,0,1.598,.384,.219,.896,.051,.056)
  for(const q of sides){
   G.rod(steel,[q*.237,.623,.181],[q*.237,2.411,.161],.056,.059,5)
   G.rod(shell,[q*.239,.849,.238],[q*.235,1.511,.211],.038,.037,5)
  }
  G.box(lamp,0,2.189,.394,.156,.036,.034)
  G.box(lamp,0,.966,.379,.148,.053,.038)
  G.path(last?copper:graphite,[[0,2.861,0],[0,3.036,-.007],[last?.153:0,3.142,-.139],
   [last?.234:0,last?3.14:3.243,-.399]],.079,6)
  if(last){
   G.plate(rust,0,3.19,-.461,.713,.461,.529,.111,bronze,.071)
   G.path(copper,[[.247,3.127,-.336],[.392,2.699,.127],[.359,1.746,.237],[.271,.397,.437]],.068)
   for(let j=0;j<4;j++)G.plate(j%2?steel:bronze,0,1.159+j*.266,.444,.589,.109,.089,.027)
   for(let k=0;k<6;k++){
    const u=(k-2.5)*.083
    G.axle(k%2?ivory:copper,u,2.651+.028*sin(3.819*k),.292-.65*u*u,.049,.107,.041,5)
   }
   for(const v of [3.116,3.249])G.rim(honey,0,v,-.172,.093,.033,.018,0,tau,8,true)
  }else{
   G.stem(nickel,0,3.073,-.076,.099,.098,.103,6)
   G.box(steel,0,3.409,.141,.493,.208,.191)
   G.box(p.mark,0,3.417,.261,.287,.066,.049)
  }
 }
}

function glacier({B,F,p,g}){
 const y=2.004
 // Two banks of four narrow bunks appear in the dark glass. The folded
 // ochre jacket is on the last one, as described in the existing recording.
 F.turn(0,y,-.273,[[-.416,1.573],[-.273,1.724,steel],[-.107,1.758,p.body],
  [.241,1.722,p.pale],[.328,1.597,nickel],[.384,1.483,graphite],
  [.327,1.331,blue[3]],[.229,1.229,blue[0]],[.233,0,glass]],28,PI/28,true)
 F.rim(ice,0,y,.131,1.493,.059,.067,0,tau,36,true,blue[2])
 for(let j=0;j<12;j++){
  const a=j*PI/6
  F.rim(j%3?p.body:steel,0,y,.084,1.722,.174,.201,a+.061,.374,4,true,blue[1])
  const u=1.617*cos(a+.216),v=y+1.617*sin(a+.216)
  F.axle(j%3?blue[4]:copper,u,v,.176,.076,.087,.063,5)
 }
 for(let q of sides){
  const u=q*.516
  for(let k=0;k<4;k++){
   const h=y+.688-.453*k,X=u*(k===0||k===3?.907:1),jacket=k===3&&q>0
   F.plate(jacket?0xd07935:blue[3],X,h,.087,.779,.261,.132,.047,blue[1],.031)
   F.box(blue[5],X+.201*q,h+.018,.161,.168,.164,.052)
   F.box(blue[0],X,h-.078,.164,.684,.068,.071)
   F.box(blue[4],X,h-.128,.196,.816,.041,.093)
   if(jacket){
    F.rod(bronze,[X-.039,h+.084,.161],[X+.147,h-.031,.192],.054,.031,4)
    F.box(honey,X-.139,h+.069,.191,.081,.029,.041)
   }
  }
  const X=q*1.593
  F.rod(graphite,[X,.342,0],[X*1.107,y,.176],.209,.151,6)
  pivot(F,X*1.074,y,.071,.276,blue[1],steel)
  F.path(copper,[[X*.314,.268,.526],[X*.701,.435,.514],[X*.871,.914,.396],[X,1.559,.112]],.078,6)
  for(let k=0;k<4;k++){
   const U=q*(2.356-.238*k),H=1.19+.674*k+.413*sin(k*1.779)
   shard(B,U,.189,Z-.179-.114*k,H,.511,.319*q,-.281,q*k*.913,blue,5)
   shard(B,U,.169,Z+.491,.57+.423*sin(k*1.264),.314,-.123*q,.097,k,blue,4)
  }
  F.rod(p.pale,[q*.381,3.443,.067],[q*.459,2.866,.271],.111,.012,5)
 }
 const lens=new T.Mesh(new T.SphereGeometry(1.321,24,11),
  new T.MeshStandardMaterial({color:0x7dbad3,roughness:.207,metalness:.27,opacity:.216,
   transparent:true,depthWrite:false,emissive:0x142a37}))
 lens.name='Линза ледяного зеркала';lens.scale.z=.16;lens.position.set(0,y,Z+.349)
 g.add(lens)
}

function cradle({B,F,p}){
 F.turn(0,0,0,[[.274,1.08],[.316,1.117,graphite],[.407,1.082,bronze],[.667,1.042,p.body],
  [.717,1.139,p.pale],[.817,1.171,steel],[.911,1.016,p.mark],[.917,0,pine]],12)
 // A coaxial pickup, split where a new root has grown around the braid.
 F.stem(ink,0,1.402,-.611,.243,2.046,.204,7)
 F.rim(copper,0,2.249,-.519,1.704,.146,.119,-.178,4.111,28,true,bronze)
 F.rim(vein,0,2.249,-.551,1.479,.087,.104,.329,2.917,21,true,bark)
 F.rim(mint,0,2.249,-.473,1.307,.047,.049,.847,1.867,14,true)
 for(let j=0;j<13;j++){
  const a=j*.219+.226,u=1.779*cos(a),v=2.249+1.779*sin(a),h=.169+.213*sin(a*7)**2
  F.rod(j===5?spore:p.pale,[u,v,-.511],[u*(1+h*.516),v+h,-.517],.057,.042,4)
 }
 for(let q of sides){
  const u=q*1.713
  F.stem(steel,u,.459,0,.736,.409,.571,8)
  F.stem(p.mark,u,.718,0,.644,.151,.671,8)
  F.stem(pine,u,.827,0,.567,.079,.488,8)
  F.path(leaf,[[u,.577,.331],[u*.87,1.429,.269],[u*1.184,2.288,.336],[u*1.096,2.981,.163,.61]],.193,6)
  F.path(vine,[[u,.792,.267],[u*1.181,1.141,.288],[u*1.304,2.131,.421],[u*1.144,2.86,.383,.489]],.129)
  F.path(copper,[[u,.577,.456],[u*.847,.702,.658],[u*.711,1.318,.682],[u*.411,1.316,.223]],.068)
  for(let n=0;n<3;n++){
   const h=1.376+n*.594,X=u+q*.244*sin(1.539*n)
   for(let j=0;j<4;j++){
    const a=j*PI/2+q*.184
    leaflet(B,X,h,Z+.181,a,.491+.163*n,.538+.314*cos(a*3),.261,j%3?leaf:bark,pine,j%3?mint:vein,.273)
   }
   if(n===2){
    sac(B,X,h,Z+.148,.312,.794,bloom,vine)
    F.stem(spore,X,h+.797,.129,.114,.216,.072,6)
   }
  }
 }
 for(let j=0;j<11;j++){
  const a=tau*j/11
  leaflet(B,...polar(0,.886,Z,a,.28),a,.922,.941+.423*sin(3*a),.419,j%2?leaf:bark,pine,j%2?mint:vein,.486)
 }
 sac(B,0,1.376,Z,.673,1.458,bloom,vine,10)
 for(let j=0;j<7;j++){
  const a=tau*j/7
  loom(B,0,.896,Z,1.928,.761,a,j%2?pine:bark)
  const low=polar(0,2.443,Z,a,.472),tip=polar(0,3.027+.174*sin(a*3),Z,a+.23,.318)
  B.rod(vein,low,tip,.074,.057,5)
  B.rod(spore,tip,[tip[0],tip[1]+.137,tip[2]],.071,.041,5)
 }
}

// One shell from the current expedition suit is reused by all three forms.
// The rack holds the torso at the waist, leaving both shoulder pivots free.
function emptySuits({F,p,g}){
 const shell=emptyArmor()
 const models=new T.InstancedMesh(shell.geometry,shell.material,3)
 models.name='Пустые формы · три места'
 const pose=new T.Object3D()
 F.plate(ink,0,1.94,-.666,5.576,3.628,.379,.326,steel,.136)
 F.plate(p.mark,0,3.689,-.292,5.721,.401,1.175,.098,copper,.074)
 F.box(nickel,0,3.724,.329,4.897,.071,.091)
 F.plate(graphite,0,.673,-.417,5.48,.63,1.213,.163,steel,.081)
 for(let j=-1;j<=1;j++){
  const X=j*1.693,h=j===0?1.611:1.524,lamp=j===0?honey:teal
  const G=frame(F.B,X,0,Z+.117)
  G.plate(j===0?p.body:graphite,0,2.019,-.492,1.512,2.787,.262,.256,steel,.056)
  G.turn(0,0,0,[[.419,.697],[.703,.627,graphite],[.813,.636,steel],[.871,.593,bronze],
    [.986,.379,ink],[1.028,.413,lamp],[1.214,.357,steel],[1.456,.274,graphite]],10)
  G.plate(ink,0,.613,.691,1.086,.362,.313,.113,steel,.045)
  G.box(lamp,0,.631,.857,.469,.074,.056)
  G.lid(steel,0,3.397,-.061,1.497,.246,.906,.129,nickel,.054)
  G.box(lamp,0,3.31,.397,.721,.071,.091)
  for(let q of sides){
   const u=q*.734
   G.rod(steel,[u,.868,-.129],[u,3.276,-.164],.068,.068,7)
   G.rod(copper,[u,2.406,-.171],[u,3.19,-.156],.092,.096,6)
   G.path(q<0?bronze:ink,[[u*.671,3.343,-.178],[u*.612,2.924,-.234],[u*.358,2.716,-.339],[u*.316,2.621,.074]],.065)
   pivot(G,u,2.463,-.018,.113,p.mark,steel)
   G.rod(graphite,[u,2.444,-.079],[u*.778,2.116,.019],.067,.084,5)
   G.plate(steel,u*.858,2.173,.042,.192,.287,.172,.051,nickel,.032)
  }
  pose.position.set(X,h,Z+.28)
  pose.rotation.set(0,-j*.121,0)
  pose.scale.setScalar(1.289)
  pose.updateMatrix()
  models.setMatrixAt(j+1,pose.matrix)
 }
 g.add(models)
}

function beacon({B,F,p}){
 const core=light(0xe4beff)
 F.turn(0,0,0,[[.242,1.034],[.347,1.18,violet[1]],[.429,1.146,p.pale],[.633,.772,violet[2]],
  [.691,.711,bronze],[.842,.519,steel],[.937,.461,honey],[.993,.418,graphite],[1.156,0,bronze]],8)
 for(const q of sides){
  for(let k=0;k<3;k++){
   const u=q*(1.558+.449*k),H=1.38+.723*k+.279*sin(k+q)
   const z=Z-.383+.192*k
   shard(B,u,.284,z,H,.436,q*.191,-.161,k+q,violet,5)
   B.rod(p.pale,[u,.469,z+.291],[u+q*.157,H+.042,z-.089],.093,.027,4)
  }
  F.rim(bronze,0,2.199,-.357,2.184,.073,.081,q>0?-.477:PI-.671,1.149,9,true)
  F.rod(steel,[q*1.842,.388,.497],[q*.456,.833,.041],.193,.177,5)
  F.path(bronze,[[q*2.561,.387,.771],[q*1.494,.474,.763],[q*1.138,1.115,.273],[q*.847,1.411,.087]],.086)
 }
 // Seven responding pickups around a split emitter.
 for(let j=0;j<7;j++){
  const a=j*tau/7+.213
  const G=frame(B,0,2.268,Z,a*.064)
  G.rim(j%2?p.pale:violet[3],0,0,0,1.633,.184,.198,a,.756,7,true,bronze)
  G.rim(j%3?honey:core,0,0,.112,1.559,.051,.041,a+.072,.516,6,true)
  const X=1.583*cos(a+.357),Y=1.583*sin(a+.357)
  G.axle(ink,X,Y,.161,.141,.174,.151,7)
  G.axle(ivory,X,Y,.251,.086,.117,.077,6)
 }
 const axis=frame(B,0,2.263,Z,.951)
 axis.rim(p.pale,0,0,0,1.326,.083,.086,.139,5.671,32,true,bronze)
 F.turn(0,0,0,[[1.192,0],[1.981,.53,violet[2]],[2.109,.641,bronze],[2.194,.593,p.pale],
  [2.216,0,ink]],5,PI*.13)
 F.turn(0,0,0,[[2.363,0],[2.365,.638,core],[2.401,.699,honey],[2.487,.631,bronze],
  [3.586,0,violet[3]]],5,PI*.34)
 F.rim(core,0,2.281,0,.866,.067,.037,.067,5.861,19)
 F.stem(honey,0,2.291,0,.513,.141,.468,7)
}

export function exhibit(g,i){
 const B=kit(g),F=frame(B,0,0,Z),p=shade[i]
 g.name=fragments[i][0]
 supports(F,p,i)
 const mount=[isolation,glacier,cradle,emptySuits,beacon][i]
 mount({B,F,p,g})
 return B.finish()
}
export function echoRoom(ctx,pilot){
 const {s,stat,animated,i}=ctx,w=s.world
 if(!w.echo)return
 const q=w.echo,t=w.tileAt(q.x,q.z),Y=t.y
 const [dx,dz]=dirs.find(([a,b])=>!w.tileAt(t.x+a*6,t.z+b*6))||[0,1]
 const g=new T.Group();stat.add(g)
 g.position.set(t.x,Y,t.z);g.rotation.y=Math.atan2(-dx,-dz)
 const mat=exhibit(g,i)
 if(dx>0||dz>0)g.scale.y=.61
 g.traverse(o=>{if(o.isMesh)cutaway(o.material,pilot)})
 const exit=new T.Group()
 exit.position.set(w.express.x,Y,w.express.z)
 exit.name=w.express.name
 exit.scale.set(.841,1,.841)
 stat.add(exit)
 const f=kit(exit)
 pad(frame(f),honey,true)
 const lit=f.finish()
 exit.visible=false
 animated.push((t,p,dt,reduced,quality,busy=0)=>{
  exit.visible=q.used
  const signal=q.used&&!reduced?.073*sin(2.46*t):0
  mat.userData.stationPower.value=(q.used?.694:.97)*(1-.29*busy)
  lit.userData.stationPower.value=1+signal
 })
}
