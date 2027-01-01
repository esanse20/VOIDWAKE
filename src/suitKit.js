import {joint,mount,seal,carbon,basalt,titanium,bright,copper,brass,bone,lens,
 shell,trim,mark,light,pilot,amber} from './suitForge.js'

const {PI,sin,cos}=Math,sides=[-1,1]
function wing({plate,tag,tube}){
 for(const s of sides){
  plate(carbon,[[.114*s,.422],[.159*s,.579],[.536*s,.893],[.552*s,.805],[.389*s,.556],[.215*s,.423]],0,.064,.008)
  plate(shell,[[.206*s,.544],[.244*s,.665],[.616*s,.924],[.56*s,.791],[.334*s,.546]],.024,.071,.009)
  plate(trim,[[.234*s,.498],[.427*s,.693],[.527*s,.736],[.383*s,.532],[.261*s,.462]],-.039,.049,.008)
  tube(brass,[[.121*s,.46,-.044],[.259*s,.606,-.065],[.461*s,.778,-.03],[.539*s,.842,-.029]],.02,6)
  tube(light,[[.159*s,.464,.047],[.302*s,.609,.078],[.486*s,.77,.069]],.013,6)
  tag(mark,.38*s,.666,.061,.041,.093,.017,.002,[0,0,-s*.762])
 }
}
function dock({hull,boss,rim,plate,tag}){
 for(const s of sides){
  hull(carbon,[[.31,.048,.045,-.215,.185*s],[.414,.066,.074,-.251,.239*s],[.566,.076,.085,-.285,.263*s],[.637,.044,.057,-.294,.232*s]],.58,8)
  plate(trim,[[.211*s,.456],[.195*s,.583],[.236*s,.648],[.32*s,.612],[.329*s,.507],[.298*s,.472]],-.343,.061,.008)
  boss(seal,.266*s,.552,-.377,.054,.034,'z',10)
  rim(brass,.266*s,.552,-.396,.042,.016,.018,'z',.67,4.87,10)
  boss(light,.266*s,.552,-.4,.022,.015,'z',8)
  tag(amber,.245*s,.627,-.37,.016,.019,.016,.003)
 }
}
function plateGuard({plate,tag,local}){
 for(const s of sides){
  local([s*.143,.449,.222],[.17,s*.38,0],()=>{
   plate(carbon,[[-.064*s,-.099],[-.074*s,.089],[.032*s,.127],[.119*s,.083],[.127*s,-.031],[.044*s,-.105]],0,.068,.011)
   plate(shell,[[-.044*s,-.077],[-.061*s,.059],[.039*s,.108],[.104*s,.073],[.094*s,-.017],[.038*s,-.08]],.029,.041,.008)
   tag(copper,.013*s,.033,.052,.13,.025,.014,.003,[0,0,s*.389])
   tag(mark,.025*s,-.025,.052,.101,.017,.014,.003,[0,0,s*.389])
  })
 }
}
function cell({hull,boss,tag}){
 for(const s of sides){
  hull(basalt,[[.16,.041,.036,-.207,.128*s],[.202,.059,.059,-.273,.164*s],[.331,.059,.062,-.331,.179*s],[.373,.045,.045,-.318,.16*s]],.67,10)
  boss(brass,.166*s,.27,-.32,.052,.203,'y',10)
  boss(seal,.166*s,.266,-.326,.054,.139,'y',10,.082)
  tag(amber,.166*s,.273,-.382,.023,.089,.014,.002)
 }
}
function crystal({plate,local}){
 for(const s of sides){
  local([s*.117,.249,.163],[.088,s*.356,0],()=>{
   plate(brass,[[-.054,.006],[0,.067],[.052,0],[0,-.071]],0,.046,.006)
   plate(lens,[[-.042,.006],[0,.051],[.04,0],[0,-.055]],.026,.028,.004)
   plate(light,[[-.024,.006],[0,.039],[.021,0],[0,-.042]],.04,.024,.004)
   plate(pilot,[[0,.03],[.005,.014],[.017,-.001],[.006,-.013]],.052,.008,.001)
  })
 }
}
function clockRing({rim,tag,local}){
 for(let j=0;j<4;j++){
  const a=.5*j*PI
  rim(brass,0,0,0,.382,.018,.036,'z',a+.041,1.392,11)
  rim(light,0,0,0,.353,.011,.022,'z',a+.163,1.22,10)
  local([.364*cos(a),.364*sin(a),0],[0,0,a],()=>{
   tag(trim,0,0,0,.073,.064,.057,.006)
   tag(bone,0,0,-.023,.024,.042,.04,.004)
  })
 }
}

// Проекторы «Фронта» раскрываются по обе стороны от основания ранца.
function front({plate,tube,boss}){
 for(const s of sides){
  plate(basalt,[[.095*s,.041],[.238*s,.182],[.323*s,.168],[.455*s,.034],[.384*s,-.119],[.26*s,-.058]],0,.054,.008)
  plate(bone,[[.152*s,.083],[.249*s,.214],[.338*s,.186],[.473*s,.039],[.395*s,.063],[.286*s,.137]],0,.078,.008)
  tube(light,[[.152*s,.083,-.044],[.253*s,.176,-.044],[.319*s,.153,-.044],[.439*s,.034,-.044]],.015)
  tube(light,[[.152*s,.083,.044],[.253*s,.176,.044],[.319*s,.153,.044],[.439*s,.034,.044]],.015)
  boss(copper,.322*s,.018,0,.063,.071,'z',10)
  boss(light,.322*s,.018,0,.035,.086,'z',10)
 }
}
import {shiftEquipment,shiftMotion} from './suitShift.js'
export function equipment(h){
 shiftEquipment(h)
 const {mods,m,body,role}=h
 if(mods.includes('wing')){
  h.wing=mount(body,'wing',m,wing)
  h.wing.position.z=-.448
 }
 if(mods.includes('drone'))mount(body,'drone',m,dock)
 if(mods.includes('plate'))mount(body,'plate',m,plateGuard).scale.x=h.fit.torso
 if(mods.includes('battery'))mount(body,'battery',m,cell)
 if(mods.includes('prism'))mount(body,'prism',m,crystal).scale.x=h.fit.torso
 if(mods.includes('halo')){
  h.crown=mount(body,'crown',m,clockRing)
  h.crown.position.set(0,.724,-.502)
 }
 if(role==='ghost'){
  h.fins=[]
  for(const s of sides){
    const upper=mount(h.pelvis,'vane'+s,m,F=>vane(F,s))
    upper.position.set(.131*s,.071,-.142)
    const tip=mount(upper,'tip'+s,m,F=>tail(F,s))
    tip.position.set(.039*s,-.31,-.043)
    h.fins.push({s,upper,tip})
  }
 }
 if(role==='engineer'){
  h.jib=mount(body,'jib',m,jib)
  h.jib.position.set(-.244,.621,-.248)
  h.clamp=mount(h.jib,'clamp',m,gripper)
  h.clamp.position.set(0,.274,0)
 }
 if(role==='conduit'){
  h.coil=mount(body,'coil',m,coil)
  h.coil.position.set(0,.777,-.326)
 }
 if(role==='sniper'){
  h.stabilizer=mount(body,'stabilizer',m,stabilizer)
  h.stabilizer.position.set(0,.592,-.323)
 }
 if(role==='titan'){
  h.radiator=mount(body,'radiator',m,radiator)
  h.radiator.position.set(0,.604,-.299)
 }
 if(role==='vanguard'){
  h.projector=mount(body,'front',m,front)
  h.projector.position.set(0,.565,-.261)
 }
}
export function animateKit(h,t,dt,dash,cast,res,reduce,p,die){
 const rate=reduce?0:1
 h.energy+=(res-h.energy)*(1-Math.exp(-dt*18))
 if(h.wing){
  h.wing.rotation.x=.066+.32*dash
  h.wing.scale.x=1+.205*dash
 }
 if(h.crown)h.crown.rotation.z=t*.178*rate
 const deploy=Math.max(h.energy,cast)
 if(h.aux)shiftMotion(h,t,deploy,rate,dash,die)
 if(h.fins){
  // Сегменты движутся от бедра с запаздыванием свободной кромки.
  const force=.46*h.run+Math.max(dash,cast)*.69+.206*h.energy+.54*die
  h.flutter+=(force-h.flutter)*(1-Math.exp(-dt*12))
  for(const {s,upper,tip} of h.fins){
   const wind=sin(h.stride*2*PI+s)*h.run*.119+.016*sin(t*3.4+s)
   const bank=h.turn*.314+h.dirX*h.run*.241
   upper.rotation.set(.343+force+wind*rate,.31*s+bank*.63,.157*s+s*deploy*.28+bank)
   tip.rotation.set(.271+h.flutter*.48+wind*rate*.73,.04*s,.07*s+bank*.51)
  }
 }
 if(h.jib){
   h.jib.rotation.z=.401+.52*deploy+.078*h.run
   h.jib.rotation.x=.069+.74*cast+.106*h.energy
   h.clamp.rotation.set(.007-.51*cast-.133*h.energy,.302-.641*cast+.11*sin(t*1.624)*rate,.138)
 }
 if(h.coil){
   const fold=h.crown?.83:1
   h.coilAngle+=dt*(.31+deploy*2.39)*rate
   h.coil.rotation.set(-.09-.12*deploy,0,h.coilAngle)
   h.coil.scale.setScalar(fold*(1+.298*deploy))
   h.coil.position.y=.797+.071*deploy+.021*sin(t*3.187)*rate
 }
 if(h.stabilizer){
   h.stabilizer.visible=deploy>.025
   h.stabilizer.scale.set(.32+.841*deploy,.436+deploy*.63,1)
   h.stabilizer.rotation.x=-.159*deploy
 }
 if(h.radiator){
   if(p.cast>0)h.guard=p.iframes||0
   else h.guard=Math.min(p.iframes||0,Math.max(0,h.guard-dt))
   const vent=Math.max(deploy,Math.min(1,h.guard/.26))
   h.radiator.position.y=.612+.197*vent
   h.radiator.scale.x=.918+.145*vent
 }
 if(h.projector){
   const active=Math.max(h.energy,cast)
   h.projector.visible=active>.014
   h.projector.scale.set(.42+.79*active,.46+.61*active,1)
   h.projector.position.y=.478+.172*active
   h.projector.rotation.x=-.19*active
 }
}

function stabilizer({plate,tube,boss}){
 for(const s of sides){
  plate(trim,[[.036*s,-.022],[.293*s,.076],[.533*s,.257],[.506*s,.15],[.237*s,-.018]],0,.047,.006)
  tube(brass,[[.055*s,-.044,-.026],[.248*s,.013,-.03],[.438*s,.154,-.03]],.012,6)
  tube(light,[[.273*s,.063,.029],[.384*s,.147,.029],[.545*s,.258,.019]],.012,6)
  boss(titanium,.334*s,.083,0,.043,.074,'z',8)
  boss(light,.334*s,.083,0,.02,.081,'z',8)
 }
}
function radiator({hull,tag,rim}){
 for(const s of sides){
  hull(carbon,[[-.024,.058,.068,0,.205*s],[.064,.076,.084,-.014,.205*s],[.134,.066,.071,-.034,.215*s]],.58,10)
  rim(light,.209*s,.124,-.031,.057,.018,.021,'y',0,2*PI,12)
  for(let i=0;i<3;i++)tag(i===2?mark:brass,.201*s,.017+.042*i,-.023,.197,.023,.175,.006,[-.3,0,.108*s])
  tag(light,.205*s,.082,.041,.087,.013,.046,.002)
 }
}

function vane({plate,tag,tube},s){
 plate(trim,[[-.073*s,.059],[.056*s,.031],[.137*s,-.205],[.055*s,-.413],[-.053*s,-.236]],0,.081,.008)
 plate(shell,[[-.049*s,.078],[.084*s,.031],[.13*s,-.117],[.023*s,-.239]],-.028,.068,.009)
 plate(mark,[[.048*s,-.03],[.084*s,-.021],[.104*s,-.119],[.051*s,-.162]],-.06,.017,.002)
 tube(copper,[[-.039*s,.062,-.073],[-.013*s,-.188,-.058],[.031*s,-.293,-.064]],.012,6)
 tag(light,.078*s,-.243,-.048,.025,.113,.021,.003,[0,0,-.28*s])
}
function tail({plate,tube},s){
 plate(trim,[[-.076*s,.083],[.012*s,.147],[.086*s,.089],[.118*s,-.214],[.057*s,-.427],[-.042*s,-.274]],0,.069,.009)
 plate(shell,[[.04*s,.082],[.092*s,.038],[.106*s,-.229],[.063*s,-.398],[.021*s,-.216]],-.009,.077,.006)
 plate(mark,[[-.044*s,-.104],[.042*s,-.214],[.067*s,-.395],[-.016*s,-.296]],-.032,.028,.004)
 tube(light,[[.092*s,-.127,-.051],[.084*s,-.207,-.05],[.061*s,-.32,-.047]],.009,6)
}
function jib({hull,boss,tube,plate,tag}){
 boss(carbon,0,0,0,.098,.189,'x',12)
 boss(titanium,-.096,0,0,.071,.061,'x',10)
 boss(copper,-.126,0,0,.049,.036,'x',8)
 hull(basalt,[[.011,.053,.07],[.124,.068,.073],[.212,.063,.078],[.278,.055,.061]],.56,8)
 plate(shell,[[-.087,.039],[-.019,.063],[.036,.016],[.071,.238],[-.041,.269],[-.092,.197]],-.059,.057,.006,'zy')
 tag(mark,-.034,.177,.067,.088,.051,.041,.004)
 tube(brass,[[.047,.042,.006],[.092,.121,-.015],[.089,.259,-.006],[.053,.283,.011]],.02,6)
}
function gripper({hull,plate,boss,rim,tag}){
 boss(titanium,0,0,0,.086,.211,'x',11)
 boss(copper,-.119,0,0,.061,.041,'x',10)
 boss(brass,.106,0,0,.048,.028,'x',10)
 boss(carbon,.122,0,0,.03,.021,'x',8)
 boss(seal,-.139,0,0,.032,.024,'x',8)
 hull(shell,[[.016,.088,.084,.013],[.122,.101,.082,.026],[.183,.079,.061,.029]],.58,10,'z')
 boss(carbon,0,.037,.179,.064,.073,'z',11)
 rim(brass,0,.037,.215,.056,.013,.024,'z',0,2*PI,14)
 boss(lens,0,.037,.223,.043,.027,'z',12)
 boss(light,0,.037,.239,.022,.015,'z',10)
 for(const s of sides){
  plate(trim,[[.101,-.021],[.123,.059],[.226,.027],[.292,-.067],[.234,-.048],[.176,-.007]],s*.086,.046,.006,'zy')
  tag(copper,.108*s,.022,.175,.032,.028,.069,.002,[.253,0,0])
 }
}
// Три свободных сегмента повторяют тройной захват «Затмения».
function coil({rim,plate,local,boss}){
 for(let j=0;j<3;j++){
  const a=j*2*PI/3
  rim(brass,0,0,0,.339,.021,.044,'z',a+.038,1.804,17)
  rim(trim,0,0,0,.316,.04,.031,'z',a+.114,1.527,15)
  rim(light,0,0,0,.309,.014,.047,'z',a+.126,1.482,14)
  local([0,0,0],[0,0,a],()=>{
   plate(shell,[[.295,-.119],[.329,-.08],[.36,.017],[.354,.081],[.311,.121],[.282,.064]],0,.077,.009)
   boss(copper,.321,-.006,0,.061,.088,'z',12)
   boss(lens,.321,-.006,0,.045,.112,'z',11)
   boss(light,.321,-.006,0,.026,.129,'z',10)
  })
 }
}
