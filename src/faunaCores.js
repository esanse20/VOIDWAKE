// Secondary boss mechanisms. The same aperture value as the main
// doors drives each clear path to the weak point. All pieces are
// skinned by the original rig and share its time and contact state.
import {P,plate,cable,pod,arc,barrel,joint,sides,TAU} from './faunaSurface.js'
import {ease} from './faunaGait.js'
const {sin,cos}=Math

// Blast doors carry shutters over their lock actuators. The two
// clamp jaws have different openings for a press and a sweep.
function sentinel(root){
  for(const s of sides){
    const g=joint(root.getObjectByName('door'+s),'actuator'+s,s*.443,.076,.124)
    plate(g,[[0,-.382,.003,.075,.062],[s*.073,-.217,.097,.117,.086],[s*.121,.173,.077,.124,.121],[s*.033,.453,-.019,.136,.092]],P.rust,'enamel','y')
    barrel(g,[s*.095,.074,.168],'y',.082,.364,P.silver,'metal',8)
    for(const q of sides){
      barrel(g,[s*.095,.059+.162*q,.168],'y',.113,.081,P.rubber,'rubber',9)
      barrel(g,[s*.095,.059+.112*q,.168],'y',.094,.036,P.amber,'beacon',9)
    }
    arc(g,[s*.105,.334,.093],'z',.126,.04,.063,P.brass,'alloy',.172,TAU-.398,10)
    barrel(g,[s*.105,.334,.133],'z',.093,.096,P.nerve,'beacon',10)
    cable(g,[[s*.108,.356,.049,.037],[s*.214,.431,.036,.034],[s*.301,.409,-.012,.035],[s*.312,.329,-.077,.041],[s*.22,.144,-.088,.053]],P.tar,'rubber',6)
    const wrist=root.getObjectByName('press'+s)
    for(const q of sides){
      const lock=joint(wrist,'gauge'+s+':'+q,s*.155,.192*q,.306)
      // Hammer cleats on the intact press, feeding hooks on the infected one.
      plate(lock,[[0,.047*q,-.067,.109,.084],[s*.21,.184*q,.042,.148,.106],[s*.33,.238*q,.32,.118,.089],[s*.307,.202*q,.636,.089,.071],[s*.18,.164*q,.763,.069,.056]],s>0?P.organ:P.oxide,s>0?'muscle':'enamel','z')
      plate(lock,[[s*.288,.211*q,.361,.071,.091],[s*.333,.223*q,.553,.097,.083],[s*.282,.204*q,.733,.072,.062],[s*.148,.109*q,.901,.016,.027]],s>0?P.bone:P.chalk,s>0?'bone':'alloy','z','blade')
      cable(lock,[[s*.071,.136*q,.019,.035],[s*.301,.207*q,.081,.037],[s*.392,.251*q,.334,.033],[s*.372,.248*q,.631,.021]],s>0?P.nerve:P.amber,'beacon',5)
    }
  }
}
function deploySentinel(r,e,t,w,k,phase,weak){
  const crush=e.action==='presses'||e.action==='slam'
  for(const s of sides){
    const seal=r['actuator'+s],split=ease(s<0?1:2,s<0?2:3,phase)
    seal.rotation.set(-.162+.066*sin(t*4+s)+.327*w-.133*k,s*(.12+.511*weak),-s*(.158*split+.611*weak+.264*w))
    for(const q of sides){
      const g=r['gauge'+s+':'+q]
      g.rotation.set(-q*(.146+.069*cos(3*t+s)+.089*split+(crush?.571:.247)*w-.216*k),
        s*(.057+.143*split+(crush?.029:.336)*w-.178*k),s*q*(.136+.391*w))
    }
  }
}

// Between the large gelatinous sails, thin protective petals unfurl
// around a row of luminous spores. Opening travels around the colony.
function mother(root){
  const b=root.getObjectByName('body')
  for(let i=0;i<6;i++){
    const a=TAU*i/6
    const g=joint(b,'filament'+i,.29*sin(a),.626,.29*cos(a))
    plate(g,[[0,.138,.029,.144,.139],[-.038,.251,.457,.183,.148],[-.13,.263,.911,.139,.086],[-.14,.136,1.228,.076,.082],[-.037,-.098,1.402,.054,.071]],P.indigo,'muscle','z','bone')
    plate(g,[[0,.149,.174,.071,.084],[-.104,.346,.468,.157,.129],[-.241,.369,.833,.111,.094],[-.337,.271,1.151,.029,.044]],i%2?P.ice:P.lilac,'prism','z','fin')
    cable(g,[[.089,.211,.242,.043],[.066,.354,.479,.054],[.016,.356,.826,.047],[-.062,.172,1.172,.028],[.053,-.119,1.382,.041]],P.aqua,'vein',5)
    const bud=joint(g,'bud'+i,-.043,-.092,1.404)
    pod(bud,[0,-.043,0],[.158,.23,.163],P.rose,'amber',7)
    for(const d of sides){
      plate(bud,[[0,.149,-.039,.078,.099],[d*.081,.027,.059,.119,.122],[d*.097,-.162,.094,.087,.103],[d*.164,-.303,-.043,.056,.082],[d*.198,-.413,-.144,.013,.024]],d>0?P.orchid:P.frost,'prism','y','blade')
      cable(bud,[[d*.076,.084,.144,.037],[d*.132,-.111,.176,.039],[d*.159,-.239,.084,.025],[d*.199,-.41,-.144,.009]],P.nerve,'beacon',5)
    }
    pod(bud,[0,-.191,.094],[.087,.171,.124],i%2?P.nerve:P.aqua,'beacon',6)
  }
}
function deployMother(r,e,t,w,k,phase,weak){
  const release=e.action==='brood'||e.action==='petals',frost=e.action==='frost'
  const spread=ease(1,2,phase),inversion=ease(2,3,phase)
  for(let i=0;i<6;i++){
    const a=TAU*i/6,h=sin(t*3.1+1.178*i),g=r['filament'+i],bud=r['bud'+i]
    const open=ease(i*.069,i*.069+.577,w),lift=(i%2?spread:inversion)
    g.rotation.set(.044+.137*h-.344*lift-(release?.418:.186)*open+.299*k-.197*weak,
      a+.112*cos(t*1.94+i)+.218*spread+.197*open,.172*h+.318*open,'YXZ')
    g.scale.z=.813+.108*spread+.156*inversion+.131*open
    bud.rotation.set(.137*h+(frost?.86:.416)*open-.38*k,.19*h-.09*i,.54*h+.219*lift)
    bud.scale.setScalar(.741+.074*h+.104*spread+.097*inversion+(release?.364:.181)*open-.226*k)
  }
}

// The diver still has one working oxygen valve. A collapsed hose
// pulses on the left while the right shoulder opens into a second maw.
function remnant(root){
  const g=joint(root.getObjectByName('helm'),'umbilical',-.407,-.029,.089)
  barrel(g,[-.052,.011,.061],'x',.197,.253,P.rust,'enamel',9)
  arc(g,[-.179,.011,.061],'x',.156,.042,.054,P.silver,'metal',.174,5.644,12)
  barrel(g,[-.186,.011,.061],'x',.116,.104,P.aqua,'beacon',9)
  for(const s of sides){
    const y=s*.063
    cable(g,[[-.067,.023+y,.057,.091],[-.186,.084+y,.246,.086],[-.243,.032+y,.447,.083],[-.207,-.151+y,.566,.075],[-.086,-.362+y,.533,.07],[.032,-.456+y,.412,.048]],P.tar,'rubber',7)
    cable(g,[[-.126,.101+y,.144,.029],[-.236,.134+y,.249,.025],[-.303,.066+y,.419,.03],[-.283,-.178+y,.559,.024],[-.135,-.369+y,.566,.022]],s<0?P.brass:P.aqua,s<0?'alloy':'vein',5)
  }
  const growth=joint(root.getObjectByName('shoulder1'),'bloom',.171,.234,.031)
  plate(growth,[[.048,.025,-.219,.173,.151],[.181,.037,-.014,.266,.241],[.207,.128,.249,.211,.207],[.156,.073,.374,.121,.133]],P.tendon,'muscle','z','bone')
  for(let i=0;i<4;i++){
    const x=-.044+.144*i
    const blade=joint(growth,'rake'+i,x,.076+.086*sin(i),-.047)
    plate(blade,[[0,.013,-.092,.099,.149],[.082,.159,.087,.166,.182],[.133,.37,.229,.127,.148],[.097,.487,.524,.096,.119],[.051,.419,.711,.024,.021]],i%2?P.tendon:P.wine,'amber','z','bone')
    plate(blade,[[.125,.391,.181,.067,.088],[.131,.563,.39,.111,.144],[.104,.591,.657,.074,.089],[.047,.494,.878,.044,.069],[.011,.324,.967,.013,.018]],i===2?P.ruby:P.ivory,i===2?'muscle':'bone','z','blade')
    cable(blade,[[.193,.211,.012,.043],[.224,.341,.174,.031],[.23,.488,.371,.038],[.178,.557,.613,.026],[.093,.501,.866,.013]],P.nerve,'beacon',5)
  }
}
function deployRemnant(r,e,t,w,k,phase,weak){
  const arc=e.action==='cleave'||e.action==='wheel',bloom=ease(2,3,phase),split=ease(1,2,phase)
  r.umbilical.rotation.set(.161*sin(t*4.3)-.32*w+.291*k,-.05-.28*weak,.214*split+.098*cos(t*3))
  r.bloom.rotation.set(-.247+.097*sin(t*3.93)-.344*bloom+(arc?.238:.614)*w-.258*k,.31+.412*w-.216*k,-.33*split-.29*bloom)
  r.bloom.scale.setScalar(.754+.287*split+.251*bloom+.18*w)
  for(let i=0;i<4;i++){
    const g=r['rake'+i],v=ease(.072*i,.68+.073*i,w)
    g.rotation.set(.067*sin(i+t*2.9)-.276*v+.311*k,(i-1.5)*(.136+.192*bloom+(arc?.291:.116)*v),.319-.176*i+.116*v)
  }
}

// Four percussion drills. The split pick-heads unlock to vent heat, or
// fold together around the rising ice spikes on a freezing attack.
function heart(root){
  // Fissures sit on the individual pieces of crust, so they separate
  // with the molten plates instead of painting a line across the void.
  for(let i=0;i<7;i++){
    const g=joint(root.getObjectByName('crust'+i),'vent'+i,0,.066,.829)
    const s=i%2?1:-1
    plate(g,[[s*.108,-.493,-.086,.096,.073],[s*.153,-.281,.112,.083,.061],[-s*.043,-.104,.082,.135,.09],[-s*.155,.152,.106,.091,.092],[s*.014,.431,.039,.096,.084],[s*.184,.696,-.206,.051,.041]],P.rust,'amber','y','flint')
    cable(g,[[s*.11,-.493,-.061,.014],[s*.15,-.281,.154,.03],[-s*.05,-.101,.151,.041],[-s*.145,.161,.188,.052],[s*.018,.433,.11,.029],[s*.164,.681,-.164,.018]],P.amber,'beacon',5)
    plate(g,[[-s*.123,.014,.078,.049,.045],[-s*.268,.123,.114,.096,.067],[-s*.363,.232,.193,.054,.097],[-s*.397,.478,.296,.016,.026]],i%2?P.oxide:P.brass,'amber','y','blade')
  }
  for(let i=0;i<4;i++){
    const ram=root.getObjectByName('ram'+i)
    const collet=joint(ram,'collet'+i,0,.317,.087)
    barrel(collet,[0,0,0],'y',.253,.134,P.rust,'enamel',10)
    arc(collet,[0,.096,0],'y',.242,.042,.063,P.brass,'metal',0,TAU,10)
    for(const s of sides){
      const blade=joint(collet,'pick'+i+':'+s,.119*s,.143,0)
      plate(blade,[[0,-.074,.095,.134,.159],[.119*s,.064,.043,.144,.187],[.181*s,.338,.064,.116,.193],[.113*s,.517,.059,.096,.131],[-.041*s,.643,.057,.031,.053]],P.iron,'metal','y','flint')
      plate(blade,[[s*.127,.013,.181,.111,.067],[s*.188,.138,.222,.103,.069],[s*.241,.334,.188,.113,.082],[s*.183,.524,.116,.059,.067],[s*.037,.65,.063,.029,.041]],P.oxide,'enamel','y','blade')
      cable(blade,[[s*.099,.086,.238,.039],[s*.156,.195,.276,.042],[s*.225,.344,.262,.032],[s*.153,.537,.177,.024],[s*.047,.65,.093,.019]],P.amber,'beacon',5)
      barrel(blade,[.216*s,.151,.093],'x',.132,.144,P.steel,'alloy',8)
      barrel(blade,[.301*s,.151,.093],'x',.086,.034,P.bone,'bone',7)
    }
  }
}
function deployHeart(r,e,t,w,k,phase,weak){
  const cold=e.action==='freeze',eruption=e.action==='eruption'
  for(let i=0;i<7;i++){
    const g=r['vent'+i]
    const glow=ease(i*.048,.614+i*.043,w)
    g.scale.z=.77+.113*sin(t*4.8+i)+(cold?-.59:eruption?.88:.51)*glow-.411*k
    g.rotation.x=.02+.041*ease(1,3,phase)+.196*glow
  }
  for(let i=0;i<4;i++){
    const g=r['collet'+i],j=sin(t*3.22+i*1.12),lift=ease(i*.063,.679+i*.079,w)
    const spread=ease(1,2,phase),open=ease(2,3,phase)
    g.scale.setScalar(1.09+.19*lift+.087*spread)
    g.rotation.set(.31+.051*j+.131*spread+.15*lift,(i%2?-1:1)*(.214*j+.137*lift+open*.316),0)
    for(const s of sides){
      r['pick'+i+':'+s].rotation.set(.086*j+.167*k,s*(.064+.211*lift),
        -s*(.244+.081*j+.124*spread+.124*open+(cold?-.249:eruption?.718:.376)*lift-.162*k+.217*weak))
    }
  }
}

// A broken astrolabe itself becomes a shutter. The recording attack
// lines up the sighting wheels. During the rift, they separate.
function horizon(root){
  const g=joint(root.getObjectByName('body'),'orrery',0,.067,.176)
  for(let i=0;i<3;i++){
    const a=TAU*i/3
    arc(g,[0,0,0],'z',.941,.054,.084,i===1?P.iron:P.brass,'alloy',a+.19,1.644,15)
    arc(g,[0,0,.081],'z',.932,.013,.022,i===1?P.aqua:P.hot,'beacon',a+.293,1.438,12)
    const wheel=joint(g,'wheel'+i,.941*cos(a),.941*sin(a),.041)
    arc(wheel,[0,0,.039],'z',.182,.041,.067,P.copper,'alloy',0,TAU,12)
    pod(wheel,[0,0,.076],[.113,.113,.113],i===1?P.nerve:P.frost,'beacon',7)
    for(const s of sides){
      plate(wheel,[[.016,.138*s,.061,.084,.093],[.224,.231*s,.136,.096,.116],[.398,.188*s,.127,.086,.063],[.549,.129*s,.043,.036,.027]],s>0?P.ivory:P.slate,s>0?'bone':'prism','x','blade')
    }
  }
  for(const s of sides){
    const crown=joint(root.getObjectByName('horn'+s),'diadem'+s,0,.196,.146)
    for(let i=0;i<3;i++){
      const x=s*(.038+.177*i),h=1.239-.183*i
      plate(crown,[[x,-.154,.019,.115,.068],[x+.138*s,.289,.076,.148,.113],[x+.281*s,.613*h,.023,.093,.092],[x+.204*s,.922*h,-.061,.049,.043],[x+.141*s,h,-.097,.018,.024]],i===0?P.brass:P.night,i===0?'alloy':'prism','y','flint')
      plate(crown,[[x+.12*s,.093,.117,.037,.041],[x+.193*s,.321,.179,.063,.034],[x+.277*s,.673*h,.101,.034,.022],[x+.164*s,.964*h,-.014,.018,.021]],i===1?P.nerve:P.hot,i===1?'beacon':'amber','y','blade')
    }
  }
}
function deployHorizon(r,e,t,w,k,phase,weak){
  const record=e.action==='record',rift=e.action==='rift',open=ease(1,2,phase),bloom=ease(2,3,phase)
  r.orrery.rotation.set(.243*sin(t*1.34)+.25*open-.38*bloom+.216*w,.172*cos(t*1.77)-.146*open,-.214*t+.422*w-.274*k)
  r.orrery.scale.setScalar(.89+.139*open+.077*bloom+(rift?.193:.031)*w+.125*weak)
  r.orrery.position.z=.142+.078*sin(t*1.8)+.316*w-.064*k
  for(let i=0;i<3;i++){
    const g=r['wheel'+i],a=TAU*i/3
    g.rotation.set(.06*sin(t*2.13+i),.34*bloom-(record?.08:.73)*w,a+.15*cos(t*2.33+i)*(1-w)+.186*k,'ZXY')
    g.position.z=.094+.043*sin(t*2.17+i)*(1-w)+(record?.234:.067)*w
  }
  for(const s of sides){
    r['diadem'+s].rotation.set(-.21+.068*cos(3.21*t)-.19*open+.116*w-.253*k,s*(.198+.154*bloom),
      s*(.246-.16*open-.361*bloom+(record?.126:-.314)*w+.194*k))
    r['diadem'+s].scale.y=.591+.172*open+.216*bloom+.138*w-.144*k
  }
}

export const crowns={sentinel,mother,remnant,heart,horizon}
export const deploy={sentinel:deploySentinel,mother:deployMother,remnant:deployRemnant,heart:deployHeart,horizon:deployHorizon}
