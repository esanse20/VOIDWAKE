import {copies} from './stationStage.js'
import {light} from './deckKit.js'
import {frame,carrier,shade,ink,seal,graphite,steel,nickel,bone,copper,bronze,honey,ivory,glass} from './stationHull.js'
import {shard,leaflet,sac,blue,violet,vine,bark,vein,leaf,pine,mint,spore} from './stationForms.js'
const {abs,PI,cos,sin,min,max,round}=Math
const TAU=2*PI,sides=[-1,1]
const black=0x060c16,charcoal=0x192330,iron=0x415669,alloy=0x899aa4,white=0xe6dec9
const rust=0xaa542c,brass=0xc68743,amber=light(0xff7c39),cream=light(0xffedb5),teal=light(0x55ffe9)
const circle=(x,y,z,a,r)=>[x+r*sin(a),y,z+r*cos(a)]

// A hanging air scrubber. Dark aerofoils turn below a fixed split guard.
// The third pod has shed a leaf of its shroud, exposing the return lines.
function reactor({lum,edge,skin},serial){
 const p=shade[0]
 function body(B){
  const F=frame(B)
  F.turn(0,0,0,[[-7.74,1.31],[-3.14,1.49,seal],[-2.63,1.67,steel],
   [-2.49,1.68,bronze],[-2.47,1.49,bronze],[-1.39,1.49,graphite],
   [-1.17,1.88,steel],[-.936,1.98,p.body],[-.59,1.94,seal],[-.487,1.889,bronze],
   [.696,1.892,p.body],[.817,1.814,graphite],[1.128,1.908,nickel],[1.277,1.854,steel],
   [1.341,1.699,bone],[1.322,1.479,graphite],[1.117,1.389,seal],[.988,1.327,ink],[.988,0,ink]],16)
  const broken=serial%3===0
  for(let k=0;k<8;k++){
   const a=k*TAU/8
   const C=frame(B,0,0,0,a)
   const {box,plate,path,rod}=C
   if(k===1&&broken||k===5){
    plate(ink,0,.178,1.897,.997,1.19,.166,.12,steel,.052)
    for(let j=-1;j<=1;j++){
     const u=j*.226
     path(j?bronze:steel,[[u,-3.66,1.471],[u,-1.69,1.656],[u,-.793,2.073],[u,.283,2.076],[u,.621,1.891]],.092)
     box(j===0?amber:edge,u,-.069,2.182,.126,.184,.076)
    }
   }else{
    plate(k%3===0?bone:skin,0,.241,1.872,1.144,1.219,.247,.156,nickel,.054)
    plate(ink,0,.334,2.009,.714,.741,.098,.099,steel,.029)
    for(let n=-1;n<=1;n++)box(n||k%2?edge:lum,0,.342+n*.171,2.061,.52,.072,.077)
   }
   box(graphite,.628,.066,1.877,.166,1.594,.25)
   box(k%3===2?bronze:p.pale,.631,.533,1.987,.194,.41,.136)
   box(k%2===0?lum:edge,.628,.003,2.009,.117,.18,.082)
   if(k%2===0){
    rod(steel,[.537,-2.083,1.878],[.537,.066,1.866],.109,.109,6)
    rod(copper,[.537,-1.198,1.878],[.537,-.877,1.872],.159,.168,6)
   }
   const u=a+.027
   if(k===0&&broken)continue
   F.rim(k%3===0?p.body:p.rim,0,1.35,0,2.063,.382,.246,u,.729,4,false,graphite)
   F.rim(k===2&&broken?rust:steel,0,1.48,0,1.987,.116,0,u+.087,.55,4)
   F.rim(k%3===1?amber:lum,0,1.487,0,1.863,.043,0,u+.181,.254,3)
  }
  F.rim(steel,0,1.404,0,1.651,.132,.096,0,TAU,22,false,graphite)
  F.rim(lum,0,1.451,0,1.499,.026,0,0,TAU,22)
  if(serial%2===0){
   for(let q of sides){
    const u=q*1.553
    F.box(graphite,u,1.459,-1.161,.432,.489,.432)
    F.path(nickel,[[u,1.578,-1.174],[q*1.239,1.863,-1.445],[q*.456,1.863,-1.806],[0,1.863,-1.806]],.098)
    F.box(copper,u,1.704,-1.122,.226,.092,.331)
   }
  }
 }
 function rotor(R){
  const M=frame(R)
  // Swept blade chord and a bent trailing edge, with the hub slightly above.
  for(let k=0;k<13;k++){
   const a=k*TAU/13
   const P=(d,r,y)=>circle(0,y,0,d+a,r)
   const root=P(0,.348,.052),tip=P(.473,1.421,.14),lip=P(.231,1.393,.087),elbow=P(.128,.747,.134)
   R.quad(k%3===1?p.pale:steel,root,lip,tip,elbow)
   R.quad(p.body,elbow,tip,P(.581,1.298,.062),P(.366,.455,.027))
   R.tri(graphite,root,elbow,P(.366,.455,.027))
  }
  M.turn(0,0,0,[[.025,.412],[.155,.457,graphite],[.249,.41,nickel],
   [.301,.336,seal],[.318,.174,copper],[.345,.144,honey],[.349,0,ivory]],11)
 }
 return {body,rotor,y:1.168,speed:serial%2?.92:-.78,glow:lum}
}
function glacier({lum},serial,rand){
 const p=shade[1]
 function body(B){
  const F=frame(B)
  const failure=serial%2===0
  // Open thermal well. The sampler moves inside an irregular ice collar.
  F.turn(0,0,0,[[-8.2,1.22],[-4.7,1.39,blue[0]],[-4.41,1.69,steel],
   [-1.132,1.754,p.body],[-.917,1.89,bronze],[-.817,1.917,steel],[-.611,1.868,graphite],
   [-.282,2.093,p.pale],[-.162,2.141,seal],[.053,2.047,p.body],[.112,1.904,nickel],
   [.113,1.396,blue[0]],[.142,1.182,blue[3]],[.119,1.06,blue[1]],[.112,0,glass]],12)
  for(let q of sides){
   const u=q*1.814
   F.box(seal,u,-.609,0,.659,1.553,1.337)
   F.plate(p.rim,u,-.48,.589,.543,1.19,.224,.151,nickel,.073)
   F.plate(ink,u,-.274,.724,.347,.733,.081,.094)
   for(let k=0;k<3;k++)F.box(k===1?ivory:copper,u,-.434+.149*k,.781,.216,.047,.061)
   F.path(bronze,[[u,-5.375,.498],[u,-2.047,.653],[u,-1.316,.926],[u,-.871,.932]],.123)
  }
  for(let n=0;n<10;n++){
   const a=TAU*n/10+.151,angle=a+serial*.517
   if(n%2===0)F.rim(n%3===0?copper:p.rim,0,.188,0,2.123,.352,.194,a,.541,4,false,graphite)
   const h=.428+.492*(1-cos(a))+.385*rand()
   shard(B,...circle(0,-.076,0,a,1.491),h,.403+rand()*.162,.289*sin(angle),.337*cos(angle),angle,blue)
   if(n%2===1){
    shard(B,...circle(0,-.21,0,a,1.971),-.94-rand()*1.612,.213,.13*sin(a),.128*cos(a),angle)
   }
  }
  for(const q of sides){
   const u=q*1.351,H=q<0&&failure?1.312:2.483
   F.rod(steel,[u,-.123,-.919],[u,H,-.919],.154,.154,7)
   F.rod(bronze,[u,H-.498,-.919],[u,H-.302,-.919],.207,.207,8)
   F.box(graphite,u,H,-.95,.487,.337,.556)
   F.lid(p.pale,u,H+.204,-.955,.468,.165,.567,.117,nickel,.037)
   F.path(nickel,[[u,1.073,-.933],[u*1.206,1.214,-.97],[u*1.206,.566,-1.037],[u*1.21,.055,-1.032]],.067)
   if(!failure||q>0){
    const end=failure?.476:0
    F.rod(graphite,[u,H,-.92],[end,H,-.942],.229,.229,4,PI/4)
    F.box(honey,(u+end)*.5,H,-.696,abs(u-end)*.658,.065,.046)
   }
  }
  if(failure)F.path(seal,[[.463,2.48,-.934],[-.153,2.241,-.855],[-.594,1.641,-.832],[-.807,1.534,-.944]],.054)
 }
 function rotor(R){
  const moving=frame(R)
  moving.turn(0,0,0,[[-.959,.296],[-.191,.349,steel],[.09,.528,graphite],[.202,.543,copper],
   [.236,.423,seal],[.988,.423,blue[3]],[1.113,.451,blue[5]],
   [1.209,.546,nickel],[1.407,.51,graphite],[1.559,.334,p.rim],[1.573,.221,steel],[1.581,0,lum]],10)
  for(let n=0;n<4;n++){
   const a=n*PI*.5
   const C=frame(R,0,0,0,a)
   C.box(steel,0,.707,.407,.153,1.024,.129)
   C.box(lum,0,.904,.479,.054,.497,.022)
   moving.rim(n%2?steel:bronze,0,-.183,0,.863,.293,.156,a+.052,1.081,4,false,seal)
  }
 }
 return {body,rotor,y:.588,bob:.209,speed:.382,glow:lum}
}
function bloom({lum},serial,rand){
 const p=shade[2]
 const colour=serial%2?vein:leaf
 function body(B){
  const F=frame(B)
  // The old ceramic cradle is still fastened to a pump. One of its arms
  // has folded inward, and roots have replaced the missing inlet hose.
  F.turn(0,0,0,[[-7.61,1.073],[-2.81,1.286,vine],[-2.49,1.37,pine],
   [-2.317,1.48,steel],[-2.19,1.463,bronze],[-.79,1.384,graphite],
   [-.483,1.696,pine],[-.411,1.827,p.pale],[-.207,1.849,seal],[-.057,1.68,p.body],[-.048,0,vine]],11)
  for(let n=0;n<7;n++){
   const a=n*TAU/7+serial*.31
   const stem=[]
   for(let k=0;k<5;k++)stem.push([...circle(0,-5.92+1.516*k,0,a+k*.174,1.28+.58*abs(sin(k*.813+a))),1.16-.083*k])
   B.path(n%3===0?pine:vine,stem,.224,6)
   if(n%2===0)B.path(n%3?leaf:vein,stem.map(([x,y,z])=>[x+.134,y,z+.098]),.079,4)
   const C=frame(B,0,0,0,a)
   C.box(ink,0,-.25,1.834,.391,.597,.361)
   C.plate(p.pale,0,-.238,1.981,.364,.487,.162,.061,nickel,.032)
   C.box(ivory,0,-.19,2.084,.162,.075,.057)
   const h=.596+rand()*.761
   leaflet(B,...circle(0,-.139,0,a,.389),a,1.774,h,.526,n%2?leaf:pine,vine,n%2?mint:p.pale,.423)
   if(n%2===0){
    C.path(copper,[[0,-.32,1.835],[0,.663,1.798],[0,.986,1.35],[0,.858,1.15]],.089,6)
    C.box(steel,0,.632,1.766,.317,.291,.227)
    C.box(p.pale,0,.768,1.721,.219,.161,.247)
   }
  }
  for(let n=0;n<10;n++){
   const a=n*TAU/10
   // Hollow, cupped lobes surround the air bladder. The polished fold
   // faces inwards, toward the opening.
   leaflet(B,...circle(0,.097,0,a,.286),a,1.319,1.075+.244*sin(a*3+serial),.379,n%3?bark:leaf,vine,n%3?vein:mint,.13)
  }
 }
 function rotor(R){
  const M=frame(R)
  sac(R,0,-.37,0,.817,1.496,colour,vine,10)
  for(let j=0;j<7;j++){
   const a=j*TAU/7
   const low=circle(0,-.15,0,a,.418),mid=circle(0,.963,0,a+.27,.522),tip=circle(0,1.233,0,a+.39,.228)
   R.path(j%2?pine:bark,[low,circle(0,.427,0,a+.236,.82),mid,tip],.108,5)
   R.rod(spore,mid,circle(0,1.098,0,a+.274,.508),.092,.053,5)
  }
  M.turn(0,0,0,[[1.01,.281],[1.23,.312,vein],[1.319,.219,spore],[1.323,0,spore]],7)
 }
 return {body,rotor,y:.502,bob:.113,speed:0,breathe:.097,glow:0xff9f83}
}
function furnace(){
 const p=shade[3]
 const hot=light(0xef5b25),molten=light(0xffaf4e)
 function body(B){
  const F=frame(B)
  // Vertical die press riding on two guides. The die closes against the
  // glowing bed but never touches the deck's safety channel.
  F.lid(seal,0,-4.062,0,3.54,7.521,3.039,.516,steel,.144)
  for(let k=0;k<3;k++){
   const h=-1.342-k*1.626
   F.lid(p.body,0,h,0,3.69,.374,3.15,.496,bronze,.09)
   F.box(copper,0,h+.183,1.549,2.443,.092,.169)
  }
  F.lid(p.mark,0,-.443,0,4.087,.533,3.44,.531,p.pale,.121)
  F.lid(ink,0,-.108,0,3.788,.316,3.271,.561,steel,.124)
  F.lid(hot,0,.098,0,2.782,.149,2.419,.33,molten,.063)
  F.lid(molten,0,.178,0,2.263,.113,2.013,.231,ivory,.049)
  for(const q of sides){
   const u=q*1.658
   F.box(graphite,u,.371,0,.57,2.149,1.289)
   F.plate(p.pale,u,.452,.667,.559,1.776,.27,.112,copper,.068)
   F.plate(ink,u,.652,.789,.321,.791,.084,.061,steel,.031)
   for(let k=0;k<3;k++)F.box(k===0?honey:rust,u,.495+k*.166,.844,.22,.076,.044)
   F.rod(steel,[u,1.384,0],[u,2.679,0],.139,.139,8)
   F.rod(seal,[u,2.356,0],[u,2.698,0],.213,.213,8)
   F.lid(steel,u,2.731,0,.538,.271,.593,.078,nickel,.07)
   F.path(graphite,[[u,-5.141,1.161],[u,-1.307,1.151],[u*.934,.094,1.161],[u*.928,.237,.729]],.176)
   F.rod(bronze,[u,-2.52,1.164],[u,-2.132,1.162],.219,.212,7)
   for(let m=-1;m<=1;m++){
    const x=m*.803
    F.box(graphite,x,.124,q*1.374,.687,.419,.377)
    F.box(ivory,x,.316,q*1.388,.381,.097,.241)
    F.box(copper,x,.156,q*1.58,.479,.086,.092)
   }
  }
 }
 function rotor(R){
  const M=frame(R)
  M.lid(steel,0,.36,0,3.634,.459,1.22,.184,nickel,.093)
  M.lid(p.mark,0,.209,0,2.114,.786,1.78,.327,copper,.092)
  M.lid(seal,0,-.211,0,1.88,.274,1.659,.254,steel,.07)
  M.lid(rust,0,-.369,0,1.627,.131,1.411,.207,molten,.049)
  M.lid(graphite,0,.682,0,1.856,.36,1.55,.238,steel,.096)
  for(let k=-2;k<=2;k++)M.box(k%2?p.pale:steel,k*.288,.896,0,.151,.087,.897,.254)
  M.plate(ink,0,.283,.917,1.184,.423,.131,.071,steel,.027)
  for(let j=-2;j<=2;j++)M.box(j%2?honey:p.pale,j*.179,.284,.984,.082,.231,.034,.177)
 }
 return {body,rotor,y:1.298,bob:.587,speed:0,static:true,glow:0xfa6520}
}
function lens({lum},serial){
 const p=shade[4]
 const vio=light(0xbc93ef),a=.39+sin(serial*1.39)*.451
 function body(B){
  const F=frame(B,0,0,0,a)
  // An amputated section floats over its former socket. A polished inner
  // vane is suspended on a different axis from the fixed gimbal.
  F.turn(0,0,0,[[-6.588,.151],[-2.941,1.127,violet[1]],[-2.863,1.339,bronze],
   [-2.513,1.307,violet[2]],[-1.533,1.677,violet[0]],[-1.486,1.737,p.pale],
   [-1.073,1.619,violet[2]],[-.641,1.897,violet[1]],[-.528,1.837,p.rim],[-.449,1.534,bronze],[-.398,0,ink]],5,serial)
  for(const q of sides){
   const u=q*1.714
   F.rod(ink,[u,-.646,0],[u,1.536,0],.389,.173,5)
   F.rod(p.pale,[u,-.232,.244],[u,1.517,.181],.183,.074,5)
   F.rod(vio,[u,1.434,.057],[u,1.793,.056],.111,.055,4)
   F.axle(steel,u,1.259,.092,.291,.411,.254)
   for(let j=0;j<3;j++){
    const t=q*PI*.5+j*.57
    shard(B,...circle(0,-.91,0,t,1.847),-1.11-j*.746,.426,.229*q,.094,t,violet,4)
   }
  }
  F.rim(p.pale,0,1.309,0,1.79,.188,.141,.201,PI-.402,17,true,bronze)
  F.rim(p.rim,0,1.309,0,1.729,.052,.061,PI+.143,PI-.286,15,true,bronze)
  F.rim(vio,0,1.309,.079,1.574,.027,0,.452,PI-.904,18,true)
  for(let j=0;j<9;j++){
   const u=j*.287+.431
   F.axle(j%2?graphite:steel,1.704*cos(u),1.309+1.704*sin(u),.083,.076,.119,.067,6)
  }
 }
 function rotor(R){
  const M=frame(R)
  M.turn(0,0,0,[[-1.137,0],[-.126,.691,violet[2]],[-.048,.744,p.pale],[.012,.728,lum],
   [.107,.731,violet[1]],[1.164,0,violet[3]]],5,PI*.15)
  M.rim(p.pale,0,0,0,1.245,.109,.098,.254,4.842,24,true,bronze)
  M.rim(vio,0,0,.064,1.288,.025,0,.492,4.024,18,true)
  for(let j=0;j<4;j++){
   const t=TAU*j/4+.14
   const x=1.369*sin(t),d=1.369*cos(t),h=.57*sin(t)
   shard(R,x,h,d,.414,.213,.047,.074,t,violet,4)
   R.rod(p.rim,[x,h,d],[x,h-.333,d],.164,0,4)
  }
 }
 return {body,rotor,y:1.319,bob:.085,speed:.318,glow:0xc196ee,tilt:.276}
}

// Hubs are built in empty cells only. Retreat below the rim when standing
// between a lower walkway and the camera. The complete room is one WebGL scene.
function hub(c,bank,slot,serial,height){
 const {i,animated,lum,edge,skin,rand,W}=c,{x,z}=slot
 const station=[reactor,glacier,bloom,furnace,lens][i]
 const m=station({lum,edge,skin},serial,rand)
 // Shells with an open shroud, broken arms or a unique ice collar keep
 // their own geometry. Only identical parts share the instance buffer.
 const body=i===0?(serial%3===0?2:0)+(serial%2===0?1:0):i===3?0:serial
 const rotor=i===2&&serial%2===0?1:0
 const fixed=bank.add('Корпус шахты '+body,m.body,.79,.34)
 const spinning=bank.add('Механизм шахты '+rotor,m.rotor,.84,.29)
 fixed.position.set(x,height,z)
 spinning.position.set(x,height+m.y,z)
 const flare=c.glow(x,height+m.y+.5,z,m.glow&0xffffff,3.55)
 let shift=0
 animated.push((t,p,dt,reduced,quality,busy=0)=>{
  const X=x-p.x,Z=z-p.z,forward=.399*X+.917*Z,across=abs(.917*X-.399*Z)
  const hide=forward>0&&across<3.51&&forward*.76+W.floor(p.x,p.z)<height+5.88
  shift+=((hide?-8:0)-shift)*(1-Math.exp(-12.6*dt))
  fixed.position.y=height+shift
  const now=reduced?0:t
  spinning.rotation.y=m.static?0:m.speed*now+serial
  if(m.tilt)spinning.rotation.z=m.tilt
  if(m.breathe){
   const v=sin(now*1.317+serial)*m.breathe
   spinning.scale.set(1+.47*v,1-v,1+.47*v)
  }
  spinning.position.y=fixed.position.y+m.y+sin(2*now+serial)*(m.bob||.031)
  flare.visible=quality!==0&&busy<.83&&shift>-1.9
  flare.position.y=spinning.position.y+.45
 })
}

function servicePile(B,x,y,z,serial){
 const F=frame(B,x,y,z),{box,lid,rod,path}=F
 const w=2.942+.312*cos(serial)
 F.turn(0,0,0,[[-9.87,w*.429],[-3.386,w*.443,seal],[-3.205,w*.478,graphite],
  [-3.067,w*.481,steel],[-2.99,w*.456,graphite],[-1.025,w*.443,seal],
  [-.726,w*.498,graphite],[-.52,w*.521,steel],[-.381,w*.517,graphite]],8)
 lid(graphite,0,-.183,0,w,.524,w,.396,steel,.129)
 lid(ink,0,.099,0,w*.863,.111,w*.863,.343,graphite)
 for(let q of sides){
  const u=q*w*.455
  rod(seal,[u,-7,.41],[u,-.384,.41],.209,.208,5)
  rod(bronze,[u,-5.22,.399],[u,-.368,.399],.097,.094)
  box(steel,u,-.49,.38,.42,.273,.881)
  box(0x34716e,u,.111,.269,.157,.027,1.074)
 }
 if(serial%3===1){
  for(let j=0;j<6;j++){
   const a=j*PI/3
   box(0x2a4152,sin(a)*.563,.178,cos(a)*.563,.287,.056,.758,a+.49)
  }
  F.stem(steel,0,.257,0,.307,.19,.218,7)
 }else if(serial%3===2){
  for(let j=-1;j<=1;j++){
   const u=.633*j
   F.stem(steel,u,.603,0,.248,1.111,.278,6)
   F.stem(j===0?0x387674:graphite,u,1.189,0,.299,.203,.229,6)
   F.stem(ink,u,1.303,0,.179,.037,.14,6)
  }
 }else{
  for(let j=-2;j<=2;j++)box(j===0?bronze:0x263e4d,.389*j,.181,0,.244,.09,1.426,.21)
 }
 if(serial%3===0){
  path(graphite,[[.28,-2.411,-.81],[.284,-3.155,-2.576],[.221,-4.159,-4.849],[.449,-4.32,-8]],.212,5)
 }
}

// The voids are genuine holes in the walkable graph. A support, its bundle
// and its occasional broken neighbour are built below the lowest of the
// adjoining plates. Gaps remain between groups to let the planet show through.
const frost=[0x102039,0x143250,0x1b436b,0x295a7e,0x387a99,0x6399b0]
const strata=[0x120f1b,0x1c1730,0x352346,0x482d52,0x634967,0x987466]
function permafrost(B,x,y,z,id){
 const a=id*.123
 shard(B,x,y-6.427,z,7.56,2.52,1.08*sin(a),.89*cos(a),a,frost)
 for(let j=0;j<2+(id&3);j++){
  const t=a+j*2.849
  const p=circle(x,y-2.041,z,t,1.28)
  const h=2.716+1.566*cos(id+j*3.0123)
  shard(B,...p,h,1.143+j*.063,.757*sin(a),.378*cos(a),t,frost,4)
  if(j===0)shard(B,...p,-6.79,.874,.127,-.341,t,frost,4)
 }
 if(id%3===0){
  // A joint in the buried pipe remains visible inside the crevasse.
  const F=frame(B,x,y,z,a*.506)
  F.rod(0x273b4e,[-2.568,-.618,.701],[1.549,.381,.713],.316,.362,7)
  F.rod(0x734533,[-2.371,-.561,.702],[-1.967,-.467,.707],.421,.419,7)
  F.rod(0x336b8d,[-2.561,-.298,.693],[-2.387,-2.241,.827],.159,0,4)
 }
}
function reef(B,x,y,z,id){
 const a=.063*id
 for(let k=0;k<2;k++){
  const t=a+PI*k
  const root=[]
  for(let j=0;j<6;j++){
   const Y=y-9.16+j*1.94
   root.push([...circle(x,Y,z,t+j*.865,.985+.316*sin(t+j)),1.221-j*.128])
  }
  B.path(k?0x43263d:0x123838,root,.772,5)
  const [X,Y,Z]=root[5]
  if(k||id%2){
   for(let j=0;j<2;j++){
    const u=t-j*1.471
    leaflet(B,X,Y-.616,Z,u,1.144+.725*k,.816+.689*j,.635,
     j?pine:0x613048,vine,j?0x318478:0x8c4c57,.796)
   }
  }else{
   sac(B,X,Y-.765,Z,.836,1.625,0x703453,0x491f46,6)
   B.rod(0xec9076,[X,Y+.692,Z],[X,Y+1.154,Z],.128,.045,5)
  }
 }
 if(id%5===0){
  const u=circle(x,y-1.153,z,a,1.765)
  B.path(pine,[u,[u[0],y-3.63,z+1],[x-.74,y-5.31,z+3],[x-.952,y-5.748,z+9.637]],.24,5)
 }
}
function pot(B,x,y,z,id){
 const F=frame(B,x,y,z,PI*(id&1)*.5)
 if(id%3===0){
  F.turn(0,0,0,[[-8.212,.784],[-4.039,1.236,seal],[-3.903,1.466,graphite],
    [-.529,1.964,0x592f28],[-.422,2.037,bronze],[-.218,2.044,0x4d3025],
    [-.185,1.791,0x90623a],[-.553,1.749,0x9c3e1b],[-.524,1.329,light(0xcc571f)],
    [-.509,0,light(0xe57931)]],8)
  for(const q of sides){
   const u=q*2.068
   F.box(ink,u,-3.287,0,.516,6.148,.331)
   F.box(0x84472d,u,-.984,0,.675,.583,.782)
   F.path(graphite,[[u,-.934,.259],[u,1.33,.039],[u*.44,2.264,.089],[0,2.373,.081]],.131,4)
  }
 }else{
  // Staggering the cable cars also staggers the vertical drop.
  const q=(id&2)?-1:1
  const len=2.654+.403*cos(id)
  for(let k=0;k<2;k++){
   const u=(k-.5)*.844
   F.path(ink,[[u,-9.641,0],[u,.39,.069],[u,1.932,.754]],.127,4)
   F.box(k?0x703b29:0x4c4946,u,.279,0,.26,.905,.367)
  }
  F.box(steel,0,1.989,.754,1.429,.416,.447)
  F.box(bronze,0,1.841,.982,.478,.29,.173)
  F.path(graphite,[[0,1.92,.767],[0,2.308,.585],[0,2.366,-.069],[0,1.703,-.171],[0,1.571,.331]],.111,5)
  F.lid(0x3e3131,0,-1.521,0,2.653,2.759,len,.479,ink)
  F.lid(0x7d432b,0,-.139,0,2.728,.281,len+.13,.467,graphite)
  F.lid(0x283039,0,-2.857,0,2.763,.393,len+.112,.396,seal)
  for(let k=-1;k<=1;k++){
   F.box(k===1?0x904933:0x3b4141,k*.513,.037,.532,.259,.095,1.251)
   F.box(k?graphite:bronze,q*1.312,-1.497,k*.632,.194,2.665,.218)
  }
  if(id%5===1)F.box(0x57352c,0,-4.65,.338,11.772,.476,.384)
 }
}
function fragments(B,x,y,z,id){
 const a=id*.713
 const r=1.018+.396*cos(a)
 if(id%2){
  // The missing sector of this ring repeats in the lens above the shaft.
  const F=frame(B,x,y,z,a)
  F.rim(0x816347,0,0,0,2.234,.163,.137,a,4.683,13,true,0x48374b)
  F.rim(0x9e7756,0,0,.098,2.182,.041,0,a+.13,3.892,13,true)
  shard(B,x,y-1.797,z,2.894,r,.541,.287,a,strata)
 }else{
  shard(B,x,y-3.343,z,4.416,r*1.417,-.571,.187,a,strata,6)
  shard(B,x+.748,y-.291,z-.674,-4.881,1.29,-.209,.151,a*.513,strata,5)
  for(let j=0;j<2;j++){
   const t=a+j*PI
   shard(B,...circle(x,y+j-.373,z,t,.971),1.116-j*.423,.576,.435*sin(t),.414*cos(t),t,strata,4)
  }
 }
}
function voidArchitecture(c,occupied){
 const {i,voids,B,rand}=c
 const shape=[servicePile,permafrost,reef,pot,fragments][i]
 for(const slot of voids.values()){
  const {x,z,y}=slot
  const h=min(-3.87,y-rand()*5.74-5.3)
  if(occupied.includes(slot))continue
  const seed=Math.imul(round(x/6)+817,36901)^Math.imul(round(z/6)+433,23167)
  const id=abs((seed^(seed>>>11))%4079)
  if(slot.near.length===1&&id%5===0)continue
  B.zone(x,z)
  shape(B,x,h,z,id)
 }
}
function receivingDock(c,t){
 const {B,W,lum,edge,skin,i,glow}=c,{x,y,z}=t,q=Math.sign(t.x)
 const {box,rod,path}=B
 if(!q||W.tileAt(x+6*q,z))return
 // Cargo hangs off the walkable boundary. Nothing competes with the supplies
 // or scanner on the receiving pad itself.
 B.zone(x,z)
 const outer=x+q*3.94
 box(charcoal,outer,y-.68,z,1.79,.95,5.72)
 box(iron,outer,y-.14,z,1.76,.18,5.58)
 for(let j=0;j<3;j++){
  const Z=z-1.72+1.72*j,h=1.1+(j===0?.73:j===1?.4:0)
  if(q<0){
   carrier(frame(B,outer,y,Z,Math.PI*.5),0,0,0,1.522,h,1.352,j===0?rust:skin,j===0?amber:edge)
  }else{
   const F=frame(B,outer,y,Z,-PI*.5)
   F.turn(0,0,0,[[-.323,.571],[.039,.705,steel],[.162,.705,graphite],
    [.306,.632,nickel],[h-.169,.632,skin],[h-.083,.672,bronze],[h+.016,.681,steel],
    [h+.147,.545,edge],[h+.173,.511,ink],[h+.171,.304,seal],
    [h+.224,.261,steel],[h+.249,.126,j===0?amber:edge],[h+.251,0,ink]],9)
   for(let k=0;k<4;k++){
    const a=TAU*k/4+.785
    F.box(k%2?edge:steel,sin(a)*.663,h*.51,cos(a)*.663,.109,h*.781,.103,a)
   }
   F.plate(ink,0,h*.519,.611,.572,.398,.157,.063,steel,.037)
   F.box(j===1?edge:lum,0,h*.519,.697,.32,.068,.025)
  }
 }
 for(let d of sides){
  const Z=z+2.52*d
  rod(iron,[outer,y-2.24,Z],[outer,y+.42,Z],.14,.11,6)
  box(amber,outer,y+.44,Z,.21,.091,.19)
  for(let k=0;k<5;k++)box(edge,x+q*(2.15-.24*k),y+.015,Z,.124,0,.47,.41)
 }
 // Recessed paired conduit to the sill.
 for(let k=0;k<2;k++){
  const X=x+q*k*.154,Y=y+.053
  path(k===0?charcoal:brass,[[X+q*3,Y+.3,z-.71],[X+q*2.37,Y,z-.47],[X+q*1.93,Y,z+.58],[X+q*1.21,Y,z+1.17],[X+q*.17,Y,z+1.26],[X+q*-.29,Y,z+1.71],[X+q*-.24,Y,z+2.46]],k?.053:.071)
 }
 glow(outer,y+1.38,z-1.77,c.accent,2.14)
}
export function populate(c){
 const {i,W,voids,plates,rand,B,lum,edge,skin}=c
 const {box,rod,path}=B
 const start=W.entry
 const chosen=[],bank=copies(c.stat,c.animated)
 const candidates=[...voids.values()].filter(v=>
  (!W.port||v.z>=W.exit.z||abs(v.x-W.exit.x)>11)&&
  (!W.echo||max(abs(v.x-W.echo.x),abs(v.z-W.echo.z))>7.5))
 function nearest(x,z){
  const best=candidates.filter(v=>!chosen.includes(v)).sort((a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2)[0]
  if(best)chosen.push(best)
  return best
 }
 if(start){
  // Landing cradle, a pair of tall mechanisms on the far side of the ramp.
  for(const t of plates)if(t.j===3&&t!==start)receivingDock(c,t)
  B.zone(start.x,start.z)
  const y=start.y
  for(const q of sides){
   const x=start.x+q*2.61,z=start.z
   box(iron,x,y+.015,z,.18,.018,5.912)
   for(let j=0;j<8;j++){
    box(j%3===0?lum:edge,x,y+.027,z-2.37+j*.68,.117,0,.42)
   }
   const slot=nearest(start.x+6*q,start.z-6)
   if(slot)hub(c,bank,slot,q,y-.33)
  }
 }
 const core=nearest(0,W.ring?0:-11)
 if(core)hub(c,bank,core,3,max(0,core.y)-.061)
 const east=nearest(16*W.mirror,0),west=nearest(-19*W.mirror,-10)
 if(east)hub(c,bank,east,4,east.y-.33)
 if(west)hub(c,bank,west,5,west.y-.61)
 const gate=nearest(W.exit.x-6,W.exit.z)
 if(gate)hub(c,bank,gate,6,W.exit.y-.66)
 bank.finish()
 voidArchitecture(c,chosen)
 // Flanges on the underside, plus sparse fixed rails between the upper decks.
 for(const t of plates){
  if(t.style==='hall'||t.gx||t.gz)continue
  const {x,z,y}=t
  B.zone(x,z)
  if(rand()<.38){
   const F=frame(B,x,y,z)
   const R=i===4?5:8
   F.turn(0,0,0,[[-9.11,1.141],[-3.267,1.283,seal],[-2.526,1.64,graphite],
    [-2.471,1.693,skin],[-2.346,1.685,lum],[-2.246,1.88,steel],
    [-1.97,1.843,graphite],[-1.533,1.619,seal],[-.813,2.207,iron]],R)
   for(const q of sides){
    const u=q*1.478
    F.rod(graphite,[u,-6.239,.336],[u,-2.131,.336],.208,.194,4,PI/4)
    F.box(i===3?rust:brass,u,-4.73,.491,.161,2.533,.134)
   }
   continue
  }
  for(const a of [-1,1]){
   const X=x+a*2.142
   const A=[X,y-.804,z-2.759],C=[X,y-.804,z+2.759]
   path(a<0?iron:skin,[A,[X,y-2.43,z],C],.247,4)
   box(graphite,X,y-2.369,z,.576,.435,.521)
  }
  box(i===1?steel:bronze,x,y-2.337,z,4.323,.178,.217)
  if((t.i+t.j)%3===1){
   path(ink,[[x-2.14,y-2.377,z],[x-1.039,y-3.841,z+.167],[x+.469,y-4.116,z+.374],[x+2.144,y-2.373,z]],.156)
  }
 }
}
