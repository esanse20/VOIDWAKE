// Fixed backgrounds for guardian halls and the smaller archive galleries.
// The same mechanisms have shorter sight lines on the archive's side decks.
// The room's floor, perimeter and pressure locks are built in perimeter.js.
import {machinery} from './stationStage.js'
import {light} from './deckKit.js'
import {frame,shade,sides,tau,ink,seal,graphite,steel,nickel,copper,bronze,rust,glass,honey,ivory,ice,pivot,vents} from './stationHull.js'
import {polar,blue,violet,vine,bark,vein,leaf,mint,pine,bloom,pearl,spore,shard,leaflet,sac,loom} from './stationForms.js'

export {column as customObstacle} from './stationColumns.js'

const {cos,sin,PI,abs}=Math
const titles=['','Шахта отбора','Оранжерея','Линия разливки','Распавшаяся оптика']
export function biome(ctx){
 if(!ctx.i)return
 const M=machinery(ctx,titles[ctx.i])
 const vault=ctx.s.kind==='vault'
 const scene=[null,underIce,garden,furnace,horizon][ctx.i]
 scene({...ctx,...M,vault,p:shade[ctx.i]})
 M.finish()
}

// A staggered double helix of sharpened vanes. Four distinct folded planes
// per flight make the cut read in silhouette as the shaft descends.
function drillHead(F){
 const p=shade[1]
 F.turn(0,0,0,[[-1.657,0],[-1.031,.331,steel],[-.84,.394,copper],[1.271,.444,graphite],
  [1.341,.615,steel],[1.656,.698,p.body],[1.734,.782,p.pale],[1.897,.756,ink],
  [1.934,.518,ice],[2.491,.467,steel]],10)
 for(const q of sides){
  let A
  for(let j=0;j<=32;j++){
   const k=j/32,a=(q>0?PI:0)+k*PI*3.94,y=1.332-2.412*k,r=.939-.284*k
   const D=[polar(0,y,0,a,.389),polar(0,y-.059,0,a,r),polar(0,y-.184,0,a,r*.961),polar(0,y-.187,0,a,.367)]
   if(A)for(let f=0;f<3;f++)F.B.quad(f===0?p.rim:f===1?steel:blue[1],A[f],A[f+1],D[f+1],D[f])
   if(!j||j===32)F.B.quad(steel,...D)
   A=D
  }
  F.rod(p.pale,[q*.318,-1.099,0],[q*.329,-1.553,-.069],.189,.028,5)
 }
}
function corer(c,x,z){
 const {B,p,joint:motion,glow}=c
 const F=frame(B,x,0,z)
 F.lid(graphite,0,-.979,0,4.997,1.938,2.658,.341,steel,.108)
 F.turn(0,0,0,[[.007,1.389],[.173,1.479,steel],[.347,1.54,p.body],[.496,1.441,blue[4]],
  [.574,1.367,p.rim],[.527,1.039,nickel],[.358,.978,graphite],[.321,0,ink]],12)
 F.rim(ice,0,.365,0,.947,.069,0,.219,4.738,21)
 for(const q of sides){
  const u=q*1.904
  F.plate(p.body,u,1.366,-.44,.628,5.527,1.471,.183,steel,.082)
  F.plate(p.pale,u,2.387,.342,.423,3.151,.115,.118,nickel,.04)
  F.stem(ink,u*.721,2.109,-.096,.167,4.728,.196,7)
  F.stem(steel,u*.714,2.314,.181,.099,4.216,.1,7)
  F.plate(graphite,u,.502,.297,.879,1.022,.374,.181,steel,.062)
  pivot(F,u,.514,.489,.312,steel)
  F.path(q<0?copper:graphite,[[u,-.803,.52],[u,1.022,.655],
   [u*.879,3.529,.562],[u*.83,4.206,.197],[u*.541,4.748,-.312]],.128,6)
  for(let k=0;k<4;k++){
   const v=k*.618+1.158
   F.box(k===1?copper:steel,u,v,.541,.61,.151,.208)
   F.box(k===1?ice:p.rim,u,v,.649,.244,.079,.031)
  }
  for(let j=0;j<5;j++){
   const a=j*.48,qx=x+q*(1.391+.384*sin(a)),qz=z+.962+.341*cos(a)
   shard(B,qx,-.566,qz,.922+.627*sin(a*2),.341,j*.064*q,.071,j*2.166,blue,4)
  }
 }
 F.plate(p.body,0,4.265,-.049,4.519,1.119,1.723,.282,steel,.13)
 F.plate(p.pale,0,4.318,.86,3.383,.856,.228,.201,nickel,.063)
 vents(F,.313,4.339,1.002,1.739,.566,5,true)
 pivot(F,-1.041,4.33,1.003,.253,bronze)
 for(let j=0;j<12;j++){
  const u=1.879-j*.349,v=3.967+.188*sin(j*.81)
  F.rod(j%2?blue[4]:p.rim,[u,v,.801],[u-.038,v-.451-.348*sin(j*2.734),.761],.121,.012,5)
 }
 motion('Шнек бура',x,1.976,z,drillHead,(g,t,arrival,release,level)=>{
  g.rotation.y=1.363*t+arrival*2.71-release*1.314
  g.position.y=2.284-.596*arrival+.178*sin(t*1.312)+.396*release-.079*level
 })
 glow(x,1.166,z+.28,0x71bbdf,2.496)
}
function frozenDrive(c,x,z,r){
 const {B,p}=c,F=frame(B,x,0,z)
 const H=2.537*r
 F.lid(ink,0,-.651,0,r*2.814,1.421,r*2.438,.297,steel,.183)
 F.turn(0,0,0,[[-.279,r],[.23,r*1.152,p.body],[.417,r*1.127,nickel],
  [.526,r*.961,copper],[H*.846,r*.916,glass],[H*.901,r,blue[3]],[H*.976,r*1.039,p.pale],
  [H*1.084,r*.972,p.body],[H*1.135,r*.618,steel],[H*1.138,0,graphite]],10)
 for(let j=-2;j<=2;j++){
  const a=.622*j,U=sin(a)*r,D=cos(a)*r
  F.box(j===1?bronze:steel,U,H*.587,D,.117,H*.67,.15,a)
  F.box(j===0?p.rim:blue[3],U,H*.534,D+.063,.063,H*.357,.091,a)
 }
 for(let j=0;j<6;j++){
  const a=.951*j
  const p=polar(x,H+.114,z,a,.797*r)
  shard(B,...p,.63+.916*(1+sin(a+.423)),.497*r,-.386,.122*cos(a),a)
 }
 for(let j=0;j<4;j++){
  const u=(j-1.5)*.381
  const D=r*(1.037-.184*abs(j-1.5))
  F.rod(blue[j%2?4:5],[u,H*.978,D],[u-.036,H*(.611+.21*cos(j*2.237)),D],.179,.012,4)
 }
}
function underIce(c){
 const {B,w,h,vault,p,rand,ao}=c
 const z=-h-(vault?3.417:1.689)
 corer(c,vault?-w-1.993:-5.638,z)
 frozenDrive(c,vault?w+1.242:4.683,z,1.197)
 if(!vault){
  frozenDrive(c,-9.821,z,.881)
  frozenDrive(c,9.338,z,1.315)
  for(const q of sides){
   const H=frame(B,q*6.912,0,z)
   H.lid(p.body,0,-.416,-.301,8.068,.837,2.395,.266,steel)
   H.plate(graphite,0,.227,1.238,8.021,.441,.326,.089,steel,.052)
   for(let j=0;j<8;j++){
    const u=j*.961-3.348
    H.box(p.pale,u,.23,1.407,.709,.162,.061)
    H.box(j%3?p.mark:bronze,u,.246,1.445,.383,.059,.034)
    ao(q*6.912+u,-h+.326,1.469,1.409)
   }
  }
 }
 for(const q of sides){
  // Fissures lead from fittings toward the deck. A few dark hairlines
  // follow the plate, without luminous outlines on the dodge surface.
  const X=q*(w+2.271),S=frame(B,X,0,0,-q*PI*.5)
  const ht=q>0?.113:.872
  for(let j=0;j<2;j++){
   const D=-.276+.547*j
   S.path(j?graphite:blue[1],[[-h-1.317,-2.681,D],[-h*.65,ht-.339,D],
    [-1,ht+.059,D],[h*.493,ht-.123,D],[h+.853,-1.782,D]],.231,6)
  }
  for(let k=0;k<5;k++){
   const Z=h*(.408*k-.884),H=ht+.31*cos(k*.78)
   const f=frame(B,X,0,Z,-q*PI*.5)
   f.lid(graphite,0,-1.493,0,1.974,1.835,2.76,.216,steel,.067)
   f.lid(p.body,0,-.58,0,2.078,.124,2.818,.216,nickel,.068)
   f.stem(steel,0,-.39,0,.63,.417,.533,7)
   for(let m=0;m<3;m++){
    const x=X+q*(.42+.857*sin(m*2.74+k)),z=Z+.673*cos(m*2.429)
    shard(B,x,-1.891,z,1.893+H+.919*rand(),.937,-.421,q*.123,m+k*1.37,blue,6)
   }
   if(k%2===0){
    const u=q*(w-.92)
    B.path(blue[1],[[u,.028,Z],[u-q*.369,.028,Z+.191],[u-q*.712,.028,Z-.16],[u-q*.967,.028,Z+.087]],.014,3)
   }
   if(q<0||Z<0){
    const A=frame(B,X-q*.208,0,Z+.544)
    A.rod(copper,[-.627,-.666,.747],[-.571,H,.337],.179,.143,6)
    A.rod(p.pale,[-.411,H+.161,.229],[-.528,H-.423,.245],.223,.012,5)
   }
  }
  const low=[blue[0],blue[0],blue[1],blue[2],blue[2],blue[3]]
  for(let j=0;j<10;j++){
   const x=q*(3.653+j*1.394),Z=-h-6.718-2.802*rand()
   const H=5.39+6.034*rand()
   shard(B,x,-3.775,Z,H,1.126+1.391*rand(),-1.531+rand()*.697,.376,j*2.41,low,5)
  }
  for(let k=0;k<6;k++){
   const X=q*(w+5.649+rand()*1.3),Z=h*(k/2.5-1)
   shard(B,X,-4.793,Z,4.821+rand()*(q<0?5.721:1.865),1.691+rand(),-.427,.232,k*1.621,low,5)
  }
 }
}

// A seed floats between an old nutrient return and the raised halves of a
// vat. Three shells of folded leaves open at different angles to the stem.
function carpel(c,x,z){
 const {B,p,joint:motion,glow}=c,F=frame(B,x,0,z)
 F.lid(graphite,0,-.619,0,4.893,1.11,3.911,.731,steel,.134)
 F.turn(0,0,0,[[-.223,2.008],[.144,2.154,p.body],[.226,2.121,steel],[.456,1.947,p.pale],
  [.517,1.796,bronze],[.363,1.673,leaf],[.279,1.662,pine],[.108,0,vine]],14)
 F.rim(mint,0,.323,0,1.674,.097,.083,1.72,2.741,12)
 for(let j=0;j<12;j++){
  const a=j*tau/12
  const p1=polar(x,.516,z,a,1.982),p2=polar(x,.74,z,a,2.334)
  B.rod(j%2?steel:bronze,p1,p2,.198,.136,5)
  if(j%3!==1){
   const q=polar(x,1.12+.212*cos(3*a),z,a+.191,2.089)
   B.rod(leaf,p2,q,.134,.087,5)
  }
  leaflet(B,...polar(x,.195,z,a,.541),a,1.782,1.169+.423*cos(3*a),.458,j%3?leaf:bark,pine,j%3?mint:vein,.152)
 }
 for(let q of sides){
  const u=q*1.911
  F.rod(ink,[u,-1.269,-.609],[u,3.659,-1.128],.224,.216,7)
  F.rod(steel,[u,3.569,-1.093],[u*.621,4.661,-1.09],.246,.198,6)
  pivot(F,u,3.401,-.928,.379,p.mark)
  for(let k=0;k<2;k++){
   const h=.729*k
   F.path(k?bark:pine,[[u*.671,-1.017,-.347],[u*.881,.804,-.149],
    [u*1.172,1.678+h*.62,-.764],[u*.942,3.189,-.953],
    [u*.57,4.273+h,-.815],[u*.418,4.783+h,-.638,.386]],.174,6)
   F.path(k?copper:seal,[[u*.161,-.218,-.552],[u*.63,.149,-.662],
    [u*1.249,1.237,-1.078],[u*1.54,2.433+h*.321,-1.309]],.126)
  }
 }
 F.plate(p.pale,0,4.701,-1.289,2.671,.568,1.012,.154,nickel,.073)
 F.plate(ink,0,4.681,-.787,1.262,.327,.137,.089)
 for(let j=0;j<4;j++)F.box(j===1?bronze:p.mark,(j-1.5)*.212,4.693,-.703,.121,.189,.04)
 motion('Дыхание семенной камеры',x,1.061,z,G=>{
  const R=G.B
  sac(R,0,-.462,0,1.047,2.38,bloom,vine,12)
  for(let j=0;j<11;j++){
   const a=j*tau/11
   const skin=j%3===0?bark:leaf
   const q=polar(0,-.216,0,a,.476)
   R.path(skin,[q,polar(0,.41,0,a+.417,1.136),polar(0,1.297,0,a+.436,1.089),
    polar(0,1.818,0,a+.689,.727),[...polar(0,2.42,0,a+.861,.547),.248]],.146,6)
   if(j%2===0){
    leaflet(R,...polar(0,.245,0,a,.727),a,1.19,1.093+.641*sin(2*a),.543,bark,vine,vein,-.472)
    leaflet(R,...polar(0,.624,0,a,.518),a,1.056,1.819+.371*cos(a),.219,leaf,pine,mint,.383)
   }
   const X=polar(0,1.623,0,a+.648,.841)
   R.rod(spore,X,polar(0,1.812,0,a+.693,.772),.109,.061,5)
  }
  G.turn(0,0,0,[[1.734,.279],[1.932,.417,vein],[2.089,.31,pearl],[2.121,0,spore]],7)
 },(g,t,arrival,release,level)=>{
  const d=.061*sin(t*1.612)+.049*(1-arrival)-.073*release+.021*level
  g.scale.set(1+d*.618,1-d,1+d*.618)
  g.rotation.y=.041*sin(.944*t)+.284*arrival
 })
 glow(x,2.364,z+.763,0xe68c85,3.614)
}
function irrigator(c,x,z){
 const {B,p}=c,F=frame(B,x,0,z)
 F.lid(p.body,0,-.251,0,3.919,1.037,2.784,.324,steel,.094)
 F.lid(steel,0,.218,0,4.119,.228,2.816,.334,p.pale,.061)
 F.plate(graphite,0,2.341,-1.211,3.611,4.557,.758,.537,steel,.127)
 F.rim(p.pale,0,2.465,-.782,1.569,.262,.275,-.389,5.63,26,true,steel)
 F.rim(leaf,0,2.465,-.689,1.194,.229,.154,.413,4.388,21,true,pine)
 F.axle(glass,0,2.467,-.738,1.187,.158,1.122,19)
 for(let j=-1;j<2;j++){
  const u=j*1.237
  F.turn(u,0,.276,[[.307,.517],[.513,.593,bronze],[.653,.572,steel],
   [.716,.538,p.mark],[.774,.481,mint],[1.027,.371,glass]],8)
  const X=x+u,Z=z+.263,H=1.613+j*.563
  const P=polar(X,H,Z,.84+j*PI/6,.438)
  B.path(leaf,[[X,.789,Z],[X+.147,.936,Z+.089],P,[X+j*.421,H+.867,Z+.112,.283]],.174,6)
  for(let k=0;k<4;k++){
   const a=k*1.673+j
   leaflet(B,X,.866,Z,a,.567+j*.085,.713+.571*sin(2*a),.328,k%2?mint:leaf,pine,k%2?leaf:mint,.473)
   if(k%2===0)leaflet(B,...P,a+.913,.581,.412+.154*j,.238,bark,vine,vein)
  }
  sac(B,...P,.339,.733,vein,vine,7)
  F.box(copper,u,.479,1.316,.806,.171,.218)
  F.box(j<0?bronze:p.mark,u,.484,1.469,.394,.071,.097)
 }
 for(let k=0;k<3;k++){
  const u=1.661-.215*k
  F.path(k?bark:pine,[[u,-.129,.771],[u,1.474,.442],[u-.196,2.718,-.217],
   [u-.587,3.829,-.639],[u-1.691,4.28,-.109],[u-2.793,3.412,-.071,.37]],.139,5)
 }
}
function garden(c){
 const {B,w,h,p,vault,rand,ao,joint:motion}=c
 const z=-h-(vault?3.923:2.331)
 carpel(c,vault?-w-2.59:-5.611,z)
 irrigator(c,vault?w+2.172:5.484,z+.638)
 for(const q of sides){
  const x=vault?q*(w+4.831):q*9.643,Z=z-.377
  const F=frame(B,x,0,Z)
  F.lid(graphite,0,-.316,0,3.46,1.218,3.469,.216,bronze,.059)
  for(let n=0;n<3;n++){
   const d=n*.273
   const p1=[x+q*.111,.23,Z+d],p2=[x+.971*q,1.437,Z-.81+d]
   B.path(n?vine:pine,[[x,-3.369,Z-.347],p1,p2,[x+.547*q,3.441,Z+d],
    [x-.431*q,4.251,Z+d],[x-q*2.761,5.761,Z+.419+d,.46]],.379-.091*n,6)
   for(let j=0;j<4;j++){
    const a=1.571*j+.873*n
    leaflet(B,...(n===0?p1:p2),a,1.542,1.23+.618*sin(2*a)+n*.348,.537,
     n===1?bark:leaf,n===1?vine:pine,n===1?vein:mint,.495)
   }
  }
  for(const sign of sides){
   const X=x+.957*sign
   F.stem(steel,.957*sign,.889,.644,.477,1.236,.419,7)
   F.stem(p.mark,.957*sign,1.514,.644,.497,.147,.489,7)
   sac(B,X,1.442,Z+.644,.364,.783,bloom,vine,6)
   loom(B,X,1.529,Z+.644,1.173,.547,.427,leaf)
  }
  if(!vault){
   const rail=frame(B,q*7.19,0,-h-.398)
   rail.plate(graphite,0,.24,.191,8.231,.821,.437,.116,steel,.059)
   for(let j=0;j<8;j++){
    const X=j*1.037-3.64
    rail.box(j%2===0?p.pale:p.mark,X,.243,.42,.739,.156,.093)
    if(j%2===1){
     const u=X+7.19*q
     B.path(pine,[[u,.639,-h-1.091],[u+.437,.68,-h-.617],[u,.53,-h-.059],[u+.256,.091,-h+.163,.33]],.119)
    }
   }
   ao(q*5.284,-h,5.186,2.261)
  }
  const X=q*(w+2.099)
  F.path(leaf,[[0,-2,.676],[q*.456,1.967,-.461],[-q*.637,3.017,-.512],[-q*1.619,3.541,-.498]],.174,6)
  const S=frame(B,X,0,0,-q*PI*.5)
  S.path(p.body,[[-h-1.917,-2.059,.063],[-h*.716,-.426,.217],
   [0,-.619,.104],[h*.613,-.366,.169],[h+.782,-1.663,.424]],.327,7)
  for(let j=0;j<4;j++){
   const v=h*(-.759+.506*j),Y=q<0?-.073:-.729
   const f=frame(B,X,Y,v,-q*PI*.5)
   f.lid(graphite,0,-.756,0,2.664,1.438,2.704,.452,steel,.116)
   f.lid(p.body,0,-.084,0,2.54,.306,2.558,.476,p.mark,.087)
   for(let n=0;n<7;n++){
    const a=n*tau/7+j*1.987
    leaflet(B,X,Y,v,a,1.113+.479*rand(),.491+.601*rand(),.413,
     n%3?leaf:bark,n%3?pine:vine,n%3?mint:vein,.373)
   }
   const L=q*(w+.837)
   B.path(vine,[[X,Y+.364,v],[L,Y*.763+.299,v+.151],[q*(w+.017),.332,v+.298],
    [q*(w-.382),.027,v+.593,.271]],.112,6)
   if(q<0||j===1){
    const t=j*.946
    sac(B,X,Y+.292,v,.568,1.227,leaf,pine)
    loom(B,X,Y+.273,v,1.346,.797,t,vine)
   }
   ao(q*(w-.332),v,2.16,2.44)
  }
  // Trailing roots hang over the structural gallery, outside the perimeter.
  for(let k=0;k<6;k++){
   const u=X+q*(2.609+.615*cos(k)),Z=h*(k/2.5-1),H=(q>0?-.862:1.591)-.94*sin(k*1.779)
   B.path(k%2?0x3c233b:0x12302f,[[u,-7.641,Z+.796],[u-.809,-2.971,Z-.228],
     [u+.377,H,Z+.074],[u-.28,H+.071,Z-1.42,.372]],.436,5)
   if(k%2)leaflet(B,u,H,Z,k*1.63,2.179,.783,.701,leaf,pine,bark,.351)
  }
 }
 motion('Воздушные корни',0,0,0,G=>{
  for(const q of sides){
   const X=q*(w+3.839)
   for(let j=0;j<7;j++){
    const Z=h*(-.891+.256*j),H=q>0?-.947:1.267+.519*cos(j*.886)
    G.path(j%2?pine:bark,[[X,H+.353,Z],[X-.283,H-.876,Z+.492],[X+.317,H-1.734,Z+.661],
     [X+.041,H-3.132,Z-.997,.278]],.119,5)
    G.stem(j%2?vein:mint,X+.011,H-2.991,Z-.936,.118,.296,.049,5)
   }
  }
 },(g,t)=>{g.position.y=.091*sin(.858*t);g.position.z=.089*sin(t*1.176)})
}

// A wheel takes torque from the line shaft. Every third spoke has shed a
// section of its shroud, exposing the hot return behind the flywheel.
const ember=light(0xdc4d16),forge=light(0xff943e),slag=0x5c2d26
function flywheel(c,x,z,r){
 const {B,p,joint:motion,glow}=c,F=frame(B,x,1.822,z)
 F.axle(ink,0,0,-.959,r*1.17,.811,r*1.146,23)
 F.rim(p.body,0,0,-.329,r*1.168,.341,.438,0,tau,28,true,steel)
 F.rim(bronze,0,0,-.112,r*1.058,.173,.238,0,tau,28,true,steel)
 F.rim(ember,0,0,-.332,r-.237,r*.618,0,0,tau,24,true)
 for(let j=0;j<14;j++){
  const a=j*tau/14
  const x=cos(a),y=sin(a)
  F.rod(ink,[x*r*.368,y*r*.368,-.341],[x*r*.992,y*r*.992,-.318],.109,.121,4)
  F.axle(j%3?p.pale:steel,x*r*1.091,y*r*1.091,-.054,.182,.193,.181,6)
 }
 motion('Передача валков',x,1.822,z+.027,G=>{
  G.rim(steel,0,0,0,r,.379,.391,0,tau,32,true,graphite)
  G.rim(copper,0,0,.261,r-.053,.11,.086,0,tau,32,true,bronze)
  G.rim(p.pale,0,0,.097,r*.497,.152,.347,0,tau,24,true,bronze)
  for(let j=0;j<12;j++){
   const a=tau*j/12,b=a+.235
   const c=cos(a),s=sin(a)
   const profile=[[c*r*.284,s*r*.284],[cos(b)*r*.907,sin(b)*r*.907],
    [cos(b+.192)*r*.879,sin(b+.192)*r*.879],[cos(a+.343)*r*.217,sin(a+.343)*r*.217]]
   G.face(j%3===0?rust:graphite,profile,.016,.312,steel)
   G.rim(j%3?p.body:steel,0,0,.118,r+.163,.319,.399,a,.169,3,true,graphite)
   G.axle(j%3?p.pale:forge,cos(a+.08)*r*.962,sin(a+.08)*r*.962,.336,.093,.083,.086,6)
  }
 },(g,t,arrival,release,level)=>{g.rotation.z=-t*.307-.806*arrival+.147*release-.116*level})
 F.turn(0,0,0,[[-.871,.815],[.41,.907,ink],[.493,.789,copper],[.527,.641,p.body],
  [.679,.642,steel],[.771,.463,graphite],[.784,.266,forge],[.867,.193,steel],[.871,0,graphite]],10,PI/10,true)
 for(const q of sides){
  const u=q*(r+.303)
  F.rod(steel,[u,-4.119,-.274],[u,-.446,.147],.417,.297,5)
  F.rod(graphite,[u,-1.246,.561],[q*.521,.044,.644],.329,.268,5)
  F.plate(p.mark,u,-1.69,.591,.712,1.427,.551,.146,copper,.097)
  pivot(F,u,-1.483,.873,.238)
 }
 glow(x,1.71,z-.173,0xe76016,4.538)
}
function hammer(c,x,z){
 const {B,p,joint:motion,glow}=c,F=frame(B,x,0,z)
 F.lid(graphite,0,-.483,0,5.896,1.988,2.994,.431,steel,.134)
 F.lid(bronze,0,.579,0,4.253,.259,2.519,.278,copper,.082)
 F.lid(slag,0,.741,0,3.456,.117,2.107,.172,ember,.049)
 F.lid(forge,0,.883,0,2.476,.216,1.72,.128,ivory,.064)
 F.lid(honey,0,1.038,0,1.903,.165,1.548,.122,ivory,.058)
 for(const q of sides){
  const u=q*2.293
  F.plate(p.body,u,1.413,-.541,1.183,6.796,1.931,.287,steel,.151)
  F.plate(p.mark,u,1.944,.436,.929,4.716,.267,.209,copper,.064)
  F.plate(ink,u,2.34,.573,.582,1.798,.179,.113)
  for(let j=0;j<5;j++)F.box(j%3?steel:forge,u,1.866+.245*j,.69,.417,.108,.086)
  F.rod(steel,[u*.739,.443,-.312],[u*.739,4.867,-.312],.197,.209,7)
  F.path(graphite,[[u*1.247,-.428,.412],[u*1.307,2.176,.059],[u*1.238,4.079,-.341],[u*.692,5.413,-.153]],.227,6)
  F.path(copper,[[u*1.221,-.428,.72],[u*1.301,2.476,.331],[u*1.162,4.46,-.281],[u*.573,5.241,.231]],.096)
  for(const v of [.907,3.904])pivot(F,u,v,.53,.318,steel,copper)
 }
 F.plate(graphite,0,4.902,0,5.611,1.227,2.326,.296,steel,.139)
 F.plate(p.pale,0,5.211,1.112,5.097,.281,.312,.119,copper,.053)
 F.plate(ink,0,4.637,1.161,4.067,.451,.151,.078)
 for(let j=-5;j<=5;j++)F.box(j%3?bronze:p.rim,j*.318,4.61,1.246,.166,.208,.056)
 motion('Верхняя траверса',x,2.839,z,G=>{
  G.turn(0,0,0,[[.048,.593],[.571,.613,steel],[2.014,.618,nickel],[2.269,.741,copper],
   [2.361,.791,p.body],[2.577,.744,steel]],10)
  G.plate(steel,0,.134,0,4.139,.658,1.489,.174,nickel,.054)
  G.plate(p.mark,0,-.067,.093,2.818,.924,1.813,.129,copper,.082)
  G.plate(graphite,0,-.574,.147,2.544,.264,1.816,.072,steel,.044)
  G.plate(bronze,0,-.781,.166,2.119,.187,1.568,.083,ember,.047)
  for(const q of sides)pivot(G,q*1.063,.078,.973,.174,graphite)
  vents(G,0,.016,1.009,1.317,.691,3,true)
 },(g,t,arrival,release,level)=>{
  const u=.5-.5*cos(1.811*t+.236)
  g.position.y=3.393-1.397*u*u*u*(1-.37*release)-.136*(1-arrival)-.038*level
 })
 glow(x,1.355,z+.466,0xf66b26,2.749)
}
function furnace(c){
 const {B,w,h,p,vault,joint:motion,ao}=c
 const z=-h-(vault?3.746:1.824)
 flywheel(c,vault?-w-2.091:-6.216,z,vault?2.151:2.637)
 hammer(c,vault?w+2.116:6.246,z)
 for(const q of sides){
  if(!vault){
   const F=frame(B,7.287*q,0,-h-.431)
   F.plate(graphite,0,.021,-.389,8.243,1.469,.963,.215,steel,.101)
   F.box(copper,0,.611,.074,7.822,.122,.127)
   for(let j=-4;j<=4;j++){
    const u=j*.839
    F.plate(j%3?p.body:steel,u,.213,.129,.711,.407,.138,.047)
    F.box(j%3?bronze:p.pale,u,.227,.221,.473,.071,.074)
   }
   for(let k=0;k<2;k++){
    const u=q*(2.688+1.062*k)
    F.plate(p.body,u,2.197,-1.211,.97,5.713,1.867,.223,graphite,.099)
    for(let n=0;n<6;n++)F.plate(n===k?ember:rust,u,1.113+n*.576,-.227,.776,.334,.199,.063,copper,.049)
   }
   ao(q*6.084,-h+.271,5.98,2.129)
  }
  const X=q*(w+1.993),S=frame(B,X,0,0,-q*PI*.5)
  // Rails, bearings and molten billets set below the walkable surface.
  S.box(seal,0,-1.796,0,h*2.49,2.183,2.668)
  S.box(ember,0,-.727,0,h*2.419,.121,1.732)
  for(const a of sides){
   const d=a*1.017
   S.box(p.body,0,-.436,d,h*2.427,.674,.419)
   S.box(copper,0,-.083,d,h*2.437,.121,.281)
  }
  // Both ends return under the hood. One travel cycle is exactly one
  // billet pitch, including colour, so the exposed belt remains continuous.
  for(const a of sides){
   const u=a*(h+2.139)
   S.lid(graphite,u,-.318,0,5.464,1.847,3.015,.266,steel,.117)
   S.lid(p.body,u,.617,0,5.039,.094,2.733,.177,bronze,.048)
   S.box(copper,u-a*2.081,.707,0,.183,.107,2.682)
   for(let j=-1;j<=1;j++)S.box(seal,u+j*.514,.69,0,.284,.064,1.44,.224)
  }
  const n=Math.ceil(h/.592)
  for(let j=-n;j<=n;j++){
   const u=j*.592
   S.axle(j%4?steel:bronze,u,-.461,0,.219,2.434,.219,6)
   S.axle(ink,u,-.461,1.257,.137,.187,.133,6)
   if(j%4===0){
    S.box(p.pale,u,-.077,.96,.157,.129,.429)
    S.box(bronze,u,-.917,-1.361,.453,1.919,.328)
   }
  }
  for(let k=0;k<3;k++){
   const u=(k-1.249)*h*.758
   S.turn(u,0,-2.16,[[-4,.431],[-1.761,.673,ink],[-1.123,.677,p.body],
    [-.619,.718,copper],[.018,.623,steel],[.121,.573,ember],[.23,.461,graphite],[.253,0,p.body]],8)
   S.rim(bronze,u,.267,-2.16,.373,.108,.034,.271,4.691,11)
   S.path(steel,[[u,-.14,-2.03],[u,.312,-1.434],[u+.529,.377,-1.326],[u+1.14,-.132,-1.191]],.113,5)
  }
  const U=q*(w+4.613),Z=-h+.464
  const T=frame(B,U,0,Z)
  T.turn(0,0,0,[[-6.98,1.184],[-3.091,1.776,ink],[-1.173,1.741,bronze],
   [1.737,1.63,rust],[3.178,1.574,graphite],[3.394,1.513,copper],
   [3.458,1.284,p.rim],[3.557,.91,ember],[3.591,0,ink]],12)
  for(let j=0;j<6;j++){
   const v=-.737+j*.678
   T.rim(j===1?steel:bronze,0,v,0,1.917,.394,.326,0,tau,12,false,graphite)
   if(j%2)T.rim(ember,0,v+.23,0,1.767,.262,.064,0,tau,12,false,slag)
  }
  for(let j=0;j<6;j++){
   const a=j*PI/3
   T.box(j%2?p.body:graphite,1.799*sin(a),.923,1.798*cos(a),.396,5.394,.389,a)
  }
 }
 motion('Раскалённые заготовки',0,0,0,G=>{
  const count=vault?3:4
  for(const q of sides)for(let k=-count-1;k<=count+1;k++){
   const X=q*(w+1.993),Z=2.368*k
   G.lid(0x713226,X,-.123,Z,1.32,.198,1.592,.131,bronze,.053)
   G.lid(0x953e23,X,-.027,Z,1.142,.091,1.437,.144,light(0xb95227),.035)
   G.box(steel,X,.026,Z,1.393,.083,.174)
   G.box(ember,X,.023,Z-.37,.684,.021,.077)
  }
 },(g,t)=>{g.position.z=t*.719%2.368-1.184})
}

// An opaque black lens hangs in the split gimbal. Short sections of a
// calibrated scale remain attached. The two radii are on different axes.
const eclipse=0x090816,ultraviolet=light(0xba93ed)
function objective(c,x,z,r){
 const {B,p,joint:motion,glow}=c,Y=1.921
 const F=frame(B,x,Y,z,.227)
 const rows=[]
 for(let k=0;k<=14;k++){
  const t=k*PI/14
  rows.push([-cos(t)*r*.681,sin(t)*r*.682,k<10?eclipse:violet[0]])
 }
 F.turn(0,0,0,rows,22,PI/22,true)
 F.rim(light(0xc893d8),0,0,.329,r*.703,.067,.039,.334,tau,52,true,violet[3])
 F.rim(p.pale,0,0,-.249,r*.976,.241,.287,-.326,4.096,37,true,bronze)
 F.rim(violet[4],0,0,-.238,r*1.126,.223,.296,2.411,3.126,24,true,p.body)
 F.rim(p.rim,0,0,-.092,r*1.093,.037,0,2.469,2.587,29,true)
 F.rim(ultraviolet,0,0,.187,r*.818,.039,0,.38,4.141,28,true)
 for(let j=0;j<20;j++){
  const a=j*.194-.147
  const U=cos(a)*r*.935,V=sin(a)*r*.935
  F.axle(j%3?p.body:p.pale,U,V,-.087,.122,.163,.097,5)
  if(j%3===0)F.rod(violet[4],[U,V,-.368],[U*1.399,V*1.399,-.267],.119,.043,5)
 }
 for(const q of sides){
  const u=q*(r-.763)
  F.rod(ink,[u,-3.961,-.416],[u*1.116,-1.671,-.317],.348,.297,5)
  F.rod(p.pale,[u,-3.962,-.121],[u*.877,-2.083,.129],.217,.129,4)
  F.rod(violet[3],[u,-3.809,-.261],[u*.51,-2.076,-.373],.322,.297,5)
  F.plate(p.body,u,-1.963,.107,.758,1.217,.488,.218,bronze,.082)
  pivot(F,u,-1.833,.357,.319,p.pale,violet[1])
 }
 motion('Внешняя сетка линзы',x,Y,z+.391,G=>{
  G.rim(p.rim,0,0,0,r*.921,.093,.117,.473,4.692,39,true,bronze)
  G.rim(violet[3],0,0,0,r*1.068,.171,.156,-.47,2.047,15,true,p.pale)
  G.rim(ultraviolet,0,0,.041,r*1.132,.034,.069,.178,.729,12,true)
  for(let j=0;j<11;j++){
   const a=j*.411+.613
   const x=r*.921*cos(a),y=r*.921*sin(a)
   G.rod(j%2?p.pale:violet[3],[x*.962,y*.962,0],[x*1.113,y*1.113,0],.083,.051,5)
   G.axle(ultraviolet,x,y,.069,.049,.043,.039,5)
  }
 },(g,t,arrival,release,level)=>{
  g.rotation.set(-.42+.217*cos(.714*t),.691+.081*sin(.472*t),t*.127+.495*arrival-.724*release+.073*level)
 })
 glow(x+r*.577,Y+.634,z+.85,0xbd87e3,r*1.026)
 glow(x-r*.328,Y-r*.576,z+.394,0xd18d56,r*.849)
}
function monolith(c,x,z,h,b,seed){
 const {B,p}=c,F=frame(B,x,0,z,.092*cos(seed))
 const w=b
 F.face(violet[2],[[-w*.582,-2.631],[w*.616,-1.169],[w*.529,h*.661],[w*.091,h],[-w*.567,h*.781]],-.339,1.15,violet[0])
 F.face(p.pale,[[-w*.418,-.739],[w*.437,-.309],[w*.359,h*.679],[0,h*.872],[-w*.391,h*.719]],.211,.148,bronze)
 F.face(eclipse,[[-w*.287,-.794],[w*.26,-.266],[w*.254,h*.631],[0,h*.796],[-w*.239,h*.724]],.282,.097,violet[2])
 F.rod(p.mark,[-.063,.31,.361],[.042,h*.714,.353],.124,.049,4)
 F.rod(ultraviolet,[-.023,.647,.421],[.027,h*.689,.392],.049,.021,4)
 F.rim(p.pale,0,h*.426,.378,w*.291,.092,.183,.796,4.117,17,true,bronze)
 F.axle(violet[3],0,h*.426,.469,.167,.174,.144,5)
 F.axle(p.rim,0,h*.426,.575,.09,.037,.057,4)
 for(let j=0;j<3;j++){
  const a=j*tau/3+seed
  shard(B,x+w*.39*sin(a),-.676,z+.36*cos(a),1.091+.874*sin(a+1.516),.33,.617*sin(a),.258*cos(a),a,violet,4)
 }
}
function horizon(c){
 const {w,h,B,p,vault,rand,joint:motion,ao}=c
 const z=-h-(vault?3.918:1.961),x=vault?-w-2.441:-6.781
 objective(c,x,z,vault?2.176:2.73)
 const line=vault?3:5
 for(let j=0;j<line;j++){
  const u=(vault?w+.421:3.943)+j*1.629,a=j*1.242
  monolith(c,u,z-.151+.379*cos(a),3.755+1.681*sin(a+.116),1.25+.124*cos(a),j)
 }
 if(!vault){
  monolith(c,-10.711,z,3.841,1.436,3)
  for(const q of sides){
   const F=frame(B,q*7.189,0,z+.41)
   F.lid(ink,0,-.837,0,8.391,1.536,2.631,.366,steel,.144)
   F.plate(violet[2],0,.087,1.093,8.426,.681,.476,.164,bronze,.077)
   for(let j=0;j<8;j++){
    const u=j*1.028-3.617
    F.plate(j%3?p.pale:graphite,u,.21,1.346,.892,.237,.091,.092)
    F.box(j%3?p.body:ultraviolet,u,.208,1.402,.429,.084,.027)
   }
   ao(q*6.411,-h+.238,6.617,1.941)
  }
 }
 for(const q of sides){
  const X=q*(w+2.996),Y=q<0?.69:-.336
  for(let j=0;j<6;j++){
   const Z=h*(.377*j-.934),a=j*2.604
   const G=frame(B,X,Y,Z,a)
   const R=.74+.263*cos(a)
   G.turn(0,0,0,[[-3.1,.18],[-.747,R*1.459,eclipse],[-.543,R*1.711,violet[2]],
    [-.461,R*1.781,p.pale],[-.363,R*1.672,bronze],[-.338,0,violet[1]]],5,a)
   G.rim(p.pale,0,-.274,0,R*1.133,.096,.061,.14,5.19,7,false,bronze)
   shard(B,X,Y-.382,Z,(q<0?2.391:1.149)+.537*sin(a),.751,.127*sin(a),.14*cos(a),a,violet,5)
   if(j%2)shard(B,X-.611,Y-.464,Z+.603,1.182,.329,.367,.262,a,violet,4)
  }
  for(let k=0;k<11;k++){
   const u=q*(w+4.992+rand()*6.779),v=-5.703+rand()*3.32,Z=h*(rand()*2.282-1.11)
   shard(B,u,v,Z,-3.413-2.269*rand(),.874+rand()*.649,.724,-.243,k,violet,5)
   const H=frame(B,u,v,Z,k*.1)
   H.rim(0x926946,0,.194,0,1.422,.144,.082,.211,4.38,7,false,violet[2])
  }
 }
 motion('Плавающие отсчёты',0,0,0,G=>{
  for(const q of sides){
   for(let j=0;j<12;j++){
    const X=q*(w+2.956+.984*sin(j)),Y=(q<0?1.768:.261)+.686*cos(j*2.428),Z=h*(j/5.5-1)
    const H=.323+.226*sin(j*2.181)
    G.rod(j%2===0?p.pale:violet[3],[X,Y,Z],[X+.241,Y+H,Z+.109],.194,.036,4)
    G.rod(j%3?bronze:ultraviolet,[X,Y,Z],[X-.138,Y-H*.6,Z-.046],.183,.022,4)
   }
  }
  for(let j=0;j<line;j++){
   const u=(vault?w+.421:3.943)+j*1.629,a=j*1.242
   const H=4.122+1.681*sin(a+.116),D=z-.151+.379*cos(a)
   G.rod(p.pale,[u,H,D],[u-.129,H+.487,D-.183],.311,.008,4)
   G.rod(ultraviolet,[u,H+.016,D],[u+.034,H-.239,D+.049],.291,.021,4)
  }
 },(g,t,arrival,release,level)=>{
  g.position.y=.117+.194*sin(t*.891)+.249*(1-arrival)+.122*level-.154*release
  g.rotation.y=.009*sin(t*.612)
 })
}
