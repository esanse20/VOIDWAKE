import {serviceBay} from './serviceBays.js'
import {motor,stand,pad} from './stationInstruments.js'
import {kit,light} from './deckKit.js'
import {lock} from './stationDoor.js'
import {frame,carrier,sides,tau,ink,seal,graphite,steel,nickel,bone,copper,bronze,glass,teal,honey,ivory,joint} from './stationHull.js'
const {cos,sin,PI}=Math
const violet=light(0xe9a1ff),water=light(0x67d9ff)

function scanner(ctx,F,o,y){
 const {x,z}=o,{box,plate,rod}=F
 stand(F,.553,teal)
 F.turn(0,0,0,[[.154,.349],[.349,.321,graphite],[.54,.254,bone],
   [1.122,.197,seal],[1.179,.314,copper],[1.291,.269,graphite],[1.355,.231,teal],[1.356,0,glass]],8)
 plate(steel,0,.783,.234,.378,.679,.193,.07,nickel,.035)
 box(ink,0,.829,.336,.187,.412,.044)
 box(teal,0,.889,.361,.081,.224,.025)
 for(const q of sides){
  rod(copper,[q*.262,.26,-.061],[q*.193,1.121,-.106],.063)
  F.axle(seal,q*.275,1.031,.076,.148,.141,.129)
  F.axle(nickel,q*.275,1.031,.17,.078,.073,.057,6)
 }
 motor(ctx,x,y+1.207,z,R=>{
  for(const q of sides){
   R.face(bone,[[q*.113,.046],[q*.287,.03],[q*.561,.42],[q*.433,.618],[q*.318,.412]],0,.179,steel)
   R.rod(graphite,[q*.161,.036,.091],[q*.382,.433,.117],.072,.053)
   R.rod(teal,[q*.434,.524,.043],[q*.469,.617,.041],.074,.039)
  }
  R.rim(water,0,.449,0,.383,.038,0,0,tau,16)
  R.stem(teal,0,.279,0,.064,.42,.032,6)
 },(g,m,t,dt,reduce,busy)=>{
   g.rotation.y=o.used?.38:.47+.608*sin(.957*t)
   g.scale.y=o.used?.357:1
   m.userData.stationPower.value=o.used?.09:.93-.08*busy
 })
}
function switchgear(ctx,F,o,y){
 const {x,z}=o
 stand(F,.619,honey)
 F.plate(graphite,0,.967,-.149,1.081,1.543,.5,.136,steel,.059)
 F.plate(seal,0,1.112,.105,.824,1.06,.124,.127,nickel,.036)
 for(let q of sides){
  F.box(copper,q*.405,1.066,.197,.089,1.131,.147)
  F.box(bone,q*.396,.561,.247,.129,.371,.12)
  F.box(bone,q*.396,1.606,.222,.129,.214,.12)
  F.path(ink,[[q*.32,.23,-.063],[q*.54,.351,-.071],[q*.549,1.481,-.203],[q*.317,1.665,-.219]],.062)
 }
 for(let k=-1;k<=1;k++){
  const u=k*.181
  F.box(steel,u,1.028,.19,.132,.866,.106)
  F.box(honey,u,1.197,.248,.082,.442,.047)
 }
 F.lid(bone,0,1.754,-.133,.98,.174,.555,.108,nickel,.029)
 motor(ctx,x,y+1.12,z+.293,R=>{
  for(const q of sides)R.rod(graphite,[q*.226,0,0],[q*.261,.316,.119],.059)
  R.rod(honey,[-.287,.316,.119],[.287,.316,.119],.084,.084,8)
 },(g,m)=>{g.rotation.x=o.used?2.45:.084;m.userData.stationPower.value=o.used?.17:1})
}
function recorder(F){
 stand(F,.514,teal)
 F.plate(graphite,0,.663,-.012,.47,.851,.371,.107,steel,.046)
 F.path(bronze,[[-.2,.214,0],[-.308,.452,-.051],[-.292,.96,-.074],[-.186,1.127,-.021]],.052)
 F.box(bone,0,.597,.184,.307,.36,.078)
 F.box(seal,0,.693,.226,.164,.101,.031)
 F.plate(steel,0,1.223,-.027,1.094,.718,.442,.128,nickel,.06)
 F.plate(ink,0,1.262,.199,.913,.417,.108,.061,graphite,.034)
 for(let k=-4;k<=4;k++){
  const w=.063+.223*cos(k*2.21+.917)**2
  F.box(teal,.084*k,1.25,.262,.048,w,.037)
 }
 for(const q of sides)F.stem(q>0?copper:steel,q*.304,1.586,-.056,.155,.104,.158,10)
 F.box(bone,0,.996,.222,.41,.068,.092)
}

function chime(ctx,F,o,y){
 stand(F,.72,honey)
 F.turn(0,0,0,[[.163,.561],[.51,.375,bronze],[.746,.31,graphite],[.814,.446,copper],
  [1.017,.459,steel],[1.086,.352,nickel],[1.09,.284,honey],[1.096,0,ink]],9)
 for(const q of sides){
  F.rod(graphite,[q*.475,.29,0],[q*.42,1.02,0],.094,.067)
  F.rod(honey,[q*.422,.787,0],[q*.42,.963,0],.054,.049)
 }
 motor(ctx,o.x,y+1.975,o.z,R=>{
  R.turn(0,0,0,[[-.663,0],[-.057,.349,copper],[.069,.369,honey],[.629,0,ivory]],5)
  for(let k=0;k<3;k++){
   const a=k*tau/3+.12
   R.rim(k===1?honey:bone,0,0,0,.819,.088,.109,a,1.61,8,true,bronze)
  }
 },(g,m,t)=>{g.position.y=y+1.989+.083*sin(1.7*t);g.rotation.y=t*.66;g.rotation.z=t*.39;g.visible=!o.used})
 const flare=ctx.glow(o.x,y+1.94,o.z,0xff9634,2.69)
 ctx.animated.push(()=>{flare.visible=!o.used})
}
function cases(ctx,F,o,y){
 const med=o.kind==='med',cache=o.kind==='cache',c=cache?violet:teal
 carrier(F,0,.034,0,1.252,.761,.996,med?bone:cache?steel:bronze,c)
 if(cache){
  F.plate(graphite,0,.706,.522,.541,.515,.131,.091,nickel,.031)
  F.rim(violet,0,.689,.592,.171,.048,.035,0,tau,12,true)
  motor(ctx,o.x,y+.803,o.z-.366,R=>{
   R.lid(graphite,0,.071,.37,1.264,.202,.996,.136,steel,.033)
   R.lid(seal,0,.196,.38,.899,.102,.69,.095,copper,.027)
   for(let q of sides)R.box(violet,q*.242,.263,.373,.104,.04,.419)
   R.box(nickel,0,.244,.38,.162,.065,.247)
  },(g,m)=>{g.rotation.x=o.used?-1.139:0;m.userData.stationPower.value=o.used?.04:o.locked?.39:1})
 }else{
  F.lid(med?teal:steel,0,.895,0,.531,.079,.114,.036)
  if(med){
   F.lid(teal,0,.918,0,.127,.072,.494,.036)
   F.box(ink,0,.469,.571,.377,.345,.033)
   F.box(teal,0,.464,.594,.353,.096,.062)
   F.box(teal,0,.463,.596,.091,.301,.059)
  }else F.path(ink,[[-.346,.852,.04],[-.243,1.016,.017],[.243,1.016,.017],[.346,.852,.04]],.059)
 }
}
function secret(F){
 const r=1.255
 F.lid(seal,0,.042,0,2.766,.082,.819,.176,steel)
 for(let q of sides){
  F.box(bronze,q*.947,.211,0,.378,.376,.611)
  F.rod(steel,[q*.87,.173,0],[q*1.193,.737,0],.148,.111)
 }
 for(let k=0;k<8;k++){
  const a=k*PI*.25+.032
  F.rim(k%2?graphite:steel,0,1.373,0,r+.107,.227,.259,a,.726,5,true,ink)
  F.rim(violet,0,1.373,.143,r+.023,.051,0,a,.701,5,true)
  F.rim(violet,0,1.373,.085,r-.196,.033,0,a,.692,5,true)
  const t=a+.342
  joint(F,r*cos(t),1.373+r*sin(t),.149,.119)
 }
}

export function landmarks(ctx){
 for(const _ of landmarkSteps(ctx)){}
}
export function* landmarkSteps(ctx){
 const {stat,s,pilot,animated}=ctx,w=s.world,b=kit(stat,true)
 try{
  if(!ctx.cell||ctx.cell.k==='out'){
   if(w.port)yield* serviceBay(ctx)
   else lock(ctx,b)
  }
  for(const o of [...w.sites,...(s.secret?[s.secret]:[])]){
   if(o.express)continue
   yield
   const {x,z,kind}=o,y=w.floor(x,z)
   b.zone(x,z)
   const F=frame(b,x,y,z)
   if(o===s.secret)secret(F)
   else if(kind==='lift')pad(F,water)
   else if(kind==='beacon')scanner(ctx,F,o,y)
   else if(kind==='echo')chime(ctx,F,o,y)
   else if(kind==='record')recorder(F)
   else if(kind==='relay')switchgear(ctx,F,o,y)
   else cases(ctx,F,o,y)
  }
  b.finish(pilot,animated)
 }finally{b.cancel()}
}
