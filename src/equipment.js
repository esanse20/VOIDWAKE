import {joint,batch,panel,oval,hoop,sweep,sides,TAU} from './bioMesh.js'
import {kit,light} from './deckKit.js'
const {sin,cos,PI}=Math
const black=0x131e2b,gunmetal=0x39495d,white=0xb7d2d3,mint=0x34f1d2,gold=0xd68242
// A stationary field generator has four porcelain brackets around an exposed
// core. Only the induction cage spins. The feet stay planted on the deck.
function generator(g){
 const cage=joint(g,'induction',0,.86,0)
 const teal=0x44f8dd,ivory=0xe6e1d1
 sweep(g,[[0,.03,0,.78],[0,.16,0,.78],[0,.28,0,.61],[0,.33,0,.42]],black,'metal',16)
 hoop(g,[0,.2,0],.693,.034,teal,'lit',[PI/2,0,0],20)
 sweep(g,[[0,.32,0,.375],[0,.45,0,.36],[0,.62,0,.193],[0,1.08,0,.193],[0,1.2,0,.323]],gunmetal,'metal',14)
 oval(g,[0,.86,0],[.23,.42,.23],0x57ffd2,'lit',null,14)
 for(let i=0;i<4;i++){
  const a=i*PI/2+.24,x=sin(a),z=cos(a)
  const leg=(r,h)=>[r*x,h,r*z]
  panel(g,leg(.57,.53),[.3,.72,.26],gunmetal,'metal',[.11,a,0,'YXZ'],.07)
  panel(g,leg(.72,.45),[.255,.53,.105],ivory,'stone',[.24,a,0,'YXZ'],.043)
  panel(g,leg(.59,.87),[.31,.16,.28],gold,'metal',[0,a,0],.036)
  panel(g,leg(.54,1.05),[.235,.28,.18],white,'stone',[-.28,a,0,'YXZ'])
  panel(g,leg(.67,1.055),[.109,.158,.046],teal,'lit',[-.28,a,0,'YXZ'],.013)
  panel(cage,leg(.33,0),[.086,.51,.07],gold,'metal',[0,a,0],.018)
 }
 for(const i of [-1,0,1])hoop(cage,[0,i*.16,0],.306,.024,i===0?teal:gold,i===0?'lit':'metal',[PI/2,0,0],16)
 hoop(g,[0,1.21,0],.295,.079,white,'stone',[PI/2,0,0],16)
 oval(g,[0,1.24,0],[.19,.114,.19],teal,'lit',null,12)
}
function capsule(g){
 // A sealed rescue cradle, armoured nose toward +Z. Soft blue light marks
 // the removable canopy. Each of the four lift fans has its own shroud.
 const ceramic=0xe6e1d3,blue=0x203749,glass=0x0b2433
 sweep(g,[
  [0,-.045,-1.03,.22,.102],[0,-.04,-.938,.416,.22],
  [0,-.038,-.62,.49,.263],[0,-.045,.39,.478,.264],
  [0,-.075,.794,.413,.225],[0,-.055,1.005,.217,.128],
  [0,-.049,1.052,.085,.043]
 ],gunmetal,'metal',14)
 sweep(g,[
  [0,.063,-.96,.28,.091],[0,.068,-.78,.51,.133],
  [0,.053,.51,.514,.116],[0,.041,.88,.324,.113],[0,.018,1.03,.126,.056]
 ],ceramic,'stone',12)
 sweep(g,[
  [0,.173,-.71,.222,.056],[0,.18,-.56,.375,.148],
  [0,.183,.22,.417,.218],[0,.183,.58,.36,.15],[0,.15,.73,.279,.055]
 ],black,'metal',14)
 // Deep window with a luminous pressure seal, surrounded by a ceramic hood.
 sweep(g,[
  [0,.215,-.225,.36,.12],[0,.247,.206,.412,.224],[0,.226,.56,.338,.177],[0,.185,.695,.226,.094]
 ],glass,'metal',14)
 sweep(g,[
  [0,.268,-.191,.32,.11],[0,.309,.191,.368,.185],[0,.281,.52,.292,.148],[0,.244,.648,.162,.083]
 ],0x2a909e,'glass',14)
 for(const x of sides){
  sweep(g,[[x*.344,.335,-.196,.017],[x*.36,.378,.145,.019],[x*.296,.34,.497,.019],[x*.163,.292,.67,.011]],mint,'lit',6)
  sweep(g,[[x*.43,.118,.472,.082],[x*.357,.185,.715,.094],[x*.218,.135,.881,.106],[x*.096,.095,.99,.081]],white,'stone',8)
  sweep(g,[[x*.421,.2,-.68,.041],[x*.428,.26,-.33,.047],[x*.408,.238,.233,.044],[x*.341,.206,.652,.032]],gold,'metal',8)
  panel(g,[x*.479,-.051,0],[.09,.115,.56],black,'metal',null,.028)
  panel(g,[x*.532,-.044,.03],[.026,.041,.392],mint,'lit',null,.012)
  for(const z of sides){
   const dx=.525*x,dz=z*.56
   panel(g,[dx,-.083,dz],[.29,.336,.375],blue,'metal',[0,.18*x*z,0],.083)
   panel(g,[dx,.078,dz],[.301,.144,.425],white,'stone',[.1*z,.18*x*z,0],.052)
   panel(g,[dx,.161,dz],[.183,.061,.118],gold,'metal',[.1*z,.18*x*z,0],.018)
   hoop(g,[dx,-.243,dz],.155,.044,black,'metal',[PI/2,0,0],12)
   oval(g,[dx,-.254,dz],[.136,.055,.136],mint,'lit',null,10)
  }
  hoop(g,[x*.223,-.047,-.95],.117,.035,gunmetal,'metal',null,12)
  oval(g,[x*.223,-.047,-.976],[.091,.091,.029],0x64fcff,'lit',null,10)
 }
 sweep(g,[
  [0,.131,-.983,.221,.106],[0,.178,-.819,.416,.17],
  [0,.238,-.638,.454,.186],[0,.273,-.224,.416,.161],[0,.236,-.153,.376,.122]
 ],ceramic,'stone',12)
 panel(g,[0,.423,-.445],[.471,.038,.34],gold,'metal',[-.04,0,0],.013)
 panel(g,[0,.447,-.445],[.093,.017,.26],ceramic,'stone',[-.04,0,0],.007)
 panel(g,[0,.448,-.445],[.267,.017,.085],ceramic,'stone',[-.04,0,0],.007)
 for(let j=-1;j<=1;j++)panel(g,[j*.113,.285,-.84],[.06,.029,.127],blue,'metal',[-.52,0,0],.014)
}
// Shared geometry for escort pods, generators, sentries and orbiting equipment.
const store=new Map()
function chassis(key){
 const g=joint(null,key)
 if(key==='generator')generator(g)
 else if(key==='escort')capsule(g)
 else if(key==='disc'){
  hoop(g,[0,0,0],.227,.051,0x405278,'metal',[PI/2,0,0],16)
  hoop(g,[0,0,0],.189,.028,0x839dff,'lit',[PI/2,0,0],16)
  for(let i=0;i<6;i++){
   const a=TAU*i/6
   sweep(g,[[.15*sin(a),0,.15*cos(a),.051],[.267*sin(a+.25),.017,.267*cos(a+.25),.071],[.35*sin(a+.67),.008,.35*cos(a+.67),.006]],white,'stone',5)
  }
 }else return sentry(g,key==='drone')
 return batch(g)
}
export function machine(key){
 if(!store.has(key))store.set(key,chassis(key))
 return store.get(key).clone()
}

// The survey unit is carried on two impellers. The static model turns only
// above the bearing. Its three feet sit on the deck even when firing.
function sentry(g,flies){
 const k=kit(g),led=light(mint),strip=light(0xffac5b)
 const top=flies?g:joint(g,'turntable',0,.069,0)
 const r=flies?k:kit(top)
 const ivory=0xe6dccc,iron=0x516276,tape=0xba5a30,grey=0x233141
 if(!flies){
   k.stem(black,0,0,-.478,-.142,.117,.093,10)
   k.stem(iron,0,0,-.327,-.216,.165,.161,10)
   k.stem(tape,0,0,-.418,-.346,.146,.119,10)
   k.stem(mint,0,0,-.216,-.186,.15,.15,10)
   k.stem(gunmetal,0,0,-.186,-.094,.157,.21,10)
   for(let j=0;j<3;j++){
    const angle=j*TAU/3+.086,p=(d,h)=>[d*sin(angle),h,d*cos(angle)]
    k.rod(iron,p(.108,-.339),p(.273,-.448),.064,.069,5)
    k.rod(black,p(.27,-.452),p(.417,-.76),.066,.028,5)
    k.rod(white,p(.301,-.441),p(.42,-.685),.045,.032,5)
    k.rod(gold,p(.263,-.47),p(.3,-.463),.079,.077,7)
    k.box(black,...p(.414,-.76),.151,.06,.168,angle)
   }
 }
 r.stem(black,0,-.06,-.147,.135,.172,.181,8)
 r.stem(gunmetal,0,-.06,.132,.18,.174,.144,8)
 r.stem(iron,0,-.06,.181,.207,.138,.11,8)
 r.box(black,0,.033,.146,.271,.217,.254)
 r.rod(gold,[0,.051,.23],[0,.051,.296],.126,.113,10)
 r.rod(black,[0,.051,.294],[0,.051,.329],.092,.084,10)
 r.rod(led,[0,.051,.33],[0,.051,.349],.058,.041,10)
 r.box(ivory,0,.151,.117,.28,.05,.255)
 r.box(tape,0,.18,.117,.065,.016,.255)
 r.box(black,0,.216,-.062,.129,.03,.096)
 r.box(led,0,.235,-.062,.077,.016,.032)
 if(flies){
   r.rod(black,[.083,.114,-.142],[.132,.28,-.291],.022,.008,5)
   r.rod(strip,[.132,.28,-.291],[.146,.318,-.331],.014,.012,5)
 }
 for(const i of sides){
    const x=i*(flies?.29:.212)
    if(flies){
     r.box(iron,i*.18,0,-.09,.164,.094,.102)
     r.stem(black,x,-.092,-.069,.048,.161,.161,10)
     r.stem(iron,x,-.092,.048,.086,.16,.152,10)
     r.loop(ivory,x,.09,-.092,.154,.038,0,TAU,0,0,16)
     r.stem(grey,x,-.092,.085,.097,.118,.111,10)
     for(let j=0;j<4;j++)r.loop(led,x,.101,-.092,.095,.028,j*TAU/4,1.161,0,0,5)
     r.stem(iron,x,-.092,.1,.132,.051,.037,8)
     r.stem(led,x,-.092,-.102,-.062,.073,.127,10)
     r.box(tape,x,.032,.066,.132,.073,.069)
    }else{
     r.box(iron,x,.012,.06,.168,.27,.39)
     r.box(ivory,x,.142,.06,.154,.069,.389)
     r.box(tape,x,.187,.062,.157,.024,.081)
     r.rod(black,[x,.04,.252],[x,.04,.42],.079,.066,8)
     r.rod(iron,[x,.04,.387],[x,.04,.45],.083,.076,8)
     r.rod(led,[x,.04,.45],[x,.04,.461],.052,.049,8)
     for(let j=0;j<3;j++)r.box(black,x,.18,.168+j*.035,.118,.016,.021)
    }
 }
 if(!flies)r.finish()
 k.finish()
 return g
}
