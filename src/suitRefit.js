import {carbon,basalt,titanium,bright,copper,brass,bone,lens,shell,trim,mark,light,amber} from './suitForge.js'
const sides=[-1,1]
const flip=(s,v)=>v.map(([x,y])=>[x*s,y])
// Long, high-contrast shapes on the top planes are still visible from
// the game camera. All parts go into the parent's indexed geometry.
export function refitMask({plate,boss,tube,tag,rim},role){
 switch(role){
 case 'vanguard':
  // Split launch rails with a broad, overhanging sun peak.
  for(const s of sides){
   tube(mark,[[.068*s,.231,-.184],[.071*s,.314,-.093],[.073*s,.334,.064],[.066*s,.295,.176],[.06*s,.251,.253]],.022,8)
   plate(shell,[[-.154,.187],[-.118,.286],[.047,.334],[.221,.275],[.289,.224],[.186,.218],[.08,.246]],.099*s,.073,.008,'zy')
   tag(light,s*.109,.235,.258,.055,.014,.032,.003,[.239,0,0])
  }
  break
 case 'sniper':
  // A single fold-out eyepiece is carried outside the rangefinder.
  plate(trim,[[-.213,.152],[-.204,.239],[.042,.305],[.265,.274],[.099,.214],[-.056,.177]],-.135,.086,.009,'zy')
  tube(titanium,[[-.172,.163,-.053],[-.206,.159,.124],[-.17,.142,.222]],.021,7)
  boss(trim,-.152,.152,.229,.065,.109,'z',10)
  rim(brass,-.152,.152,.286,.054,.014,.03,'z',0,Math.PI*2,12)
  boss(lens,-.152,.152,.295,.043,.018,'z')
  boss(light,-.158,.158,.306,.022,.008,'z')
  break
 case 'titan':
  for(const s of sides){
   plate(trim,[[-.213,.209],[-.139,.326],[.127,.328],[.249,.243],[.225,.201],[-.072,.228]],.124*s,.107,.013,'zy')
   tube(mark,[[.149*s,.258,-.19],[.149*s,.328,-.113],[.145*s,.334,.126],[.148*s,.257,.231]],.017,6)
   tube(bright,[[.198*s,.119,.068],[.201*s,.198,.181],[.151*s,.218,.261],[0,.218,.264]],.012,7)
  }
  break
 case 'ghost':
  for(const s of sides){
   plate(trim,[[-.391,.338],[-.17,.205],[-.045,.102],[.073,.164],[-.052,.295],[-.232,.328]],s*.129,.059,.006,'zy')
   tube(light,[[.152*s,.154,.064],[.166*s,.247,-.062],[.159*s,.31,-.243],[.138*s,.329,-.357]],.011,6)
  }
  break
 case 'engineer':
  // Folding welding guards and a light strip along the cage.
  for(const s of sides){
   tube(carbon,[[.201*s,.124,-.082],[.234*s,.237,-.035],[.168*s,.344,.084],[.087*s,.349,.144],[0,.346,.149]],.027,7)
   tube(amber,[[.167*s,.36,.078],[.084*s,.363,.166],[.005*s,.361,.169]],.012,6)
   boss(mark,.207*s,.157,-.032,.073,.081,'x',9)
   boss(brass,.248*s,.157,-.032,.039,.022,'x',8)
  }
  break
 case 'conduit':
  for(const s of sides){
   tube(brass,[[.067*s,.033,.171,.011],[.171*s,.146,.119,.032],[.174*s,.259,-.012,.03],[.137*s,.377,-.101,.024],[.043*s,.441,-.143,.007]],.012,8)
   tube(light,[[.17*s,.121,.149],[.195*s,.246,.024],[.162*s,.365,-.071],[.081*s,.43,-.124]],.009,6)
  }
 }
}
export function refitPack({plate,tube,boss,tag},role){
 for(const s of sides){
  switch(role){
  case 'vanguard':
   plate(shell,flip(s,[[.106,.446],[.229,.574],[.285,.793],[.171,.746],[.128,.655]]),-.201,.117,.014)
   plate(mark,flip(s,[[.13,.478],[.235,.604],[.262,.739],[.199,.692]]),-.266,.027,.005)
   tube(light,[[s*.113,.502,-.301],[s*.214,.612,-.298],[s*.239,.693,-.283]],.014,6)
   break
  case 'sniper':
   if(s>0){
    // Offset rangefinder boom balances the forward scope.
    tube(trim,[[.136,.334,-.215],[.188,.578,-.251],[.328,.837,-.279]],.047,8)
    tag(shell,.312,.817,-.274,.116,.17,.117,.017,[.063,0,-.426])
    tag(light,.36,.889,-.275,.035,.038,.129,.006)
   }else{
    tube(bright,[[-.133,.433,-.236],[-.205,.687,-.31],[-.27,.899,-.363]],.013,6)
    tag(mark,-.266,.88,-.36,.051,.098,.053,.006,[-.216,0,.323])
   }
   break
  case 'titan':
   plate(shell,[[-.372,.533],[-.36,.714],[-.253,.804],[-.164,.801],[.063,.636],[.094,.547],[-.072,.509]],s*.209,.113,.016,'zy')
   tube(mark,[[s*.222,.562,-.382],[s*.222,.713,-.364],[s*.222,.807,-.263],[s*.222,.805,-.159],[s*.222,.699,-.019]],.022,6)
   tag(light,.202*s,.643,-.385,.062,.032,.025,.004)
   break
  case 'ghost':
   plate(shell,flip(s,[[.048,.34],[.152,.619],[.413,.86],[.374,.714],[.185,.454]]),-.254,.064,.007)
   plate(mark,flip(s,[[.107,.419],[.171,.603],[.348,.773],[.191,.517]]),-.29,.028,.004)
   tube(light,[[.103*s,.374,-.293],[.202*s,.51,-.307],[.386*s,.802,-.293]],.012,6)
   break
  case 'engineer':
   if(s>0){
    boss(trim,.181,.537,-.272,.107,.409,'y')
    boss(shell,.181,.69,-.272,.111,.134,'y')
    boss(brass,.181,.768,-.272,.062,.058,'y')
    tube(carbon,[[.18,.771,-.272],[.08,.821,-.263],[-.127,.703,-.261],[-.207,.543,-.246]],.016,6)
   }
   break
  case 'conduit':
   tube(shell,[[.106*s,.26,-.168,.041],[.161*s,.459,-.195,.078],[.238*s,.668,-.168,.053],[.267*s,.84,-.077,.025],[.253*s,.907,-.034,.006]],.027,9)
   tube(brass,[[.172*s,.392,-.249],[.25*s,.591,-.216],[.289*s,.727,-.149],[.269*s,.852,-.083]],.014,7)
   break
  }
 }
}
// The elbow sleeve runs inside the cuff. The seam follows the extensor of
// the forearm instead of encircling the bone like a rigid, parallel band.
export function armShell({plate,tube},role,s){
 const shield=role==='titan'||role==='vanguard'||role==='diver'
 const l=shield?.157:.125
 plate(shield?shell:trim,[[-.09,-.093],[-.038,-.012],[.064,-.049],[.107,-.184],[.049,-.221],[-.065,-.145]],s*(l-.028),.045,.006,'zy')
 tube(shield?mark:bright,[[s*l,-.073,-.032],[s*l,-.081,.039],[s*(l-.002),-.161,.079]],shield?.014:.009,6)
}
export function legShell({tube,plate,boss},role,s){
 const wide=role==='titan'||role==='diver'||role==='engineer'
 // A stepped hinge and the outer fibular guard meet the boot above the
 // ankle, leaving enough travel for the foot solver on angled thresholds.
 const x=wide?.139:.127
 plate(wide?mark:trim,[[-.122,-.108],[-.046,-.034],[.053,-.073],[.051,-.169],[-.018,-.331],[-.088,-.281]],s*(x-.033),.044,.006,'zy')
 tube(wide?basalt:bright,[[s*x,-.041,-.047],[s*(x-.007),-.107,-.071],[s*(x-.036),-.266,-.068],[s*(x-.046),-.358,-.013]],wide?.018:.013,6)
 boss(wide?mark:trim,s*.124,-.007,0,.055,.024,'x',8)
 boss(wide?brass:bone,s*.142,-.007,0,.023,.02,'x',8)
}
