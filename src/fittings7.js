// Floor-standing cover only. No hologram, ring cursor, floating text or
// pickup animation. The opaque shell shares one mesh with its fasteners.
import {frame,ink,seal,steel,nickel,bone,copper,bronze,rust,glass,graphite,honey,ivory,teal,ice,shade,sides} from './stationHull.js'
import {light,kit} from './deckKit.js'
import {coat} from './stationFinish.js'
const snow=coat(0xc9f0fd,.28,.05,.14),marine=coat(0x356479,.44,.28),mint=coat(0x70b6a9,.46,.15)
const cloth=coat(0x445470,.96,.04),citron=coat(0xd0995a,.58,.21),plum=coat(0x763758,.83,.08)
const {PI,sin,cos,min}=Math

function bunks(f,variant,sick,medical){
 const {box,rod,lid,plate,axle,path}=f
 const col=medical?mint:variant===1?rust:cloth
 const hi=medical?1.39:2.08
 for(const a of sides)for(const b of sides){
  const u=a*.523,z=b*.799
  rod(steel,[u,.11,z],[u,hi,z],.05)
  if(medical)axle(ink,u,.14,z,.119,.093)
  else box(nickel,u,.24,z,.135,.424,.134)
 }
 if(medical){
  const C=sick?plum:0xd9e8e4
  plate(marine,0,1.08,-.836,1.1,.94,.109,.115,nickel,.029)
  lid(nickel,0,.54,0,1.16,.12,1.66,.08)
  lid(C,0,.72,0,1.079,.246,1.61,.12,mint,.05)
  lid(bone,0,.884,-.5,.87,.154,.435,.081)
  rod(nickel,[.509,.87,-.799],[.509,2.1,-.799],.036)
  rod(nickel,[.509,2.1,-.799],[.13,2.1,-.799],.027)
  plate(sick?0xa4354d:0x439c9b,.199,1.85,-.793,.217,.35,.117,.05,bone,.023)
  path(sick?rust:bone,[[.202,1.69,-.793],[.192,1.55,-.646],[.45,1.33,-.547],[.48,.803,-.142]],.018)
  for(const a of sides){
   box(steel,.534*a,1.045,.255,.057,.092,.962)
   box(bone,.534*a,1.07,.064,.082,.107,.253)
  }
  if(sick){
   for(let j=0;j<4;j++)rod(j%2?plum:rust,[.13*cos(j*4),.895,.12],[.5*sin(j),1.25+.13*j,.3*cos(j)],.11,.025,5)
  }else if(variant===2)box(marine,0,.877,.37,1.12,.08,.56)
  return 2.13
 }
 for(const v of [.45,1.52]){
  lid(steel,0,v-.127,0,1.123,.164,1.704,.075,graphite,.034)
  lid(bone,0,v,.021,1.035,.13,1.637,.081)
  lid(bone,.028,v+.113,-.527,.863,.12,.429,.106,nickel,.026)
  lid(col,-.02,v+.118,.291,1.044,.176,variant===2?.59:.915,.074)
  box(citron,0,v+.218,.519,1.035,.025,.084)
  box(graphite,0,v+.267,-.806,1.05,.48,.085)
 }
 for(let j=0;j<4;j++)box(nickel,-.261,.45+j*.39,.86,.514,.064,.06)
 box(steel,0,1.04,.862,.046,1.94,.054)
 if(variant!==0){
  // A coat abandoned over one rail.
  plate(variant===2?rust:0x316064,.263,1.142,.844,.418,.948,.082,.06)
  box(0xe4b476,.263,1.31,.89,.395,.073,.04)
 }
 return hi
}
function dewar(f,id,k){
 const {turn,rod,path,rim,stem,box}=f
 const cryo=id===4||id===9,infected=id===11
 const color=infected?plum:cryo?marine:mint
 const liq=infected?0xa94a6d:cryo?0x447f9a:0x266b62
 const cap=cryo?snow:nickel,base=infected?rust:steel
 const L=infected?light(0xef88a1):cryo?ice:teal
 const height=id===9?1.84:2.07+k*.18
 turn(0,0,0,[[.04,.88],[.19,.942,graphite],[.38,.896,base],[.41,.671,seal],[.555,.679,color],[.61,.693,L],
  [height-.42,.693,liq],[height-.38,.681,L],[height-.26,.781,seal],[height-.157,.909,color],[height,.791,cap],[height+.064,.43,cap],[height+.075,0,glass]],12)
 for(let j=0;j<6;j++){
  const a=j*PI/3+.15,x=sin(a)*.719,z=cos(a)*.719
  rod(j%3===0?color:base,[x,.408,z],[x,height-.236,z],.093,.093,5)
  if(cryo){
   const b=a+.272
   rod(j%2?cap:0x82c5e1,[.788*sin(b),height-.14,.788*cos(b)],[.831*sin(b),height-.53-.523*sin(j*6.86+k)**2,.831*cos(b)],.129,.013,6)
  }
  if(infected){
   path(j%2?0x983752:plum,[[.813*x,.153,.813*z],[1.13*x,1.013,1.13*z],[1.198*x,height+.01,1.19*z],[.59*x,height+.066,.59*z]],.09,6)
   stem(j%2===0?plum:0xc57986,x*1.11,1.27+.54*z,z*1.11,.171,.264,.049,7)
  }
 }
 if(cryo)for(let j=0;j<4;j++){
  const a=j*1.9+k
  rod(j===1?0x78b5d2:snow,[.83*sin(a),.048,.83*cos(a)],[1.07*sin(a),.46+.33*sin(j*1.4+k)**2,1.07*cos(a)],.166,0,5)
 }
 if(id===9)for(let j=0;j<5;j++)rim(j===2?ice:steel,0,.66+j*.193,0,.852,.143,.098,0,PI*2,12)
 if(id===3)for(const a of sides)box(nickel,.217*a,height+.117,0,.126,.112,.73)
 return height+.18
}

function rotor(f,id,k){
 const {turn,rim,rod,box,stem}=f,hot=id===7
 const beam=hot?light(0xff673a):honey
 const H=(hot?2.45:1.75)+k*.137
 turn(0,0,0,[[.025,.87],[.245,.97,steel],[.36,.903,seal],[.43,.636,bronze],[.49,.62,beam],[H-.367,.57,hot?0xbb4322:copper],
  [H-.3,.64,beam],[H-.221,.902,seal],[H-.11,.941,steel],[H,.815,bronze],[H+.014,.511,copper],[H+.024,.34,beam],[H+.026,0,ink]],12)
 for(let j=0;j<6;j++){
  const a=j*PI/3,x=sin(a),z=cos(a)
  box(graphite,.786*x,(H+.1)/2,.786*z,.251,H-.44,.319,a)
  box(j%2?bronze:copper,.921*x,H*.5,.921*z,.154,H-.79,.109,a)
  if(hot)box(beam,.985*x,H*.53,.985*z,.04,H*.389,.024,a)
  stem(nickel,.689*x,H-.014,.689*z,.055,.137)
  rod(steel,[.68*x,.33,.68*z],[.932*x,.078,.932*z],.085,.134,6)
 }
 for(let j=0;j<3;j++)rim(j===1?beam:steel,0,.534+j*(H-.931)/2,0,j===1?.696:.86,.119,.094,0,PI*2,12)
 if(hot)rim(beam,0,H+.051,0,.821,.038,.045)
 return H+.12
}
function container(f,style,k){
 const {lid,box,rod,plate}=f
 const cargo=style===5,task=style===13
 const H=cargo?1.45+.397*k:1.12+.223*k
 const C=task?marine:cargo?[0x93492b,0xb87943,0x446a78][k]:0x41586e
 lid(graphite,0,.115,0,1.527,.173,1.418,.149)
 lid(C,0,H/2+.116,0,1.395,H-.124,1.267,.128,seal,.065)
 for(const a of sides)for(const b of sides)box(steel,.594*a,H/2+.063,.566*b,.144,H,.129)
 for(const a of sides){
  for(const j of sides)rod(0x323d44,[-.551,.247+(j>0?H-.4:0),.658*a],[.551,.247+(j<0?H-.4:0),.658*a],.057,.057,4)
  box(graphite,.457*a,H+.008,0,.139,.163,1.297)
  box(nickel,.457*a,H+.099,.224,.141,.032,.434)
  box(citron,0,H-.114,.662*a,.541,.102,.018)
 }
 if(task){
  box(steel,0,H+.16,-.286,.743,.189,.364)
  plate(bronze,0,H+.273,-.039,.425,.339,.228,.038,graphite,.031)
  rod(nickel,[-.396,H+.324,.163],[.36,H+.324,.163],.044)
 }else if(k===1){
  lid(ink,0,H+.145,-.12,.706,.144,.742,.051)
  box(steel,0,H+.235,-.134,.69,.059,.18)
 }
 return H+.42
}
function rack(f,style,k){
 const {box,lid,plate,rod}=f,H=2.19+.106*k
 const net=style===6
 lid(steel,0,.156,0,1.535,.245,1.26,.062)
 lid(graphite,0,H/2+.09,0,1.414,H-.2,1.053,.081)
 for(const a of sides){
  box(nickel,.651*a,H/2+.03,.511,.061,H-.309,.093)
  for(let j=0;j<6;j++){
   const h=.433+j*(H-.476)/6
   box(j%2?seal:0x303d48,0,h,.544*a,1.183,.214,.057)
   box(steel,.068,h,.587*a,.784,.094,.035)
   if(j===k+1)box(net?ice:teal,-.453,h,.589*a,.124,.036,.027)
  }
 }
 if(!net){
  plate(steel,0,H,-.15,1.47,.621,.166,.11,graphite,.028)
  box(glass,0,H,-.045,1.29,.43,.051)
  for(const a of sides)rod(steel,[.49*a,H,-.228],[.571*a,H+.692,-.287],.028)
 }else lid(marine,0,H+.057,0,1.436,.157,1.129,.126)
 return H+(net?.14:.74)
}
export function equipmentCover(holder,o,j,air){
 const {style:id,variant:v,r}=o
 const B=kit(holder),f=frame(B),k=(v+j)%3
 let H=id===0&&o.pattern===1&&j%2===0?table(f,k):id===5&&k===0?crates(f):id===0||id===2||id===12?bunks(f,k,air===2||id===2&&k===1&&air===1,id===2):
 id===1||id===7?rotor(f,id,k):id===3||id===4||id===9||id===11?dewar(f,id,k):
 id===6||id===10?rack(f,id,k):container(f,id,k)
 if(id===4&&k===1){frosted(f,k);H=2.683}
 if((id===1||id===7)&&k===0){conveyor(f,id===7);H+=.504}
 B.finish()
 const mesh=holder.children[0]
 mesh.scale.set(r,min(1.34,.73+.265*r),r)
 mesh.rotation.y=(o.axis||0)*PI/2
 return H*mesh.scale.y
}

function table(f,k){
 const {lid,box,rod,stem}=f
 lid(steel,0,.127,0,1.34,.154,.719,.083)
 for(const a of sides){
  box(graphite,.45*a,.514,0,.15,.729,.49)
  box(steel,0,.475,.76*a,1.36,.127,.327)
  rod(nickel,[0,.113,.237*a],[0,.417,.752*a],.076)
 }
 lid(0xb99674,0,1.035,0,1.47,.221,.983,.158,bone,.043)
 for(let j=0;j<2;j++){
  const x=j?.314:-.344,z=j?-.15:.151
  stem(0x838876,x,1.159,z,.18,.042,.212,9)
  stem(nickel,x,1.18,z,.174,.017,.19,9)
 }
 stem(k?plum:copper,-.496,1.296,-.195,.078,.297)
 box(0xe4cda1,.17,1.16,.283,.34,.027,.206,.17)
 return 1.45
}
function frosted(f,k){
 const {rod,box,lid,stem}=f
 for(let j=0;j<6;j++){
  const v=(j*1.72+k)*1.41,x=cos(v)*.75,z=sin(v)*.75
  rod(j%2?snow:0x9dabbe,[x,.063,z],[1.031*x,1.035+.347*cos(j*3.952),1.031*z],.056,.027,6)
 }
 for(let a of sides)for(let b of sides){
  const u=.427*a,z=.362*b
  box(nickel,u,2.388,z,.174,.4,.131)
  stem(0x74a7ba,u,2.568,z,.124,.14)
 }
 lid(marine,0,2.317,0,1.014,.316,.942,.198,steel,.067)
 box(snow,0,2.497,.033,.747,.048,.123)
}
function conveyor(f,hot){
 const {turn,rod,rim,stem}=f
 const H=hot?2.45:1.75
 turn(0,H,0,[[.048,.397],[.262,.316,steel],[.267,.241,graphite],[.374,.202,copper],[.396,0,ink]],9)
 for(let j=0;j<3;j++){
  const a=j*PI*2/3,X=cos(a),Z=sin(a)
  rod(bronze,[.566*X,H-.017,.566*Z],[.308*X,H+.433,.308*Z],.08)
  rod(copper,[.323*X,H+.432,.323*Z],[0,H+.373,0],.065)
 }
 rim(steel,0,H+.435,0,.48,.128,.083,0,PI*2,9)
 stem(hot?honey:ivory,0,H+.442,0,.087,.078,.035)
}
function crates(f){
 const {lid,box,rod}=f
 for(let j=0;j<3;j++){
  const x=[-.37,.37,-.345][j],z=[0,.16,.03][j],y=j===2?1.143:.421
  lid(j===0?0xab5e32:j===1?marine:citron,x,y,z,.701,.717,j===1?.93:1.293,.096,steel,.039)
  for(const a of sides){
   box(seal,x,y,z+.321*a,.72,.765,.068)
   box(copper,x,y+.407,z+.321*a,.278,.043,.088)
  }
  if(j===1)rod(0x18272e,[x-.244,y-.173,.66],[x+.244,y+.19,.66],.032)
 }
 return 1.62
}

// Wear extends beyond the footprint, at most a few centimetres high.
// Frozen halos, trolley lines, torn manifest sheets and spore tendrils.
export function wear(B,o,y,j,station){
 const {r,variant,style:id}=o,a=(o.axis||0)*PI/2
 const f=frame(B,o.x,y,o.z,a),{box,stem,path,lid,rod}=f
 const seed=Math.abs(Math.sin(j*2.7+variant*6.51)),sign=o.x>0?-1:1
 if(id===4||id===9){
  for(let n=0;n<6;n++){
   const k=n*2.399+seed,x=Math.sin(k),z=Math.cos(k)
   stem(n%2?0x5d849f:0x557c95,x*r*.872,.038+n*.003,z*r*.872,.422+n*.04,.021,.34+n*.04,6)
   rod(n%3?0x82c9eb:0x85abcd,[x*r*.682,.056,z*r*.682],[x*(r+.443+n*.063),.067,z*(r+.36)],.079,.004,4)
  }
 }else if(id===5||id===8||id===13){
  for(const b of sides){
   box(steel,b*r*.65,.042,0,.097,.022,r*2.54)
   for(let n=-2;n<=2;n++)box(0x94613d,n*.247,.043,r*.95*b,.119,.021,.249,.38)
  }
 }else if(id===0||id===12||id===2){
  if(j%2!==0){
   for(let n=0;n<3;n++)box(n===0?0xb7af97:0x918a7f,sign*(r+.29+n*.233),.047+n*.003,(n-1)*.188,.288,.007,.376,seed*4+n*1.93)
  }else if(id===0){
   lid(0x463733,sign*(r+.13),.118,.37,.391,.198,.628,.084,0x563b2a,.029)
   for(const a of sides)box(0x886553,sign*(r+.127),.212,.37+.15*a,.39,.028,.056)
  }
 }else if(id===7||id===1){
  for(const a of sides){
   const R=r*.73
   path(a<0?bronze:steel,[[-R,.062,.18*a],[-r,.062,.18*a],[-1.28*r,.062,r*.48+.18*a],[-1.337*r,.054,r*.89+.18*a]],.056)
  }
 }
 if(id===11||station?.spores>=2&&j%2===0){
  for(const a of sides){
   const z=a*(seed+.3),x=sign*(r+.64)
   path(0x68334a,[[0,.054,0,.12],[x*.719,.098,z*.168,.089],[x,.094,z*.68,.066],[x*1.12,.074,z*.879,.043],[x*1.46,.06,z*.931,.01]],.072,6)
   rod(plum,[x*.86,.062,z*.4],[x*1.181,.065,.07],.063,.01,6)
   for(let n=0;n<3;n++)stem(n?plum:0xa55573,x*.706,.105+n*.016,z*.2+a*n*.13,.134-n*.027,.158,.044,6)
  }
 }
}

export function guide(f,id,finish=false){
 // Stencils laid into the wear layer. Broken arms remain identifiable
 // without relying on colour or on hearing the contactor behind the wall.
 const {box,rod}=f
 const size=finish?1.13:.76
 const C=id==='medic'?0xb8daca:0xdf9563
 for(const a of sides){
  if(id==='medic'){
   box(C,.352*a*size,.084,0,.457*size,.019,.193*size)
   box(C,0,.083,.324*a*size,.184*size,.019,.407*size)
  }else{
   box(C,.202*a*size,.084,0,.132*size,.02,.932*size)
   box(bronze,.204*a*size,.093,.027,.063,.013,.686*size)
  }
  if(finish){
   box(steel,.657*a,.078,0,.063,.099,1.26)
   box(graphite,0,.074,.611*a,1.211,.079,.063)
   for(const b of sides)rod(steel,[.59*a,.127,.533*b],[.59*a,.154,.533*b],.059)
  }
 }
}
export function lineState(f,grid,bad){
 const {box,rod}=f
 if(grid)for(const a of sides){
  box(grid>0?ice:0x9b442f,a*.731,3.713,.311,1.308,.094,.105)
  box(grid>0?nickel:honey,a*1.422,3.713,.315,.08,.124,.113)
 }
 if(bad){
  for(const a of sides){
   for(let j=0;j<3;j++){
    const u=a*(2.73-j*.134)
    rod(j===1?rust:plum,[u,3.81,.591],[u-.193*a,3.14+j*.366,.68+j*.095],.124,.033)
   }
  }
 }
}
