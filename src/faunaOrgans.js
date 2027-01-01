
// Secondary articulation shares the skin and the same release frame as
// the attack. All hinges are local to the original parent bone. Nothing
// starts an attack, draws another warning or sets a simulation flag.
import {P,plate,cable,pod,arc,barrel,joint,sides,TAU} from './faunaSurface.js'
import {ease} from './faunaGait.js'
const {sin,cos,min}=Math

function channel(g,points,color=P.amber){
  cable(g,points,P.tar,'rubber',5)
  cable(g,points.map(([x,y,z,r])=>[x,y+r*.73,z,r*.58]),color,'beacon',5)
}
function lens(g,x,y,z,r,color){
  barrel(g,[x,y,z],'z',r*1.41,.84*r,P.iron,'alloy',8)
  barrel(g,[x,y,z+r*.51],'z',r,.49*r,color,'beacon',8)
}

// Paired scutes lie flush during pursuit and spring open together as
// the hound sets its weight for the leap.
function hound(root,b){
  for(const s of sides){
    const g=joint(b,'hackle'+s,s*.19,.262,.19)
    for(let i=0;i<3;i++){
      const z=-i*.144,l=.46-i*.084
      plate(g,[[0,.047,z,.067,.088],[s*.085,.15,z-.098,.105,.093],[s*.14,.25,z-.236,.068,.082],[s*.103,l,z-.358,.013,.017]],i===1?P.iron:i?P.bone:P.ruby,i?'alloy':'amber','z','blade')
      cable(g,[[s*.064,.077,z,.023],[s*.168,.162,z-.103,.025],[s*.194,.25,z-.236,.022],[s*.109,l,z-.358,.007]],P.scarlet,'vein',5)
    }
    lens(root.getObjectByName('skull'),s*.217,.067,.237,.044,P.hot)
  }
}
function poseHound(r,e,t,w,k){
  for(const s of sides){
    const g=r['hackle'+s],open=ease(s>0?.06:.16,.88,w)
    g.rotation.set(-.33+.13*sin(t*3+s)+.91*open-.52*k,s*(.064-.123*open),-s*(.225+.491*open))
  }
}

// A three-cell receiver unfolds in firing order.
function orb(root){
  for(let i=-1;i<=1;i++){
    const pin=root.getObjectByName('pin'+i),g=joint(pin,'petalGun'+i,.069*i,-.133,.239)
    arc(g,[0,0,.034],'z',.087,.031,.047,P.copper,'alloy',-.48,TAU-1.24,8)
    plate(g,[[0,.077,-.076,.054,.041],[0,.112,.027,.093,.062],[0,.125,.177,.067,.037],[0,.181,.262,.017,.024]],P.ruby,'enamel','z','blade')
    cable(g,[[0,.104,-.072,.022],[0,.143,.031,.029],[0,.158,.17,.016],[0,.198,.262,.009]],P.nerve,'beacon',5)
    lens(g,0,0,.074,.054,P.nerve)
  }
  for(const s of sides){
    const g=root.getObjectByName('yoke'+s)
    plate(g,[[s*.079,.179,-.086,.072,.089],[s*.266,.067,-.104,.126,.118],[s*.439,.096,-.128,.087,.082],[s*.512,.149,-.163,.018,.024]],P.ruby,'enamel','x','fin')
    channel(g,[[s*.087,.246,-.083,.028],[s*.266,.198,-.104,.032],[s*.452,.171,-.126,.024],[s*.512,.149,-.163,.014]],P.scarlet)
  }
}
function poseOrb(r,e,t,w,k){
  for(let i=-1;i<=1;i++){
    const g=r['petalGun'+i],v=ease(.06+.13*(1+i),.86,w)
    g.rotation.set(.39-.76*v+.35*k,.11*i*v,i*(.73+.096*sin(3*t)+.543*v))
    g.scale.z=.72+.551*v-.29*k
  }
}

// A cracked respirator and an infected shoulder harness pull against
// each other at the end of the wind-up.
function suit(root){
  const skull=root.getObjectByName('skull'),g=joint(skull,'rescueMask',0,-.139,.207)
  plate(g,[[-.207,.057,-.039,.042,.044],[-.103,-.021,.096,.083,.061],[.073,-.019,.133,.094,.069],[.222,.051,.041,.035,.038]],P.oxide,'enamel','x')
  for(const s of sides){
    arc(g,[s*.125,-.038,.108],'z',.082,.031,.047,P.steel,'alloy',-.44,TAU-.71,8)
    lens(g,s*.125,-.038,.148,.055,P.amber)
    channel(g,[[s*.119,-.07,.111,.038],[s*.227,-.108,.069,.043],[s*.278,-.041,-.026,.041],[s*.264,.127,-.172,.046]],P.hot)
  }
  const hump=joint(root.getObjectByName('arm1'),'hump',.093,.052,-.014)
  plate(hump,[[.024,.018,.151,.093,.126],[.146,.146,.069,.138,.201],[.289,.183,-.175,.174,.198],[.366,.169,-.232,.057,.091]],P.ruby,'muscle','x','bone')
  for(let i=0;i<3;i++){
    const x=.104+.096*i
    plate(hump,[[x,.199,.043,.058,.096],[x+.07,.307,-.116,.061,.095],[x+.043,.35,-.35,.043,.049],[x+.008,.29,-.49,.011,.021]],P.ivory,'bone','z','blade')
  }
}
function poseSuit(r,e,t,w,k){
  r.rescueMask.rotation.set(.24+.128*sin(t*5)-.55*w+.245*k,.095*sin(t*3.1),-.133)
  r.hump.rotation.set(-.33+.116*cos(t*4)+.971*w-.517*k,.32-.529*w,.19+.282*w)
}

function shell(root){
  for(const s of sides){
    const g=joint(root.getObjectByName('door'+s),'dog'+s,s*.158,.356,.036)
    plate(g,[[0,-.166,-.547,.084,.085],[s*.052,.064,-.311,.199,.123],[s*.081,.099,.063,.193,.117],[s*.046,.016,.312,.156,.121],[0,-.072,.446,.09,.067]],P.iron,'enamel','z')
    for(let i=0;i<3;i++){
      const z=-.334+.24*i,y=.109+.061*sin(i*1.12)
      plate(g,[[-s*.126,y,z,.069,.074],[s*.04,y+.06,z+.027,.031,.079],[s*.224,y,z+.046,.047,.07],[s*.29,y-.145,z+.07,.031,.031]],P.brass,'alloy','x')
    }
    channel(g,[[-s*.106,.013,-.421,.025],[-s*.126,.14,-.138,.032],[-s*.115,.137,.161,.033],[-s*.082,.026,.356,.019]],P.amber)
  }
}
function poseShell(r,e,t,w,k){
  const weak=e.weak>0
  for(const s of sides){
    const g=r['dog'+s]
    g.rotation.set(.019*sin(t*3)+.445*w-.109*k,s*(.037-.16*w),-s*(weak?.82:.095+.21*w-.054*k))
  }
}

// Twin ice forks on the spinnerets tense toward the cast.
function spider(root){
  for(const s of sides){
    const g=joint(root.getObjectByName('spindle'+s),'loom'+s,.053*s,.064,.135)
    for(const d of sides){
      const x=.148*s*d
      plate(g,[[0,0,-.013,.044,.036],[x,.099,.095,.073,.067],[x*1.15,.282,.088,.061,.079],[x*1.18,.476,.152,.014,.026]],s*d>0?P.ice:P.slate,'prism','y','flint')
      cable(g,[[0,.047,.044,.022],[x,.099,.153,.029],[x*1.14,.281,.157,.021],[x*1.19,.462,.173,.009]],P.lilac,'beacon',5)
    }
    cable(g,[[-.158,.315,.096,.018],[0,.155,.137,.027],[.158,.315,.096,.018]],P.frost,'vein',5)
    lens(g,0,.19,.155,.056,P.lilac)
  }
}
function poseSpider(r,e,t,w,k){
  for(const s of sides){
    r['loom'+s].rotation.set(-.24+.166*sin(t*4+s)+1.426*w-.237*k,.25*s*w,-s*(.29+.17*w-.583*k))
  }
}

function leaper(root){
  for(const s of sides){
    const g=joint(root.getObjectByName('spring'+s),'shoe'+s,s*.204,-.058,-.023)
    plate(g,[[s*.03,.074,.054,.095,.123],[s*.087,-.061,-.096,.137,.194],[s*.164,-.168,-.263,.113,.124],[s*.123,-.257,-.415,.064,.063]],P.indigo,'prism','z','bone')
    arc(g,[s*.156,-.105,-.229],'x',.13,.052,.082,P.steel,'alloy',0,TAU,10)
    barrel(g,[s*.219,-.105,-.229],'x',.093,.079,P.nerve,'beacon',8)
    for(const d of sides){
      const x=.149*s
      plate(g,[[x,-.168,-.179,.093,.076],[x+.053*d,.019,-.325,.077,.102],[x+.113*d,.24,-.509,.052,.084],[x+.171*d,.366,-.633,.019,.027]],s*d>0?P.ice:P.rose,'prism','z','blade')
      cable(g,[[x,-.093,-.206,.032],[x+.065*d,.089,-.332,.023],[x+.13*d,.286,-.519,.025],[x+.168*d,.376,-.633,.009]],P.nerve,'vein',5)
    }
  }
}
function poseLeaper(r,e,t,w,k){
  for(const s of sides){
    r['shoe'+s].rotation.set(1.26+.095*sin(t*5+s)-.173*w+.231*min(1,e.jump||0)+.264*k,s*(.168+.319*w-.114*k),s*(.243-.223*w+.228*k))
  }
}

// Refracting vanes turn edge-on during escape.
function mirror(root){
  for(const s of sides){
    const g=joint(root.getObjectByName('sail'+s),'plane'+s,s*.34,.068,-.16)
    for(let i=0;i<3;i++){
      const x=s*(.123*i-.118),l=.77-.171*i
      plate(g,[[x,.019,.063,.087,.093],[x+s*.097,.081,-.218,.133,.087],[x+s*.233,.166,-l*.68,.103,.067],[x+s*.257,.221,-l,.017,.032]],i===1?P.indigo:P.aqua,'prism','z','flint')
      plate(g,[[x,.03,-.034,.061,.046],[x+s*.104,.156,-.246,.077,.059],[x+s*.207,.238,-l*.85,.012,.017]],i===1?P.nerve:P.frost,i===1?'beacon':'ice','z','blade')
    }
  }
}
function poseMirror(r,e,t,w,k){
  for(const s of sides){
    r['plane'+s].rotation.set(.16*sin(t*3.27-1.21)+.53*w-.22*k,-s*(.216+.642*w-.11*k),-s*(.27+.874*w-.41*k))
  }
}

// Infected conservatory. Three mouths bud in the actual order in
// which the parent colony consumes its charges. A spent husk stays open.
function hive(root,b){
  for(let i=0;i<3;i++){
    const g=joint(root.getObjectByName('valve'+i),'husk'+i,0,.388,.335)
    plate(g,[[0,-.183,.035,.109,.089],[0,.057,.127,.221,.092],[0,.323,.114,.158,.115],[0,.427,.036,.089,.129],[0,.526,-.061,.024,.021]],P.moss,'amber','y','bone')
    plate(g,[[0,-.006,.163,.161,.046],[0,.137,.237,.124,.062],[0,.341,.218,.104,.029],[0,.473,.101,.017,.024]],P.sage,'enamel','y','blade')
    for(const s of sides)cable(g,[[s*.079,.009,.199,.026],[s*.082,.116,.289,.036],[s*.04,.268,.272,.017]],P.acid,'beacon',5)
    pod(g,[0,.348,.176],[.092,.133,.113],P.ruby,'amber',7)
  }
}
function poseHive(r,e,t,w,k){
  for(let i=0;i<3;i++){
    const g=r['husk'+i],next=e.cycle===i
    g.rotation.x=e.cycle>i?1.54+.1*sin(t*2+i):.13+.054*sin(t*3+i)+(next?1.26:.12)*w
    g.rotation.z=.146*sin(t*2.15+i)+(next?.32*w:0)
    g.scale.setScalar(1.113+(next?.264*w:0))
  }
}

// A relay arch is incomplete until both mandibles align. Unlike a
// warning circle on the floor, it lives behind the actual shield.
function warden(root,b){
  for(const s of sides){
    const g=joint(b,'relayArch'+s,s*.133,.167,-.121)
    const a=s>0?-1.31:1.824
    arc(g,[0,.034,-.121],'z',.622,.061,.08,P.brass,'alloy',a,2.553,10)
    arc(g,[0,.034,-.172],'z',.563,.031,.047,P.hot,'beacon',a+.139,2.278,9)
    for(let i=0;i<3;i++){
      const q=a+.42+i*.82,x=cos(q),y=sin(q)
      plate(g,[[x*.556,y*.556+.041,-.204,.07,.092],[x*.636,y*.636+.04,-.11,.104,.119],[x*.651,y*.651+.04,.023,.101,.084],[x*.709,y*.709+.052,.146,.039,.037]],i===1?P.ivory:P.sage,'enamel','z','bone')
      lens(g,.692*x,.691*y+.048,.152,.04,P.acid)
    }
  }
}
function poseWarden(r,e,t,w,k){
  for(const s of sides){
    const g=r['relayArch'+s]
    g.position.x=s*(.133-.132*w+.187*k)
    g.rotation.set(.061*sin(2*t)+.18*w,-s*(.312+.128*sin(t*3+s)-.367*w+.66*k),s*(.346*w-.14*k))
  }
}

// Molt switches the position of the paired scutes. The fan still
// vanishes at its original threshold, before the next melee cast.
function morph(root,b){
  for(const s of sides){
    const g=joint(root.getObjectByName('skull'),'molars'+s,s*.129,.026,.186)
    plate(g,[[s*-.054,.041,-.1,.089,.084],[s*.082,-.006,.07,.113,.098],[s*.076,.061,.226,.069,.086],[s*.034,.167,.334,.034,.057],[s*-.003,.269,.416,.01,.011]],P.ruby,'amber','z','flint')
    cable(g,[[s*.106,.051,.041,.04],[s*.082,.164,.223,.037],[s*.027,.226,.347,.023]],P.nerve,'beacon',5)
    for(let i=0;i<3;i++){
      const z=.104+i*.084,h=.108+i*.062
      plate(g,[[s*.058,h-.116,z,.047,.049],[s*.112,h+.029,z+.01,.074,.057],[s*.084,h+.094,z-.026,.043,.039],[s*.016,h+.157,z-.053,.012,.008]],P.chalk,'bone','y','blade')
    }
    const limb=root.getObjectByName('blade'+s)
    cable(limb,[[0,0,0,.064],[s*.153,.176,.02,.071],[s*.231,.227,-.042,.016]],P.ruby,'muscle',6)
  }
}
function poseMorph(r,e,t,w,k){
  for(const s of sides){
    const g=r['molars'+s]
    g.scale.setScalar(e.molt?1:.566)
    g.rotation.set(e.molt?.79-.404*w+.281*k:.136+.144*sin(t*4+s),s*(e.molt?.141+.691*w-.26*k:.154),s*(.25+.39*w))
  }
}

// Foundry. Hinged saw guards pull off the cutting arc before release.
function cutter(root,b){
  for(const s of sides){
    const g=joint(root.getObjectByName('clutch'+s),'hood'+s,s*.039,.013,.276)
    arc(g,[0,0,0],'y',.349,.058,.068,P.iron,'metal',1.913,2.556,9)
    arc(g,[0,.032,0],'y',.334,.092,.057,P.oxide,'enamel',1.92,2.55,9)
    arc(g,[0,.096,0],'y',.29,.018,.026,P.amber,'beacon',2,2.33,9)
    for(let j=0;j<4;j++){
      const a=2.124+j*.713,x=sin(a),z=cos(a)
      cable(g,[[x*.297,.09,z*.297,.02],[x*.414,.09,z*.414,.039]],j===1?P.ivory:P.iron,'metal',5)
    }
    cable(g,[[0,0,-.09,.043],[s*.127,.065,-.246,.048],[s*.247,.032,-.239,.035]],P.steel,'alloy',5)
  }
}
function poseCutter(r,e,t,w,k){
  for(const s of sides){
    const g=r['hood'+s]
    g.rotation.set(.117-.763*w+.277*k,s*(.291+.677*w-.422*k),0)
    g.position.y=.018+.108*w
  }
}

// A twin carousel stores the heavy slugs. The exposed tip of the
// second cylinder remains hot a little longer than the first.
function mortar(root,b){
  for(const s of sides){
    const g=joint(root.getObjectByName('saddle'),'round'+s,s*.429,.213,-.044)
    barrel(g,[s*.058,0,.044],'z',.151,.544,P.iron,'metal',9)
    barrel(g,[s*.058,0,-.061],'z',.157,.142,P.brass,'alloy',9)
    for(const z of [-.201,.182])arc(g,[s*.058,0,z],'z',.141,.036,.033,P.copper,'alloy',0,TAU,8)
    plate(g,[[s*.057,.007,.084,.144,.139],[s*.057,.011,.245,.144,.144],[s*.053,.009,.34,.1,.098],[s*.052,.003,.43,.031,.035]],s>0?P.oxide:P.ivory,'enamel')
    barrel(g,[s*.055,0,.283],'z',.131,.048,P.amber,'beacon',9)
    channel(g,[[s*.062,.14,.044,.032],[s*.058,.151,.117,.037],[s*.052,.147,.226,.031]])
  }
}
function poseMortar(r,e,t,w,k){
  for(const s of sides){
    const g=r['round'+s],feed=ease(s>0?.39:.09,s>0?.93:.67,w)
    g.position.z=-.044+.213*feed-.184*k
    g.position.y=.213+.145*feed
    g.position.x=s*(.429+.088*w)
    g.scale.z=1.169+.28*feed
    g.rotation.z=s*(.405*sin(t*1.41)+.811*w-.69*k)
  }
}

// Double sparkgap. Separate upper and lower armatures hold two
// identical pairs of isolators beyond the original winding.
function coil(root,b){
  for(const s of sides){
    const g=joint(root.getObjectByName('winding'+s),'contact'+s,0,0,0)
    for(const d of sides){
      plate(g,[[d*.253,0,-.023,.081,.037],[d*.436,0,-.031,.127,.082],[d*.591,s*.034,-.091,.084,.066],[d*.718,s*.071,-.203,.053,.041]],P.oxide,'enamel','x')
      const at=.641*d
      barrel(g,[at,.124*s,-.147],'y',.087,.342,P.iron,'metal',8)
      for(let i=1;i<=3;i++)barrel(g,[at,.075*i*s,-.147],'y',.122-i*.006,.049,i===3?P.brass:P.ivory,'enamel',7)
      pod(g,[at,.306*s,-.147],[.061,.089,.069],P.hot,'beacon',6)
    }
  }
}
function poseCoil(r,e,t,w,k){
  for(const s of sides){
    const g=r['contact'+s]
    g.rotation.y=s*(.36*sin(t*2.47)+.86*w-.31*k)
    g.scale.y=.74+.19*sin(t*2.81+s)+.374*w+(s<0?-.31:.479)*k
  }
}

// A phase mantle behind each broken horn folds to a thin blade on
// entry to the warp and snaps into a broad outline on return.
function shade(root,b){
  for(const s of sides){
    const g=joint(b,'wake'+s,s*.203,.184,-.129)
    for(let i=0;i<3;i++){
      const l=.798-i*.112,y=.191-.132*i
      plate(g,[[0,y,-.021,.096,.107],[s*.191,y+.074,-.163,.169,.11],[s*.384,y+.177,-.301,.144,.123],[s*.5,y+.239,-l*.66,.106,.094],[s*.455,y+.393,-l,.017,.013]],i===1?P.indigo:P.night,'prism','z','flint')
      plate(g,[[s*.127,y+.142,-.076,.046,.069],[s*.356,y+.232,-.237,.082,.071],[s*.531,y+.324,-l*.689,.051,.041],[s*.474,y+.416,-l,.009,.021]],i===0?P.lilac:P.slate,'prism','z','blade')
      if(i!==1)cable(g,[[s*.084,y+.034,-.062,.037],[s*.281,y+.228,-.157,.034],[s*.44,y+.298,-l*.63,.041],[s*.482,y+.397,-l*.926,.011]],P.nerve,'beacon',5)
    }
  }
}
function poseShade(r,e,t,w,k){
  for(const s of sides){
    const g=r['wake'+s],close=e.warp?ease(.033,.98,w):0
    g.rotation.set(.096*sin(t*4+s)-.329*w, -s*(.352+.128*sin(t*2)+.319*close-.179*k),-s*(.343+.351*w))
    g.scale.x=1-.61*close+.177*k
    g.scale.y=1+.419*close
    g.scale.z=1+.377*close
  }
}

// Each filled memory pin carries a triangular map index. The split
// compass at the rim narrows when enough history has been recorded.
function scribe(root,b){
  for(const s of sides){
    const g=joint(root.getObjectByName('rule'+s),'measure'+s,0,0,-.071)
    const a=s<0?1.84:-1.326
    for(let i=0;i<3;i++){
      const angle=a+.457+i*.828,x=cos(angle),y=sin(angle)
      const marker=root.getObjectByName('pin'+(i+(s>0?3:0)))
      plate(marker,[[x*.024,y*.024,-.041,.046,.051],[x*.094,y*.094,.051,.081,.078],[x*.202,y*.202,.115,.019,.016]],P.hot,'beacon','z','fin')
    }
    arc(g,[0,0,0],'z',.707,.039,.043,P.brass,'alloy',a+.113,2.382,11)
    for(let i=0;i<7;i++){
      const angle=a+.113+i*.397,x=cos(angle),y=sin(angle),h=i===3?.944:i%2?.791:.831
      cable(g,[[x*.527,y*.527,-.015,.031],[x*.714,y*.714,.018,.036],[x*h,y*h,-.036,.016]],i===3?P.nerve:P.lilac,i===3?'beacon':'prism',5)
    }
  }
}
function poseScribe(r,e,t,w,k){
  const marks=min(6,e.memory?.length||0)/6
  for(const s of sides)r['measure'+s].rotation.set(.168+.113*sin(t*3+s)-.136*w,s*(.727-.62*marks+.329*k),s*(.102+.633*w))
}

// The jaw remains dark inside. Movable branchial slits are visible
// from the isometric angle behind the teeth.
function maw(root,b){
  for(const s of sides){
    const g=joint(b,'gill'+s,s*.293,.199,-.201)
    for(let i=0;i<3;i++){
      const z=.182-.183*i,h=.286-.036*i
      plate(g,[[0,.003,z,.078,.091],[s*.109,h*.58,z-.084,.144,.164],[s*.178,h,z-.195,.121,.156],[s*.234,h+.081,z-.387,.075,.12],[s*.246,h+.029,z-.528,.021,.029]],i===1?P.lilac:P.slate,'prism','z','flint')
      cable(g,[[s*.101,h*.5,z+.091,.042],[s*.151,h+.053,z-.094,.047],[s*.202,h+.115,z-.283,.041],[s*.244,h+.078,z-.479,.011]],P.nerve,'beacon',6)
    }
    cable(b,[[s*.283,.099,-.059,.123],[s*.488,.034,-.281,.104],[s*.429,-.163,-.463,.063],[s*.313,-.287,-.592,.011]],P.bone,'bone',7)
  }
}
function poseMaw(r,e,t,w,k){
  for(const s of sides){
    const g=r['gill'+s]
    g.rotation.set(-.021+.147*sin(t*2.53+s*.52)+.62*w-.522*k,-s*(.146+.37*w),-s*(.072+.438*w-.131*k))
  }
}

export const organs={hound,orb,suit,shell,spider,leaper,mirror,hive,warden,morph,cutter,mortar,coil,shade,scribe,maw}
export const muscle={hound:poseHound,orb:poseOrb,suit:poseSuit,shell:poseShell,spider:poseSpider,leaper:poseLeaper,mirror:poseMirror,hive:poseHive,warden:poseWarden,morph:poseMorph,cutter:poseCutter,mortar:poseMortar,coil:poseCoil,shade:poseShade,scribe:poseScribe,maw:poseMaw}
