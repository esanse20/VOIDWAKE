// Native life of the dark layer. Geometry goes into the existing bone atlas:
// one shared indexed surface per species, independent armatures in the pool.
import {P,plate,cable,pod,arc,barrel,coupling,joint,sides,TAU} from './faunaSurface.js'
import {walk} from './faunaGait.js'
const {sin,cos,PI}=Math
// Height, thorax width/height/length, leg pairs. A zero leg count is a
// suspended body except for the roller, which carries its axle in the torso.
const build={
 shunt:[.57,.22,.21,.28,0],riveter:[1.12,.28,.21,.38,0],
 scaffold:[.97,.41,.42,.36,2],razor:[.77,.25,.23,.47,2],
 skater:[.89,.23,.22,.49,0],cairn:[1.09,.28,.4,.32,0],
 bellows:[1.21,.33,.32,.32,0],narwhal:[.84,.32,.31,.52,0],
 tether:[1.26,.24,.31,.24,0],vesicle:[.92,.38,.41,.34,3],
 thistle:[1.02,.29,.26,.27,0],stamen:[.96,.21,.34,.29,2],
 kiln:[1.02,.44,.33,.36,2],hoist:[.89,.36,.33,.32,3],
 auger:[.8,.29,.28,.35,0],breaker:[.96,.43,.33,.32,2],
 phantom:[1.2,.23,.36,.31,0],orrery:[1.24,.24,.24,.24,0],
 quasar:[1.15,.32,.24,.31,0],eclipse:[1.14,.36,.33,.34,0]
}
const palettes=[
 [P.iron,P.ivory,P.copper,P.ruby],[P.slate,P.frost,P.ice,P.indigo],
 [P.moss,P.bone,P.sage,P.pulp],[P.rust,P.steel,P.brass,P.cinder],
 [P.indigo,P.lilac,P.silver,P.wine]
]
export function crest9(id){
 const [,w,h,d]=build[id]
 return [h*.93,-d*.26,.65+w]
}
function spine(g,a,b,width,color,kind='enamel'){
 const delta=a.map((x,i)=>b[i]-x)
 const axis='xyz'[delta.map(Math.abs).indexOf(Math.max(...delta.map(Math.abs)))]
 const pt=t=>a.map((x,i)=>x+t*delta[i])
 plate(g,[[...a,width*.73,width*.57],[...pt(.27),width,width*.63],[...pt(.74),width*.56,width*.28],[...b,.009,.012]],color,kind,axis,'blade')
}
function iris(g,x,y,z,r,glow){
 barrel(g,[x,y,z],'z',r,.118,P.tar,'rubber',9)
 arc(g,[x,y,z+.064],'z',r*.79,r*.145,.03,P.brass,'alloy',-.73,5.63,10)
 pod(g,[x,y,z+.068],[r*.58,r*.61,.072],glow,'beacon',7)
}
function veins(g,x,y,z,glow,dy=.05){
 for(const s of sides)cable(g,[[0,y,z-.19,.041],[x*s,y+dy,z-.05,.033],[x*s*.96,y,z+.098,.015]],glow,'vein',5)
}
function legs(root,h,w,d,count,arm,glow){
 const l=h*.565
 for(let j=0;j<count;j++)for(const s of sides){
  const suffix=j+':'+s,z=(j-(count-1)*.5)*d*1.22
  const hip=joint(root,'hip'+suffix,w*.7*s,h,z)
  const knee=joint(hip,'knee'+suffix,0,-l,0),toe=joint(knee,'toe'+suffix,0,-l,0)
  coupling(hip,[.05*s,0,0],'x',s,.114,P.steel,true,6)
  plate(hip,[[0,0,0,.088,.121],[.066*s,-l*.34,.02,.094,.133],[.105*s,-l,0,.046,.069]],arm,'enamel','y')
  plate(knee,[[.104*s,0,0,.052,.065],[.146*s,-l*.38,.01,.067,.111],[.169*s,-l,0,.032,.04]],P.iron,'metal','y')
  cable(knee,[[.164*s,0,0,.024],[.207*s,-l*.4,.04,.025],[.176*s,-l,.017,.013]],glow,'vein',5)
  plate(toe,[[.165*s,.062,-.064,.047,.044],[.178*s,.057,.032,.089,.056],[.185*s,.024,.153,.022,.021]],P.bone,'bone')
 }
}
export function darkMesh(root,form){
 const {id,glow,sector}=form,[h,w,b,d,pairs]=build[id]
 const [shell,pale,rim,guts]=palettes[sector]
 const body=joint(root,'body',0,h,0),act=joint(body,'act')
 const wing=s=>joint(body,'wing'+s,s*w*.7,0,0)
 const wheel=(g,pos,axis,r,paint=glow,start=0,sweep=TAU,n=13)=>{
  arc(g,pos,axis,r,.054,.072,shell,'metal',start,sweep,n)
  arc(g,pos,axis,r+.055,.014,.028,paint,'lamp',start,sweep,n)
 }
 pod(body,[0,0,0],[w,b,d],guts,sector===1?'ice':'muscle',9)
 plate(body,[[0,.03,-d,.09,.07],[0,b*.43,-d*.51,w*.92,b*.62],[0,b*.54,d*.44,w*.84,b*.48],[0,b*.41,d*.88,w*.51,b*.24]],shell,'metal')
 // Splits in the dorsal carapace expose a living central filament.
 for(const s of sides){
  plate(body,[[s*w*.49,b*.47,-d*.72,w*.26,.071],[s*w*.61,b*.77,-.018,w*.43,.093],[s*w*.53,b*.51,d*.81,w*.34,.06]],pale,sector===1?'ice':'enamel')
  for(let i=0;i<3;i++){
   const z=d*(i-1)*.52
   cable(body,[[s*w*.42,-b*.46,z-.04,.034],[s*w,.02,z,.045],[s*w*.61,b*.58,z+.048,.028]],rim,'alloy',5)
  }
 }
 cable(body,[[0,b*.52,-d*.75,.032],[0,b*1.07,0,.039],[0,b*.67,d*.88,.027]],glow,'lamp')
 iris(body,0,b*.08,d*.91,Math.min(w*.61,.163),glow)
 if(pairs)legs(root,h,w,d,pairs,shell,glow)
 switch(id){
  case 'shunt':
   // A sealed bearing with two hot tracks, braced from the hub.
   for(const s of sides){
    const g=wing(s)
    coupling(body,[s*.25,0,0],'x',s,.143,rim,true)
    for(let i=0;i<3;i++){
     const a=TAU*i/3
     cable(g,[[0,0,0,.052],[0,.28*cos(a),.28*sin(a),.042],[0,.44*cos(a),.44*sin(a),.067]],pale,'enamel')
    }
    wheel(act,[s*.177,0,0],'x',.48,glow,.1,TAU-.35,16)
   }
   for(let j=0;j<7;j++){
    const a=TAU*j/7
    barrel(act,[0,.494*cos(a),.494*sin(a)],'x',.05,.37,P.steel,'metal',7)
   }
   break
  case 'riveter':
   for(const s of sides){
    const g=wing(s)
    barrel(g,[s*.19,.043,.1],'z',.123,.9,pale,'enamel')
    barrel(g,[s*.19,.043,.553],'z',.082,.071,glow,'lamp')
    for(let i=0;i<3;i++)barrel(g,[s*.19,.043,.16*i-.04],'z',.138,.061,rim,'metal')
    spine(g,[0,0,0],[s*.47,.212,-.55],.15,shell)
   }
   barrel(act,[0,-.183,.192],'z',.128,.84,shell,'metal')
   iris(act,0,-.183,.612,.14,glow)
   break
  case 'scaffold':
   for(const s of sides){
    const g=wing(s)
    plate(g,[[s*.108,-.58,.29,.208,.082],[s*.146,-.31,.45,.278,.126],[s*.136,.27,.39,.27,.133],[s*.14,.55,.215,.195,.074]],pale,'enamel','y')
    for(let j=0;j<4;j++)barrel(g,[s*.165,j*.166-.283,.572],'x',.036,.376,j%2?shell:glow,j%2?'metal':'lamp',6)
   }
   spine(act,[0,-.18,.38],[0,-.22,.96],.162,rim,'alloy')
   veins(act,.124,-.18,.55,glow)
   break
  case 'razor':
   for(const s of sides){
    const g=wing(s)
    arc(g,[s*.013,0,.435],'y',.456,.093,.055,pale,'enamel',s===1?-.61:PI+.54,1.77,10)
    spine(g,[0,.03,-.16],[s*.44,.114,.43],.106,rim)
    veins(g,.09,0,0,glow)
   }
   for(let j=0;j<4;j++)spine(act,[0,.17,.23-j*.164],[0,.42+j*.052,.06-j*.215],.093,pale)
   break
  case 'skater':
   for(const s of sides){
    const g=wing(s)
    coupling(g,[s*.259,-.156,-.02],'x',s,.114,pale,true,6)
    spine(g,[0,0,.092],[s*.56,-.39,-.06],.138,rim,'ice')
    plate(g,[[s*.59,-.34,-.81,.023,.024],[s*.49,-.41,-.22,.089,.13],[s*.42,-.42,.51,.069,.094],[s*.33,-.28,.76,.012,.017]],pale,'ice')
    cable(g,[[s*.51,-.47,-.56,.024],[s*.47,-.53,.1,.036],[s*.39,-.455,.55,.018]],glow,'lamp')
   }
   spine(act,[0,.13,.11],[0,.6,-.61],.146,pale,'ice')
   veins(act,.086,.21,-.24,glow)
   break
  case 'cairn':
   for(let j=0;j<3;j++){
    const g=j===1?act:wing(j-1),x=(j-1)*.16
    spine(g,[0,0,0],[x,.75-Math.abs(x),-.21],.238,rim,'ice')
    spine(g,[0,0,0],[x,-.74+Math.abs(x),.22],.209,pale,'prism')
    wheel(g,[0,0,0],'y',.18,glow,0,TAU,8)
   }
   break
  case 'bellows':
   for(let i=0;i<3;i++)wheel(act,[0,.225-.208*i,0],'y',.29+.108*i,glow,.21,TAU-.42,10)
   for(const s of sides){
    const g=wing(s)
    for(let j=-1;j<=1;j++){
     const x=s*(.16-.09*Math.abs(j)),z=j*.26
     cable(g,[[x,-.136,z,.053],[x+s*.083,-.43,z,.066],[x,-.711,z+.083,.024]],pale,'ice')
     pod(g,[x,-.74,z+.088],[.064,.095,.064],glow,'lamp',6)
    }
   }
   break
  case 'narwhal':
   for(const s of sides){
    const g=wing(s)
    iris(g,s*.076,.087,.218,.083,glow)
    spine(g,[0,0,.06],[s*.707,.134,-.46],.188,pale,'ice')
    spine(g,[0,0,-.27],[s*.267,.51,-.71],.167,shell,'enamel')
    veins(g,.128,.09,-.16,glow)
   }
   spine(act,[0,0,.49],[0,.094,1.36],.148,pale,'ice')
   for(let i=0;i<4;i++)barrel(act,[0,.02*i,.526+.13*i],'z',.137-.022*i,.04,i===2?glow:rim,i===2?'lamp':'prism',7)
   break
  case 'tether':
   for(const s of sides){
    const g=wing(s)
    cable(g,[[0,-.09,0,.099],[s*.322,-.24,-.064,.076],[s*.37,-.456,.18,.052],[s*.266,-.612,.291,.025]],rim,'resin',8)
    iris(g,s*.264,-.61,.26,.113,glow)
    spine(g,[0,.071,-.06],[s*.418,.526,-.24],.119,pale,'bone')
   }
   wheel(act,[0,.1,-.122],'z',.478,glow,-.4,PI+.8,12)
   for(let i=-1;i<=1;i++)spine(act,[i*.16,.51,-.094],[i*.26,.781,-.181],.069,pale)
   break
  case 'vesicle':
   for(const s of sides){
    const g=wing(s)
    pod(g,[s*.166,.142,-.175],[.28,.345,.292],P.tendon,'resin')
    for(let j=0;j<3;j++)spine(g,[s*.152,.005,.066-j*.137],[s*.291,.57,.167-j*.226],.109,pale,'bone')
    veins(g,.153,.364,-.15,glow)
   }
   pod(act,[0,.39,-.22],[.228,.296,.24],glow,'vein')
   for(let j=-1;j<=1;j++)barrel(act,[j*.1,.57,-.19],'y',.059,.234,pale,'bone')
   break
  case 'thistle':
   for(let j=0;j<9;j++){
    const a=TAU*j/9,x=sin(a),z=cos(a)
    spine(act,[x*.1,.16,z*.1],[x*.806,.31+.11*(j%2),z*.806],.158,j%2?pale:rim,'bone')
    pod(act,[x*.527,.297,z*.527],[.064,.063,.065],glow,'lamp',6)
   }
   for(const s of sides){
    const g=wing(s)
    cable(g,[[0,.112,0,.114],[s*.104,-.245,-.199,.07],[0,-.653,.144,.012]],shell,'muscle',7)
   }
   break
  case 'stamen':
   for(const s of sides){
    const g=wing(s)
    cable(g,[[0,-.08,-.06,.104],[s*.371,.251,-.076,.084],[s*.484,.341,.31,.121]],rim,'resin',8)
    spine(g,[s*.481,.342,.31],[s*.051,.023,.967],.152,pale,'bone')
    for(let i=0;i<4;i++)spine(g,[s*(.481-.08*i),.334-.06*i,.36+.119*i],[s*(.324-.071*i),.216-.045*i,.384+.118*i],.046,glow,'vein')
   }
   pod(act,[0,.338,.145],[.239,.15,.188],shell,'resin')
   for(const s of sides)iris(act,.115*s,.362,.27,.088,glow)
   break
  case 'kiln':
   for(let i=-1;i<=1;i++){
    const g=i?wing(i):act
    barrel(g,[i*.094,.24,.089],'z',.193,.886,P.iron,'metal')
    arc(g,[i*.094,.24,.532],'z',.172,.036,.058,rim,'alloy',0,TAU,10)
    barrel(g,[i*.094,.24,.535],'z',.124,.049,glow,'lamp')
    for(let j=0;j<3;j++)barrel(g,[i*.094,.24,.287-.175*j],'z',.213,.062,j===1?pale:rim,'metal')
   }
   break
  case 'hoist':
   wheel(body,[0,.39,0],'y',.35,rim,0,TAU,8)
   for(const s of sides){
    const g=wing(s)
    cable(g,[[0,.11,0,.093],[s*.194,.4,-.23,.074],[s*.041,.69,-.116,.048]],P.tar,'rubber',7)
    veins(g,.094,.256,0,glow)
   }
   barrel(act,[0,.544,0],'y',.136,.782,pale,'metal')
   barrel(act,[0,.829,0],'x',.226,1.082,P.tar,'rubber')
   for(const s of sides){
    barrel(act,[s*.474,.829,0],'x',.246,.189,rim,'alloy')
    barrel(act,[s*.588,.829,0],'x',.146,.077,glow,'lamp')
   }
   break
  case 'auger':
   for(const s of sides){
    const g=wing(s)
    spine(g,[0,0,.126],[s*.443,.26,-.527],.183,pale,'metal')
    barrel(g,[s*.237,-.06,-.213],'z',.127,.592,rim,'alloy')
    veins(g,.166,.037,-.097,glow)
   }
   for(let i=0;i<6;i++)arc(act,[0,0,.267+.108*i],'z',.282-.042*i,.048,.077,i%2?P.iron:rim,'metal',i*1.11,4.92,9)
   spine(act,[0,0,.213],[0,0,1.081],.226,glow,'vein')
   break
  case 'breaker':
   for(const s of sides){
    const g=wing(s)
    coupling(g,[s*.154,.07,0],'x',s,.197,rim,true)
    plate(g,[[s*.172,0,.03,.19,.152],[s*.372,0,.337,.137,.42],[s*.341,0,.719,.147,.346],[s*.145,0,.918,.052,.231]],pale,'metal')
    for(let i=-1;i<=1;i++)barrel(g,[s*.292,i*.193,.713],'x',.042,.216,glow,'lamp',6)
   }
   barrel(act,[0,.309,.115],'x',.14,.582,rim,'alloy')
   iris(act,0,.31,.233,.125,glow)
   break
  case 'phantom':
   for(const s of sides){
    const g=wing(s)
    arc(g,[s*.076,.022,-.048],'z',.492,.071,.104,pale,'prism',s>0?-.92:PI-.92,1.84,10)
    for(let j=0;j<3;j++){
     const x=s*(.48-j*.07)
     cable(g,[[x,.21,-.04,.037],[x,-.19,-.216,.056],[x*.6,-.451,-.437,.048],[x*.4,-.706,-.644,.009]],j===1?glow:shell,j===1?'vein':'void',7)
    }
   }
   plate(act,[[0,-.476,.312,.014,.04],[0,.113,.23,.224,.142],[0,.426,.022,.062,.107]],pale,'prism','y','fin')
   iris(act,0,.072,.307,.106,glow)
   break
  case 'orrery':
   wheel(act,[0,0,0],'y',.688,glow,0,TAU,16)
   for(let i=0;i<3;i++){
    const a=i*TAU/3
    pod(act,[.681*cos(a),0,.681*sin(a)],[.152,.152,.152],i===0?glow:pale,'prism',8)
   }
   for(const s of sides)wheel(wing(s),[-.167*s,0,0],'z',.439,pale,0,TAU,12)
   break
  case 'quasar':
   for(const s of sides){
    const g=wing(s)
    for(let i=-1;i<=1;i++){
     spine(g,[0,0,0],[s*(.754-.113*i*i),i*.302,.18*i-.296],.151,i===0?pale:shell,'prism')
     pod(g,[s*(.491-.068*i*i),i*.23,.148*i-.181],[.084,.07,.092],glow,'beacon',6)
    }
   }
   for(let i=0;i<4;i++)arc(act,[0,0,.323],'z',.254,.064,.148,rim,'alloy',i*PI*.5,1.26,5)
   barrel(act,[0,0,.379],'z',.117,.236,glow,'beacon')
   break
  case 'eclipse':
   for(const s of sides){
    const g=wing(s)
    for(let i=0;i<4;i++)arc(g,[-s*.251,0,-.19+i*.109],'z',.674-i*.089,.057,.076,i===0?pale:i===3?glow:shell,i===3?'lamp':'prism',(s<0?PI:0)-1.29+i*.11,2.58-i*.22,10)
   }
   wheel(act,[0,0,.36],'z',.302,glow)
   pod(act,[0,0,.421],[.255,.256,.124],P.void,'void')
   break
 }
}
// Derive all transforms from pose inputs each frame, including after pool reuse.
// Hooves sit outside the thorax hierarchy to absorb vertical wind-up travel.
export function darkPose(r,e,t,m,step,w,k,fall,entry){
 const {type:id}=e,[h,width,b,d,pairs]=build[id]
 const {act,body}=r
 const pulse=sin(t*3.23),sway=sin(step),bob=pairs?.029*m*cos(step*2):.056*pulse
 const charge=w-.91*k
 body.position.set(0,h+bob+.098*entry,-charge*.036)
 body.rotation.set(-.084*charge,.032*sway*m,.041*sway*m)
 act.rotation.set(.035*pulse,0,0)
 act.position.set(0,0,-.061*w+.072*k)
 act.scale.setScalar(1)
 for(const s of sides){
  const g=r['wing'+s]
  g.rotation.set(0,0,0)
  g.position.set(s*width*.7,0,0)
  for(let j=0;j<pairs;j++){
   const suffix=j+':'+s,l=h*.565
   const hip=r['hip'+suffix]
   hip.position.y=h+bob
   walk(hip,r['knee'+suffix],r['toe'+suffix],l,l,h+bob,.021,j%2?-1:1,step+j*PI+(s>0?PI:0),m,4.2,.113)
  }
  switch(id){
   case 'shunt':
    g.rotation.x=step*.419+w*1.14
    act.rotation.x=g.rotation.x
    act.position.z=0;act.position.y=.12*entry
    body.rotation.z=.047*sway*m
    // Keep the tyre tangent to the floor as the axle turns.
    body.position.y=h+.018+.034*entry
    break
   case 'riveter':
    g.rotation.y=s*(.11+.19*w-.34*k)
    g.position.z=-.109*k
    act.position.z=.163*w-.129*k;body.rotation.x=-.121*k
    break
   case 'scaffold':
    g.rotation.y=s*(e.weak?.91:.16+.12*pulse+.19*w-.41*k)
    g.position.x+=s*(.147*w-.105*k)
    act.position.z=.16*k-.129*w
    body.position.y-=.088*w
    break
   case 'razor':
    g.rotation.set(.173*s*charge,s*(.19+.57*w-.81*k),s*(.29*w-.115*k))
    act.rotation.x=.59*charge;body.rotation.y=.27*e.side*charge
    break
   case 'skater':
    g.rotation.set(-.13*s*sway*m,s*(.36*w-.124*k),.137*sway*m)
    g.position.z=.172*s*m*sway
    act.rotation.x=-.28*charge;body.rotation.z=.163*m*sway
    break
   case 'cairn':
    g.position.y=.078*s*pulse+.127*w-.216*k
    g.rotation.z=-s*(.28+.32*w-.18*k)
    act.position.y=.172*w-.238*k;body.rotation.y=.082*pulse
    break
   case 'bellows':
    g.rotation.z=s*(.19+.15*pulse+.39*w-.17*k)
    act.scale.set(1+.126*w,1-.36*w+.39*k,1+.126*w)
    body.position.y+=.124*charge
    break
   case 'narwhal':
    g.rotation.z=s*(.28*cos(t*3.92)+.4*w-.29*k)
    act.rotation.z=3*w-1.6*k;act.position.z=.172*k-.064*w
    body.rotation.x=.119*charge+.064*pulse
    break
   case 'tether':
    g.rotation.x=.24*pulse+.32*charge;g.rotation.y=s*.197*charge
    act.rotation.y=.31*pulse+.65*w-.22*k
    body.rotation.z=.12*pulse
    break
   case 'vesicle':
    g.rotation.z=-s*(.16+.084*pulse+.54*w+.205*k)
    act.scale.setScalar((e.cycle>=2?.68:1)+.26*w-.24*k+.05*pulse)
    act.position.y=.08*w
    break
   case 'thistle':
    act.rotation.y=.53*t+1.24*w+1.74*k
    act.scale.set(1+.154*w-.203*k,1-.33*w,1+.154*w-.203*k)
    g.rotation.z=s*(.27*pulse+.21*charge)
    break
   case 'stamen':
    g.rotation.set(-.47*w+.42*k,s*(.41*w-.69*k),s*.137*w)
    act.rotation.y=.27*sin(t*4.8)-.325*e.side*charge
    body.rotation.x=-.09*w+.145*k
    break
   case 'kiln':
    g.rotation.y=s*(.06+.113*charge)
    g.position.z=.136*s*sin(t*4)+.092*w-.2*k
    act.position.z=.116*w-.28*k
    body.rotation.y=charge*e.side*.167
    break
   case 'hoist':
    act.rotation.x=.15+.11*pulse-.43*w+1.83*k
    g.rotation.x=.24*act.rotation.x
    body.position.y+=.063*w-.08*k
    break
   case 'auger':
    act.rotation.z=t*(m+1)*1.71+3.46*w+4.31*k
    act.position.z=-.12*w+.173*k
    g.rotation.z=s*(.16*pulse+.48*w)
    body.rotation.z=.096*sin(t*5.61)
    break
   case 'breaker':
    act.rotation.x=.51*w-.64*k
    g.rotation.y=s*(.39*w-.506*k)
    g.position.x+=s*(.095*w-.084*k)
    body.rotation.y=-.126*sway*m
    break
   case 'phantom':
    g.rotation.y=s*(.39*sin(t*2.35)+.61*w-.24*k)
    act.rotation.y=.33*sin(t*2.35)+e.side*charge*.56
    body.scale.set(1-.24*w,1+.14*w,1-.22*w)
    body.position.x=.092*sway*m
    break
   case 'orrery':
    g.rotation.set(.52*s,s*t*.582+.452*w,.187*s)
    act.rotation.set(.35*cos(t*1.58),t*1.19+1.07*w,.52*w+.27*k)
    body.rotation.y=.19*m*sway
    break
   case 'quasar':
    g.rotation.z=s*(.191*sin(t*4.52)+.42*w-.16*k)
    act.rotation.z=-t*.8-2.67*w
    act.scale.setScalar(.91+.28*w+.08*k)
    break
   case 'eclipse':
    g.position.x+=s*(.139*w-.132*k)
    g.rotation.y=s*(-.297*w+.491*k)
    act.scale.setScalar(1+.075*pulse+.31*w-.25*k)
    act.rotation.x=-.328*w+.254*k
    body.rotation.z=.157*sin(t*1.12)
    break
  }
  g.rotation.x+=fall*.49+entry*.19
 }
}
