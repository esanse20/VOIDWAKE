// Task hardware is tied to actual s.items. A used instrument leaves an
// empty cradle. A passing suit gets a clear sightline, including while
// standing inside an interaction point, which has no movement collider.
import * as T from '../vendor/three.module.min.js'
import {copies} from './stationStage.js'
import {frame,shade,sides,tau,ink,seal,graphite,steel,nickel,bone,copper,bronze,rust,glass,teal,ivory} from './stationHull.js'
import {light} from './deckKit.js'
import {coat} from './stationFinish.js'
import {missionGoals} from './missionsRender.js'
const {abs,min,max,sin,cos,PI}=Math
const liquid=coat(0x24ad9c,.18,.07,.34),enamel=coat(0x923423,.38,.28,.13)
const core=light(0xfe693e),heat=light(0xffad6a),cool=light(0x63efd1)
const clamp=v=>min(1,max(0,v))

function plinth(F,p){
 F.turn(0,0,0,[[.025,.679],[.071,.701,seal],[.157,.637,graphite],
   [.176,.621,p.pale],[.208,.531,steel],[.216,.45,bronze],[.216,0,ink]],12)
 for(let n=0;n<4;n++){
  const t=PI*n*.5+.722
  F.box(n===1?bronze:steel,sin(t)*.523,.194,cos(t)*.523,.197,.114,.169,t)
 }
}
// A pump throat in a pair of white ceramic clamps.
function sampler(F,p){
 plinth(F,p)
 F.turn(0,0,0,[[.171,.532],[.379,.46,graphite],[.506,.522,steel],
  [.591,.493,copper],[.594,.362,nickel],[.538,.32,seal],[.538,0,ink]],10)
 for(const q of sides){
  const u=q*.466
  F.cheek(steel,[[-.229,.412],[.189,.433],[.224,.663],[-.015,1.26],[-.192,1.11]],u,.172,graphite)
  F.rod(bone,[u,.497,.176],[u,1.247,-.033],.132,.084,6)
  F.axle(ink,u,.778,.211,.119,.162,.094,8)
  F.axle(copper,u,.778,.303,.066,.049,.054,7)
  F.path(bronze,[[u*.831,.208,-.201],[u,.476,-.284],[u,1.069,-.188],[u*.86,1.176,-.188]],.049)
 }
}
function sample(F){
 // Clear cap, liquid meniscus, two sprung latches and a carrying handle.
 F.turn(0,0,0,[[-.073,.241],[.08,.306,graphite],[.149,.287,copper],[.171,.247,teal],
  [.604,.248,liquid],[.662,.246,cool],[.765,.239,glass],[.81,.262,nickel],
  [.889,.321,graphite],[.956,.318,bone],[.998,.279,nickel],[1.003,.197,seal],[1.007,0,steel]],12)
 F.box(ivory,-.076,.409,.246,.044,.343,.023)
 for(const q of sides){
  F.box(steel,q*.282,.463,.024,.059,.792,.092)
  F.plate(q<0?bone:copper,q*.282,.739,.071,.089,.211,.058,.024,nickel,.017)
 }
 F.path(bone,[[-.153,.947,0],[-.137,1.084,0],[-.079,1.133,0],[.171,1.134,0],[.19,.949,0]],.056,5)
}

// Three visually identical lockers. Until the player tries the latch,
// no part of the shape, colour or movement can reveal which holds the key.
function locker(F,p){
 plinth(F,p)
 F.plate(graphite,0,.891,-.07,1.082,1.459,.539,.171,steel,.086)
 F.plate(ink,0,.973,.208,.866,.91,.092,.084,nickel,.029)
 F.box(seal,0,.929,.269,.563,.589,.041)
 F.lid(bone,0,1.626,-.093,1.059,.184,.593,.127,nickel,.046)
 F.lid(steel,0,1.728,-.108,.612,.053,.343,.052)
 F.box(copper,0,1.767,-.127,.334,.039,.127)
 for(const q of sides){
  F.box(bronze,q*.472,.829,.194,.103,1.151,.179)
  F.box(bone,q*.481,.824,.293,.123,.427,.07)
  F.axle(ink,q*.481,1.242,.288,.089,.071,.078,7)
 }
 for(let k=-1;k<=1;k++)F.box(steel,k*.173,.409,.253,.113,.087,.073)
}
function shutter(F){
 F.plate(bone,0,.421,.289,.79,.892,.117,.086,nickel,.043)
 F.plate(steel,0,.448,.343,.681,.763,.083,.086,graphite,.034)
 F.axle(ink,0,.482,.398,.265,.077,.254,10)
 F.rim(teal,0,.484,.443,.204,.069,.019,.081,tau,14,true,steel)
 F.axle(copper,0,.494,.449,.094,.051,.081,6)
 F.box(ink,0,.242,.431,.184,.238,.042)
 F.box(teal,0,.234,.459,.093,.239,.027)
}

// Paired jaws and one flat carriage with a slowly travelling light bank.
function scanner(F,p){
 plinth(F,p)
 F.stem(steel,0,.292,0,.436,.198,.4,10)
 F.stem(glass,0,.419,0,.351,.053,.331,10)
 for(const q of sides){
  const u=.523*q
  F.face(graphite,[[q*.249,.211],[q*.56,.212],[q*.656,.632],[q*.621,1.368],
   [q*.418,1.513],[q*.411,.641]],-.022,.389,steel)
  F.plate(bone,u,.941,.182,.195,.917,.108,.069,nickel,.027)
  F.box(ink,u,.953,.241,.077,.566,.069)
  F.rod(copper,[q*.389,.49,.014],[q*.414,1.263,.014],.048,.053,6)
  F.box(steel,q*.474,1.441,.012,.263,.173,.43)
  F.box(bone,q*.486,1.564,.033,.267,.121,.383)
  F.box(glass,q*.386,1.454,.181,.076,.112,.127)
  F.axle(copper,q*.443,.438,.248,.133,.154,.112)
 }
}
function beam(F){
 for(const q of sides){
  F.lid(steel,q*.368,0,0,.276,.198,.417,.047,nickel,.036)
  F.box(teal,q*.442,.038,.227,.221,.111,.048)
 }
 F.box(glass,0,-.013,.044,.624,.153,.127)
 F.box(teal,0,.004,.119,.664,.066,.05)
 F.box(cool,0,.06,.02,.624,.042,.083)
}

// A breakable orange power node. The socket and three external returns
// stay bolted down when its core has been shattered.
function socket(F,p){
 plinth(F,p)
 F.turn(0,0,0,[[.169,.494],[.287,.536,rust],[.371,.574,graphite],
   [.424,.559,copper],[.491,.531,seal],[.528,.471,steel],
   [.553,.402,bronze],[.403,.399,ink],[.404,0,graphite]],10)
 for(let k=0;k<3;k++){
  const t=k*tau/3+PI
  const C=frame(F.B,0,0,0,t)
  C.box(graphite,0,.389,.533,.281,.429,.227)
  C.plate(enamel,0,.493,.601,.203,.434,.113,.039,copper,.021)
  C.path(bronze,[[.041,.461,.529],[.023,.734,.476],[-.088,.831,.393],[-.092,.816,.31]],.077,5)
  C.rod(nickel,[-.072,.821,.417],[-.103,.772,.314],.105,.056,6)
 }
}
function rotor(F){
 F.turn(0,0,0,[[0,.289],[.086,.352,ink],[.166,.386,bronze],[.236,.361,core],
  [.311,.301,seal],[.887,.291,core],[.949,.375,enamel],[1.042,.351,graphite],
  [1.124,.303,copper],[1.146,.218,heat],[1.162,.166,seal],[1.169,0,core]],10)
 for(let k=0;k<5;k++){
  const a=k*tau/5
  const C=frame(F.B,0,0,0,a)
  C.box(graphite,0,.622,.327,.137,.679,.152)
  C.plate(enamel,0,.639,.394,.153,.638,.123,.048,copper,.027)
  C.box(heat,0,.845,.466,.059,.137,.037)
 }
 F.rim(core,0,1.052,0,.463,.092,.057,.086,tau,13,false,enamel)
}

// The exploration exit uses the actual terminal, not the service booths
// with their own counters. The two chevrons continue the sill direction.
function pedestal(F,p){
 plinth(F,p)
 F.lid(steel,0,.277,0,.936,.241,.704,.155,nickel,.047)
 F.cheek(graphite,[[-.247,.317],[.183,.317],[.227,.864],[-.006,1.172],[-.246,.994]],0,.665,p.pale)
 F.plate(p.rim,0,.642,.22,.486,.508,.133,.071,copper,.044)
 F.plate(ink,0,.622,.278,.234,.294,.083,.051,steel,.025)
 F.box(bronze,0,.629,.323,.127,.097,.083)
 for(const q of sides){
  const u=q*.339
  F.rod(nickel,[u,.297,.118],[u,1.176,-.068],.071,.082,6)
  F.rod(bronze,[u,.326,.125],[u,.551,.085],.098,.097,6)
 }
}
function panel(F){
 F.cheek(steel,[[-.409,.34],[.234,-.025],[.421,.147],[-.236,.541],[-.409,.517]],0,.979,graphite)
 for(const q of sides){
  const u=q*.452
  F.rod(bone,[u,.169,.38],[u,.542,-.267],.065,.071,6)
  F.rod(copper,[u,.331,.107],[u,.378,.02],.086,.086,6)
 }
 const point=(u,d,r)=>[u,.407-.6*d+r,d]
 const quad=(c,x,X,a,b,d,r)=>{
  F.B.quad(c,point(x,a,r),point(x,b,r),point(X,b+d,r),point(X,a+d,r))
 }
 quad(glass,-.416,.416,-.223,.362,0,0)
 for(let k=0;k<2;k++){
  const d=-.17+k*.179
  for(const q of sides)quad(k?teal:ivory,0,q*.256,d,d+.089,.127,.008)
 }
}

const parts={
 collect:['Образец',sampler,sample,.539],
 escape:['Ячейка',locker,shutter,.538],
 lasers:['Сканер',scanner,beam,.961],
 destroy:['Узел',socket,rotor,.436],
 terminal:['Выход',pedestal,panel,.982]
}
export function localGoals(s){
 if(s.mission)return s.items.filter(o=>o.kind!=='dock')
 return (s.items||[]).filter(o=>o!==s.target&&parts[o.kind]&&
  (o.kind!=='terminal'||!s.world?.port&&s.kind!=='vault'))
}
export function goals({s,i,stat,animated,ao}){
 if(s.mission)return missionGoals({s,i,stat,animated})
 const items=localGoals(s)
 if(!items.length)return
 const floor=(x,z)=>s.world?.floor(x,z)||0
 const pilot=new T.Vector3(),bank=copies(stat,animated,pilot)
 const palette=shade[i]
 const units=items.map(o=>{
  const [name,base,device,h]=parts[o.kind]
  const foot=bank.add(name+' • гнездо',B=>base(frame(B),palette),.79,.16)
  const head=bank.add(name+' • вставка',B=>device(frame(B)),.97,.11)
  const {x,z}=o,y=floor(x,z)
  if(!s.world)ao(x,z,2)
  foot.position.set(x,y,z);head.position.set(x,y+h,z)
  return {o,foot,head,x,y,z,h,lift:o.used?0:1}
 })
 animated.push((t,p,dt,reduced,quality,busy,cam)=>{
  const y0=floor(p.x,p.z)
  pilot.set(p.x,y0+.89,p.z)
  const u=cam?cam.position.x-p.x:.399,v=cam?cam.position.z-p.z:.917
  const dist=Math.hypot(u,v)||1
  const dx=u/dist,dz=v/dist,grade=cam?(cam.position.y-y0-.89)/dist:.8
  for(const m of units){
   const {x,y,z,h,foot,head,o}=m
   const along=(x-p.x)*dx+(z-p.z)*dz,side=abs((x-p.x)*dz-(z-p.z)*dx)
   const mask=clamp(min((1.097-side)*2.617,(along+.769)*2.12,(y-y0+1.794-grade*along)*1.71))
   const next=o.used?0:1
   m.lift=reduced?next:m.lift+(next-m.lift)*min(1,dt*14)
   // Near the pilot the housing sinks to shin height, leaving its
   // position and task marker readable. The game still owns interaction.
   const scale=1-.793*mask
   foot.scale.y=scale
   head.visible=m.lift>.033
   if(!head.visible)continue
   head.scale.y=scale*m.lift
   const scan=reduced||o.kind!=='lasers'?0:.361*sin(2.139*t)
   head.position.y=y+scale*(h+scan)*m.lift
   if(o.kind==='destroy')head.rotation.y=reduced?.236:t*.747
  }
 })
 bank.finish()
}
