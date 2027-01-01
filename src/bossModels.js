import {P,plate,cable,pod,arc,barrel,coupling,joint,sides,TAU} from './faunaSurface.js';
import {ease,walk,rates} from './faunaGait.js';
const {sin,cos,max,PI}=Math;
// В начале окна сразу виден зазор, ещё 0,1 c уходит на ход механизма.
// Закрывается точно к концу действующей уязвимости.
export function aperture(e){
  if(!(e.weak>0))return 0;
  const opening=e.phaseTime!=null&&e.age-e.phaseTime<1.08?e.age-e.phaseTime:1.84-e.weak;
  return (.49+.51*ease(0,.103,opening))*(.21+.79*ease(0,.16,e.weak));
}

// Смотритель — разомкнувшаяся камера обеззараживания. Круглый затвор
// наклонён вверх к изометрической камере и читается между бронедверями.
// Слева сохранился пресс, справа его вытеснил пучок нервных шлангов.
function sentinel(root){
  const b=joint(root,'body',0,1.46,0);
  plate(b,[[0,-.52,-.08,.56,.45],[0,-.337,-.061,.841,.663],[0,.31,-.043,.958,.73],[0,.71,-.152,.794,.573],[0,.805,-.187,.563,.442]],P.iron,'metal','y');
  plate(b,[[0,-.452,.155,.754,.541],[0,-.368,.131,.863,.589],[0,-.321,.126,.89,.601]],P.copper,'alloy','y');
  plate(b,[[0,.106,-.988,.45,.361],[0,.143,-.805,.695,.583],[0,.189,-.416,.74,.546]],P.tar,'rubber','z');
  // Центральный ротор и внутренние лопатки. Янтарь виден через воздух
  // между экранами, а не залит по всей передней плоскости корпуса.
  const socket=joint(b,'socket',0,.23,.54);
  socket.rotation.x=-.37;
  barrel(socket,[0,0,.033],'z',.652,.266,P.tar,'rubber',18);
  arc(socket,[0,0,.17],'z',.586,.067,.088,P.copper,'alloy',0,TAU,24);
  arc(socket,[0,0,.194],'z',.473,.068,.093,P.iron,'metal',0,TAU,18);
  arc(socket,[0,0,.21],'z',.393,.027,.039,P.amber,'lamp',0,TAU,18);
  pod(socket,[0,0,.215],[.31,.31,.162],P.oxide,'vein',12);
  pod(socket,[0,0,.239],[.23,.23,.164],P.hot,'lamp',12);
  const rotor=joint(socket,'rotor',0,0,.306);
  for(let i=0;i<9;i++){
    const a=TAU*i/9;
    arc(rotor,[0,0,.011],'z',.469,.101,.038,i%3===0?P.ivory:P.steel,'alloy',a,.427,3);
    const x=cos(a),y=sin(a);
    cable(rotor,[[.492*x,.492*y,.04,.031],[.405*x,.405*y,.072,.036],[.291*cos(a+.29),.291*sin(a+.29),.088,.017]],i%3===0?P.amber:P.copper,i%3===0?'vein':'alloy',5);
  }
  for(const s of sides){
    const door=joint(socket,'door'+s,.03*s,0,.336);
    plate(door,[[s*.34,-.668,0,.189,.074],[s*.426,-.521,.014,.331,.122],[s*.448,-.287,.017,.32,.161],[s*.57,.021,0,.236,.153],[s*.488,.417,-.023,.264,.14],[s*.354,.639,-.047,.236,.083]],s<0?P.oxide:P.ivory,'enamel','y');
    plate(door,[[s*.299,-.649,.082,.107,.041],[s*.279,-.421,.163,.167,.031],[s*.438,-.087,.151,.117,.037],[s*.462,.133,.143,.11,.041],[s*.331,.499,.105,.115,.029],[s*.288,.587,.072,.122,.037]],P.iron,'metal','y');
    cable(door,[[s*.129,-.55,.144,.027],[s*.221,-.359,.19,.038],[s*.339,-.094,.178,.034],[s*.344,.128,.168,.034],[s*.227,.481,.132,.029]],P.brass,'alloy',6);
    for(let i=0;i<3;i++){
      const y=-.318+i*.172,x=.636+.081*i;
      plate(door,[[s*(x-.149),y-.07,.155,.021,.017],[s*x,y,.166,.067,.026],[s*(x+.032),y+.053,.102,.049,.016]],s<0?P.ivory:P.rust,'enamel','y','blade');
    }
    const lift=joint(b,'screen'+s,.696*s,.625,-.46);
    plate(lift,[[0,-.351,0,.225,.191],[s*.071,.312,-.02,.246,.246],[s*.201,.892,-.056,.174,.149],[s*.232,1.291,-.104,.115,.096]],P.tar,'rubber','y');
    plate(lift,[[s*.039,.011,-.051,.105,.198],[s*.103,.347,-.048,.282,.289],[s*.169,.986,-.111,.279,.204],[s*.139,1.295,-.143,.211,.177],[s*.114,1.41,-.172,.153,.144]],s<0?P.ivory:P.oxide,'enamel','y');
    plate(lift,[[s*.145,.29,.269,.13,.031],[s*.203,.406,.271,.171,.033],[s*.235,1.093,.103,.124,.044],[s*.157,1.279,.071,.15,.033]],P.iron,'metal','y');
    for(let i=0;i<5;i++){
      const y=.43+.144*i,z=.305-.035*i;
      cable(lift,[[s*.117,y,z,.031],[s*.321,y+.047,z-.013,.038]],i<2?P.oxide:i<4?P.steel:P.amber,i===4?'vein':'alloy',5);
    }
    plate(lift,[[s*.107,1.28,-.189,.127,.123],[s*.202,1.46,-.196,.094,.091],[s*.233,1.528,-.246,.067,.072]],P.copper,'alloy','y');
    cable(lift,[[s*.108,-.127,.075,.061],[s*.379,.315,.044,.068],[s*.395,.707,-.057,.05],[s*.263,1.232,-.091,.033]],P.copper,'alloy',7);
    coupling(lift,[s*.196,.224,.029],'x',s,.193,P.steel,true);
    const vane=joint(lift,'vane'+s,-.165*s,.538,0);
    for(let i=0;i<3;i++){
      const z=-.227+.162*i;
      plate(vane,[[0,-.213,z,.08,.071],[-.186*s,.216,z,.126,.085],[-.22*s,.544,z,.07,.058],[-.184*s,.723+.06*i,z,.014,.017]],i===1?P.oxide:P.cinder,'metal','y','blade');
      cable(vane,[[s*-.253,.18,z,.035],[s*-.268,.45,z,.036],[s*-.223,.626,z,.027]],P.amber,'vein',5);
    }
    // Вертикальные теплообменники и заплатки на тыльной стороне.
    for(let i=0;i<3;i++){
      const x=s*(.11+i*.195);
      cable(b,[[x,-.261,-.697,.082],[x,.063,-.996,.088],[x,.592,-.849,.083],[x,.684,-.457,.083]],i===1?P.copper:P.steel,'metal',8);
      cable(b,[[x,-.107,-.966,.081],[x,.18,-1.009,.095],[x,.267,-.966,.081]],P.tar,'rubber',7);
    }
    const arm=joint(b,'clamp'+s,.808*s,.378,.037);
    coupling(arm,[s*.117,.019,0],'x',s,.352,s>0?P.steel:P.copper,true,12);
    plate(arm,[[s*.061,.212,-.247,.167,.139],[s*.232,.311,-.118,.292,.177],[s*.218,.316,.203,.232,.203],[s*.126,.247,.397,.174,.113]],s<0?P.oxide:P.ivory,'enamel','z');
    plate(arm,[[s*.042,.392,-.197,.073,.043],[s*.237,.467,-.111,.181,.085],[s*.241,.514,.064,.149,.081],[s*.061,.383,.324,.082,.022]],s<0?P.chalk:P.ruby,'enamel');
    const wrist=joint(arm,'press'+s,s*.364,-.379,.339);
    cable(arm,[[s*.083,.051,0,.206],[s*.351,-.226,.04,.189],[s*.366,-.401,.314,.188]],P.iron,'metal',8);
    cable(arm,[[s*.356,.102,-.052,.083],[s*.564,.084,.173,.076],[s*.576,-.258,.304,.062],[s*.434,-.423,.355,.053]],s>0?P.organ:P.tar,s>0?'muscle':'rubber',7);
    coupling(wrist,[s*.037,0,.007],'x',s,.214,P.copper,false);
    plate(wrist,[[0,0,-.066,.165,.149],[s*.062,.03,.325,.267,.218],[s*.062,.021,.603,.234,.266]],P.iron,'metal');
    arc(wrist,[s*.062,0,.407],'z',.235,.048,.077,P.copper,'alloy',0,TAU,12);
    if(s<0){
      plate(wrist,[[s*.081,0,.356,.309,.268],[s*.091,0,.53,.354,.369],[s*.102,0,.668,.337,.349],[s*.106,0,.733,.301,.282]],P.oxide,'enamel','z');
      barrel(wrist,[s*.095,.014,.76],'z',.215,.158,P.tar,'rubber',12);
      arc(wrist,[s*.095,.014,.884],'z',.203,.05,.083,P.steel,'metal',0,TAU,14);
      barrel(wrist,[s*.095,.014,.91],'z',.137,.052,P.amber,'lamp',12);
      for(const q of sides){
        plate(wrist,[[s*.11,q*.292,.357,.191,.096],[s*.099,q*.392,.664,.236,.112],[s*.09,q*.365,.947,.213,.112],[s*.083,q*.227,1.121,.158,.044]],P.ivory,'enamel');
        plate(wrist,[[s*.104,q*.325,.996,.181,.087],[s*.096,q*.244,1.093,.162,.065],[s*.103,q*.14,1.138,.134,.023]],P.iron,'metal');
      }
    }else{
      pod(wrist,[.115,0,.621],[.334,.292,.301],P.organ,'muscle');
      for(let j=0;j<4;j++){
        const a=TAU*j/4+.49,x=cos(a),y=sin(a);
        cable(wrist,[[.08+.219*x,y*.203,.412,.092],[.108+.328*x,y*.332,.698,.112],[.12+.288*x,.27*y,.916,.086],[.1+.167*x,.161*y,1.08,.018]],j===0?P.bone:P.ruby,j===0?'bone':'muscle',7);
        plate(wrist,[[.112+.316*x,.32*y,.72,.061,.061],[.101+.322*x,.317*y,.899,.079,.084],[.1+.206*x,.204*y,1.086,.041,.045],[.1+.113*x,.122*y,1.182,.007,.011]],P.ivory,'bone','z','blade');
      }
      pod(wrist,[.088,0,.86],[.167,.17,.201],P.scarlet,'vein');
    }
    for(const f of sides){
      const id=s+':'+f,hip=joint(root,'hip'+id,.74*s,1.36,.511*f);
      const knee=joint(hip,'knee'+id,0,-.741,0);
      plate(hip,[[0,.124,0,.143,.168],[s*.041,-.052,0,.248,.251],[s*.121,-.409,.04*f,.201,.19],[s*.132,-.691,.016*f,.134,.168]],P.iron,'metal','y');
      plate(hip,[[s*.014,.041,-.144*f,.1,.132],[s*.179,-.143,-.13*f,.227,.256],[s*.261,-.411,-.167*f,.162,.173],[s*.247,-.61,-.108*f,.061,.066]],f>0?P.ivory:P.oxide,'enamel','y','bone');
      coupling(knee,[s*.163,0,0],'x',s,.211,P.copper,true);
      plate(knee,[[s*.112,.056,0,.181,.149],[s*.164,-.212,0,.169,.189],[s*.192,-.578,.008*f,.14,.123]],P.steel,'metal','y');
      plate(knee,[[s*.127,-.127,.034,.171,.199],[s*.173,-.27,.024,.193,.219],[s*.187,-.517,0,.166,.159]],f>0?P.oxide:P.rust,'enamel','y');
      cable(knee,[[s*.239,-.143,.192*f,.053],[s*.292,-.52,.118*f,.054],[s*.233,-.621,.076*f,.033]],P.copper,'alloy');
      const pad=joint(knee,'pad'+id,0,-.677,0);
      plate(pad,[[s*.189,.166,-.089*f,.146,.191],[s*.227,.021,.015*f,.232,.287],[s*.261,-.071,.035*f,.26,.301],[s*.261,-.11,.037*f,.231,.265]],P.tar,'rubber','y');
      plate(pad,[[s*.209,.078,-.097*f,.172,.182],[s*.248,.022,.034*f,.234,.276],[s*.27,-.036,.058*f,.245,.31]],f>0?P.copper:P.steel,'metal','y');
      for(const q of sides)plate(pad,[[s*.251+q*.087,.063,.149*f,.089,.092],[s*.25+q*.12,-.009,.343*f,.09,.071],[s*.244+q*.154,-.091,.452*f,.046,.017]],P.bone,'bone','z','blade');

    }
  }
  const head=joint(b,'sensor',0,.798,-.051);
  coupling(head,[0,.064,0],'y',1,.332,P.copper,false,12);
  plate(head,[[0,.312,-.344,.298,.181],[0,.342,-.156,.406,.214],[0,.353,.152,.478,.189],[0,.323,.334,.423,.157]],P.ivory,'enamel');
  plate(head,[[0,.338,.138,.482,.149],[0,.343,.337,.479,.173],[0,.352,.427,.416,.128]],P.tar,'rubber');
  plate(head,[[0,.346,.421,.396,.095],[0,.357,.454,.322,.07]],P.glass,'glass');
  for(let i=0;i<3;i++){
    const x=-.16+i*.106;
    cable(head,[[x,.283,.452,.024],[x+.038,.409,.452,.029]],P.amber,'lamp',5);
  }
  coupling(head,[.204,.362,.431],'z',1,.086,P.copper,true,8);
  plate(head,[[0,.538,-.306,.219,.039],[0,.546,.111,.296,.055],[0,.513,.336,.258,.047]],P.oxide,'enamel');
}
function poseSentinel(r,e,t,m,step,wind,strike,fall,entry,phase,reduce){
  const b=r.body,h=sin(t*2.83),weak=aperture(e),c=e.action;
  const crush=c==='presses'||c==='slam',cleave=c==='cleave',spin=c==='wheel';
  const raise=sin((1-entry)*PI);
  const y=1.46+.039*h-.053*m*cos(2*step)-entry*.384-.114*wind+.065*strike-.473*fall;
  b.position.y=y;
  b.rotation.set(-.037+.034*m*cos(step)-.081*wind+.091*strike+.25*fall,
    .034*m*sin(step)+(cleave?.24*wind-.23*strike:0),-.037*wind-.13*fall);
  r.sensor.rotation.set(-.32+.042*sin(t*2.45)+entry*.99+.67*fall,.13*sin(t*1.41)*(1-wind),.055*h+.22*fall);
  r.sensor.position.y=.798-entry*.256+.061*wind;
  r.rotor.rotation.z=.54*t+wind*.42+strike*.76+raise*.7+fall*1.52;
  r.rotor.scale.setScalar(1-.15*entry+.074*wind-.467*fall);
  for(const s of sides){
    const exposed=ease(s<0?1:2,s<0?2:3,phase);
    const door=r['door'+s],shield=r['screen'+s];
    door.position.set(s*(.055+.221*exposed+.338*weak+.076*wind+.296*fall),-.062*exposed-.23*fall,.336+.047*weak);
    door.rotation.set(.066*wind,s*(.42*weak+.35*exposed+.73*fall),-s*(.19*exposed+.093*wind));
    shield.rotation.set(-.091+entry*.22-.15*wind+.33*fall,0,s*(.605*entry-.193-1.09*exposed-.39*raise-.26*wind+.144*strike-.485*fall));
    r['vane'+s].rotation.z=s*(.052+.672*exposed+.282*wind+.13*weak);
    r['vane'+s].scale.y=.278+.62*exposed+.12*weak+.177*wind;
    const arm=r['clamp'+s],wrist=r['press'+s];
    const spread=(crush?.541:spin?.827:.238)*wind-(crush?.633:.234)*strike;
    arm.rotation.set(.26+.046*h+entry*.559-(crush?.996:.478)*wind+.35*strike+.538*fall,
      s*(.207+spread+.108*exposed+.197*raise+.138*fall),s*(-.083+.066*m*sin(step)+.22*wind));
    wrist.rotation.set(-.18-.066*h-.115*wind+.127*strike,.032*h-s*(.21+spread*.81),s*(.115+.233*wind+.72*fall));
    for(const f of sides){
      const id=s+':'+f,hip=r['hip'+id];
      hip.position.set(s*(.74+.11*entry+.073*fall),y-.171,.511*f);
      walk(hip,r['knee'+id],r['pad'+id],.741,.677,y-.287,.094*f,-f,step+(s===f?PI:0),m,rates.sentinel,.154);
    }
  }
}

// Матка туманности. Шесть пластин ледяной мантии растут из латунного
// подвеса. Два ряда створок по очереди выворачиваются наружу. За ними
// видны сердце в рассечённом капюшоне и отдельные камеры с выводком.
function mother(root){
  const b=joint(root,'body',0,1.94,0);
  pod(b,[0,.111,0],[.646,.711,.638],P.indigo,'muscle',14);
  pod(b,[0,-.256,-.057],[.501,.544,.541],P.pulp,'muscle',11);
  arc(b,[0,.463,0],'y',.517,.077,.057,P.copper,'alloy',0,TAU,18);
  arc(b,[0,-.446,0],'y',.421,.032,.111,P.rubber,'rubber',0,TAU,12);
  const ovum=joint(b,'ovum',0,.02,.475);
  pod(ovum,[0,0,0],[.424,.562,.342],P.rose,'muscle',14);
  pod(ovum,[0,.031,.176],[.346,.425,.309],P.nerve,'resin',13);
  plate(ovum,[[0,-.422,.228,.043,.027],[-.067,-.181,.402,.102,.107],[.036,.138,.419,.146,.114],[.012,.388,.284,.037,.048]],P.hot,'lamp','y','bone');
  for(const s of sides){
    cable(ovum,[[s*.21,.466,.044,.047],[s*.298,.239,.226,.058],[s*.242,-.081,.341,.036],[s*.143,-.205,.416,.021],[s*.09,-.34,.307,.017]],P.wine,'muscle');
    const lip=joint(b,'lip'+s,.148*s,.344,.396);
    plate(lip,[[s*.026,.295,-.058,.147,.124],[s*.143,.113,.202,.258,.206],[s*.248,-.192,.328,.221,.218],[s*.219,-.618,.371,.181,.166],[s*.019,-.92,.403,.073,.08]],P.slate,'resin','y','bone');
    plate(lip,[[s*.038,.32,.021,.129,.113],[s*.037,.149,.271,.151,.166],[s*.182,-.104,.458,.16,.135],[s*.208,-.381,.473,.167,.112],[s*.089,-.786,.488,.083,.061],[s*-.046,-1.013,.443,.026,.014]],P.frost,'ice','y','blade');
    cable(lip,[[s*.115,.148,.394,.033],[s*.27,-.128,.553,.052],[s*.263,-.412,.549,.038],[s*.085,-.812,.526,.013]],P.orchid,'resin');
    cable(lip,[[s*.067,.147,.353,.028],[s*.073,-.015,.484,.038],[s*.089,-.237,.546,.043],[s*.141,-.377,.559,.016]],P.nerve,'lamp',6);
    plate(lip,[[s*.264,-.261,.318,.156,.118],[s*.506,-.08,.283,.097,.117],[s*.636,.273,.207,.062,.086],[s*.592,.479,.178,.017,.024]],P.lilac,'bone','y','blade');
    coupling(lip,[s*.304,.026,.265],'z',1,.109,P.brass,true,9);
  }
  const cap=joint(b,'tiara',0,.659,-.084);
  barrel(cap,[0,.093,0],'y',.349,.227,P.night,'metal',12);
  arc(cap,[0,.151,0],'y',.347,.044,.056,P.brass,'alloy',0,TAU,18);
  pod(cap,[0,.252,0],[.284,.422,.284],P.orchid,'resin',12);
  plate(cap,[[0,.102,.178,.144,.082],[0,.354,.237,.137,.064],[0,.553,.167,.107,.079],[0,.789,-.011,.016,.018]],P.nerve,'vein','y','flint');
  for(let i=0;i<6;i++){
    const a=TAU*(i+.5)/6,x=sin(a),z=cos(a),rear=z<-.5,side=i===1||i===4;
    // Плеяда асимметричных лезвий. На одном остался медный зажим.
    const prism=joint(cap,'prism'+i,x*.274,.185,z*.274);
    prism.rotation.y=a;
    plate(prism,[[0,-.136,0,.137,.122],[-.025,.176,.088,.128,.116],[.048,.394,.144,.102,.113],[.081,rear?.813:side?.621:.49,.269,.011,.017]],i===1?P.copper:i%2?P.ice:P.lilac,i===1?'alloy':'ice','y','flint');
    const sail=joint(b,'sail'+i,x*.29,.679,z*.29);
    coupling(sail,[0,0,.03],'y',1,.159,P.copper,false,8);
    plate(sail,[[0,.127,-.064,.16,.113],[0,.165,.172,.309,.144],[.024,.066,.489,.436,.191],[.018,-.179,.782,.512,.204],[0,-.472,.914,.465,.198],[-.084,-.87,1.029,.263,.173],[-.106,-1.299,1.159,.031,.055]],rear?P.indigo:P.slate,'resin','z','bone');
    plate(sail,[[.048,.239,-.031,.106,.08],[.061,.274,.251,.259,.091],[.036,.197,.533,.347,.136],[.011,-.049,.829,.432,.158],[-.051,-.395,1.009,.357,.167],[-.13,-.697,1.087,.249,.127],[-.119,-1.061,1.099,.044,.04]],side?P.ice:i%2?P.lilac:P.frost,'ice','z','bone');
    plate(sail,[[0,.354,.067,.071,.042],[-.082,.362,.336,.131,.078],[-.101,.236,.643,.183,.095],[-.136,-.038,.947,.201,.103],[-.177,-.382,1.147,.128,.093],[-.141,-.891,1.186,.027,.02]],side?P.slate:P.orchid,'resin','z','blade');
    cable(sail,[[.062,.232,.093,.027],[.208,.249,.31,.05],[.347,.135,.591,.043],[.412,-.19,.865,.057],[.318,-.419,1.055,.047],[.136,-.624,1.112,.014]],i%2?P.brass:P.slate,'alloy');
    cable(sail,[[-.081,.433,.351,.023],[-.129,.305,.613,.05],[-.132,.047,.945,.052],[-.136,-.274,1.119,.042],[-.162,-.612,1.206,.013]],P.nerve,'vein');
    for(let j=0;j<3;j++){
      const d=.089*j;
      plate(sail,[[.113,.186-d,.642+d,.041,.046],[.232,.105-d*1.24,.733+.84*d,.048,.048],[.261,.038-d*1.49,.764+.89*d,.018,.025]],j===1?P.nerve:P.indigo,j===1?'vein':'muscle','z','blade');
    }
    const sac=joint(sail,'sac'+i,0,-.353,.653);
    pod(sac,[0,-.068,0],[.247,.372,.226],P.wine,'muscle',9);
    pod(sac,[.131,-.194,-.068],[.129,.237,.171],P.nerve,'resin',8);
    arc(sac,[0,-.094,0],'y',.226,.022,.039,P.copper,'alloy',0,TAU,9);
    // Гибкая часть состоит из двух звеньев. Пучки не крутятся за куполом.
    const tendril=joint(b,'bell'+i,x*.396,-.229,z*.396);
    cable(tendril,[[0,.127,-.068,.152],[-.044,-.096,.167,.146],[.051,-.495,.315,.099],[.143,-.723,.309,.081]],i%2?P.pulp:P.indigo,'muscle',8);
    plate(tendril,[[0,.051,.172,.159,.079],[.012,-.207,.318,.191,.107],[.081,-.457,.413,.141,.064],[.112,-.691,.397,.036,.034]],i%2?P.slate:P.lilac,'resin','y','bone');
    cable(tendril,[[.103,-.164,.34,.028],[.149,-.409,.424,.044],[.133,-.691,.409,.022]],P.nerve,'vein');
    const stinger=joint(tendril,'sting'+i,.143,-.719,.308);
    cable(stinger,[[0,.039,0,.084],[.034,-.228,-.077,.074],[-.072,-.54,-.061,.049],[-.076,-.691,.12,.028]],i%2?P.rose:P.orchid,'muscle',7);
    barrel(stinger,[.008,-.064,-.024],'y',.088,.083,P.copper,'alloy',8);
    plate(stinger,[[-.104,-.523,-.092,.033,.052],[-.119,-.645,-.009,.081,.072],[-.085,-.694,.176,.071,.046],[.022,-.593,.388,.032,.027],[.045,-.384,.513,.012,.007]],i%2?P.ice:P.lilac,'ice','z','blade');
    pod(stinger,[-.095,-.599,.028],[.05,.057,.086],P.nerve,'lamp',7);
  }
}
function poseMother(r,e,t,m,step,wind,strike,fall,entry,phase,reduce){
  const h=sin(t*2.7),v=cos(t*2.7),b=r.body,weak=aperture(e),c=e.action;
  const rearRise=ease(1,2,phase),inversion=ease(2,3,phase);
  const frost=c==='frost',brood=c==='brood',veil=c==='veil',flower=c==='petals';
  const open=sin(entry*PI),gate=wind*(flower?.82:brood?.74:veil?.49:.33);
  b.position.y=1.94+.086*h+.146*wind-.093*strike+.61*entry-.814*fall-.101*inversion;
  b.rotation.set(-.128+.056*v+.05*m-.142*wind+.171*strike-.384*fall,
    .08*sin(t*1.22)+entry*.613,.036*sin(step)*m-.26*fall);
  r.ovum.position.set(.03*h,.02-.158*weak-.066*wind,.475+.256*weak+.076*wind);
  r.ovum.scale.setScalar(.925+.077*h+.116*wind+.19*weak-.537*fall);
  r.tiara.position.y=.659+.081*v+.212*wind+.12*inversion-.275*entry;
  r.tiara.rotation.y=.173*sin(t*1.8)+.443*wind+.584*strike+.938*fall;
  for(const s of sides){
    const lip=r['lip'+s],split=.031+.049*h+.247*weak+.087*wind+.112*inversion;
    lip.position.set(s*(.161+split),.364+.029*h-.181*fall,.396-.056*weak);
    lip.rotation.set(-.148*wind,s*(.064+.374*weak+.423*fall),s*(-.061+.487*weak+.254*wind+.592*fall));
  }
  for(let i=0;i<6;i++){
    const a=TAU*(i+.5)/6,j=sin(t*2.84+i*.91),sail=r['sail'+i];
    const side=i===1||i===4,rear=i===2||i===3;
    const spread=side?.93*rearRise+.32*inversion:rear?.42*rearRise+1.044*inversion:.117*rearRise+.296*inversion;
    const pulse=.068*j+.039*h+(side&&veil?.11*wind:0)+.203*open;
    const flare=spread+gate*(1-spread*.57)+pulse+.22*weak;
    const cheek=!side&&!rear?Math.sign(sin(a))*(.145+.063*wind+.171*weak):0;
    sail.rotation.set(.071+.453*entry-.183*strike-flare*(1-entry)+.663*fall,a+.04*j+cheek,.072*j+(side?.063:0),'YXZ');
    sail.scale.setScalar(1-.247*entry+.041*wind-.073*fall+(side?.167*rearRise:0));
    if(side)sail.scale.y*=1-.09*inversion;
    r['prism'+i].rotation.x=.044*j+.252*wind+.259*rearRise-.18*entry-.351*fall;
    r['prism'+i].scale.y=.944+.246*inversion+(frost?.483:.12)*wind;
    const sac=r['sac'+i];
    sac.position.y=-.353-.095*j-.19*gate;
    sac.scale.setScalar(.919+.079*h+(brood?.271:.103)*wind-(brood?.472:.084)*strike);
    r['bell'+i].rotation.set(-.174+.073*j-.276*rearRise-.351*inversion-(frost?.094:.412)*wind+.193*strike+.437*entry,a+.108*j,.135*v,'YXZ');
    r['sting'+i].rotation.set(.191+.248*sin(t*2.41+i)+.084*m+.596*entry-.45*wind-.291*fall,.127*h,-.16*j);
  }
}

// Последний оператор. Уцелела только левая перчатка. Вдох раздвигает
// грудную клетку, а стрелка на визоре дёргается под разбитым стеклом.
function helmet(b){
  const head=joint(b,'helm',-.084,1.103,.274);
  pod(head,[0,.111,-.046],[.556,.528,.501],P.ivory,'enamel',14);
  plate(head,[[0,.106,-.179,.413,.264],[-.045,.139,.043,.529,.459],[-.06,.128,.26,.486,.394],[-.078,.11,.343,.412,.365]],P.rubber,'rubber');
  pod(head,[-.072,.147,.297],[.462,.398,.303],P.glass,'glass',16);
  arc(head,[-.068,.148,.326],'z',.421,.028,.044,P.copper,'alloy',.64,4.489,22);
  plate(head,[[.062,.524,-.238,.217,.078],[.018,.584,-.083,.361,.114],[-.032,.529,.235,.451,.098],[-.094,.478,.356,.281,.039]],P.ivory,'enamel','z','bone');
  plate(head,[[-.055,.518,-.382,.099,.063],[-.088,.676,-.071,.131,.057],[-.118,.649,.125,.126,.062],[-.114,.548,.311,.097,.022]],P.cinder,'enamel');
  // Рисунок трещины следует кривизне стекла. Одну половину сорвало.
  cable(head,[[.164,.493,.364,.023],[.216,.358,.452,.03],[.108,.219,.561,.017],[.18,.082,.532,.031],[.043,.038,.581,.026],[.014,-.154,.487,.014]],P.brass,'alloy',5);
  cable(head,[[.157,.217,.546,.022],[.264,.162,.489,.03],[.341,.058,.42,.012]],P.silver,'alloy',5);
  cable(head,[[-.429,.088,.474,.01],[-.312,.122,.542,.021],[-.204,.079,.572,.018],[-.21,-.073,.552,.009]],P.steel,'alloy',5);
  for(let i=0;i<3;i++){
    const x=-.325+i*.083;
    plate(head,[[x,.243,.534+i*.025,.029,.015],[x+.014,.167,.554+i*.021,.031,.023],[x+.027,.069,.551+i*.021,.023,.013]],i===0?P.aqua:P.slate,i===0?'lamp':'metal','y','blade');
  }
  const split=joint(head,'visor',.263,.167,.216);
  plate(split,[[-.093,.372,.036,.105,.099],[.076,.22,.115,.15,.114],[.12,.074,.125,.136,.092],[.108,-.199,.114,.089,.073],[.031,-.292,.071,.019,.027]],P.tendon,'muscle','y','bone');
  cable(split,[[.081,.283,.071,.057],[.129,.15,.212,.052],[.027,-.004,.244,.079],[.069,-.182,.203,.028]],P.scarlet,'vein',7);
  plate(split,[[.119,.32,.106,.064,.043],[.168,.181,.177,.062,.047],[.204,.043,.204,.028,.024],[.162,-.146,.218,.019,.011]],P.ivory,'bone','y','blade');
  for(const s of sides){
    coupling(head,[s*.496,.104,-.027],'x',s,.177,s>0?P.rust:P.copper,true,10);
    plate(head,[[s*.357,-.236,.119,.081,.096],[s*.407,-.17,.179,.138,.107],[s*.448,-.018,.138,.094,.069]],s<0?P.rust:P.bone,'enamel','y');
  }
  const chin=joint(head,'respirator',-.058,-.215,.189);
  plate(chin,[[.025,-.012,-.218,.371,.162],[0,-.021,.096,.367,.151],[-.043,-.004,.279,.262,.111]],P.iron,'metal');
  plate(chin,[[0,-.121,.021,.289,.076],[-.041,-.115,.137,.317,.082],[-.06,-.083,.259,.26,.059]],P.ivory,'enamel');
  for(let j=0;j<4;j++)cable(chin,[[-.193+.093*j,-.047,.286,.026],[-.163+.093*j,.074,.284,.027]],j===1?P.oxide:P.tar,j===1?'vein':'rubber',5);
  cable(chin,[[-.241,-.048,.153,.083],[-.384,-.089,.188,.095],[-.537,-.06,.114,.086],[-.611,.143,-.138,.079],[-.488,.278,-.458,.089]],P.tar,'rubber',8);
  arc(chin,[-.429,-.062,.151],'x',.094,.021,.043,P.copper,'alloy',0,TAU,8);
}
// На спине ещё живы баллоны. Во второй фазе их выламывают побеги.
function tanks(b,s){
  const tank=joint(b,'tank'+s,s*.326,.672,-.456);
  if(s>0)tank.scale.y=.847;
  plate(tank,[[0,-.546,.095,.138,.129],[0,-.289,.022,.25,.261],[0,.481,-.076,.241,.244],[s*.041,.999,-.096,.222,.197]],P.iron,'metal','y');
  barrel(tank,[s*.071,.494,-.149],'y',.221,1.149,P.steel,'metal',12);
  for(const y of [.107,.843]){
    barrel(tank,[s*.071,y,-.149],'y',.26,.162,P.tar,'rubber',12);
    arc(tank,[s*.071,y+.047,-.149],'y',.253,.034,.052,y<.5?P.copper:P.rust,'alloy',0,TAU,12);
  }
  plate(tank,[[s*.193,.183,-.011,.088,.153],[s*.192,.256,-.064,.129,.222],[s*.184,.689,-.068,.164,.232],[s*.191,.789,-.087,.122,.173]],P.ivory,'enamel','y','bone');
  barrel(tank,[s*.071,1.053,-.149],'y',.246,.143,P.copper,'alloy',12);
  pod(tank,[s*.071,1.118,-.149],[.174,.182,.176],P.tar,'rubber');
  barrel(tank,[s*.071,1.194,-.149],'y',.119,.105,s>0?P.scarlet:P.aqua,'vein',9);
  cable(tank,[[s*.061,.632,.072,.054],[s*.284,.799,.105,.066],[s*.362,1.153,-.016,.056],[s*.193,1.264,-.161,.052],[s*.064,1.259,-.156,.057]],P.cinder,'rubber',7);
  const horn=joint(b,'sprocket'+s,s*.232,.798,-.393);
  cable(horn,[[0,0,0,.224],[s*.158,.344,.039,.216],[s*.209,.715,-.161,.176],[s*.416,1.135,-.304,.088],[s*.752,1.369,-.229,.018]],s<0?P.wine:P.organ,'muscle',8);
  plate(horn,[[s*.122,.359,.147,.086,.091],[s*.23,.621,.026,.153,.142],[s*.312,.966,-.143,.127,.106],[s*.561,1.206,-.234,.076,.064],[s*.84,1.362,-.217,.011,.014]],P.bone,'bone','y','blade');
  for(let j=0;j<3;j++){
    const x=s*(.166+.065*j),y=.451+j*.215,z=-.015-.109*j;
    plate(horn,[[x,y,z,.126,.084],[x+s*.219,y+.064,z-.04,.103,.063],[x+s*.471,y+.269,z+.054,.036,.044],[x+s*.552,y+.486,z+.224,.009,.014]],j===0?P.rose:P.ruby,'resin','y','blade');
    cable(horn,[[x+s*.143,y+.012,z+.058,.035],[x+s*.314,y+.139,z+.05,.032],[x+s*.466,y+.239,z+.083,.014]],j===0?P.nerve:P.brass,'vein');
  }
}
function remnantBoot(root,s){
  const hip=joint(root,'hip'+s,s*.411,1.36,-.141);
  plate(hip,[[0,.111,0,.189,.224],[s*.093,-.059,.024,.232,.287],[s*.199,-.358,.018,.213,.226],[s*.223,-.717,.024,.133,.141]],P.organ,'muscle','y','bone');
  plate(hip,[[s*.068,-.057,.162,.149,.106],[s*.148,-.167,.183,.199,.158],[s*.21,-.392,.139,.19,.139],[s*.252,-.593,.136,.071,.056]],s<0?P.ivory:P.rust,'enamel','y');
  cable(hip,[[s*.182,.027,-.106,.094],[s*.328,-.319,-.038,.106],[s*.311,-.626,-.084,.086]],P.tar,'rubber',7);
  const knee=joint(hip,'knee'+s,0,-.753,0);
  coupling(knee,[s*.291,0,0],'x',s,.192,P.copper,false);
  plate(knee,[[s*.203,.014,.026,.168,.201],[s*.236,-.127,.034,.211,.218],[s*.292,-.564,.019,.123,.127],[s*.324,-.707,.008,.141,.129]],P.iron,'metal','y');
  plate(knee,[[s*.226,.148,.142,.094,.103],[s*.253,-.048,.199,.181,.128],[s*.227,-.251,.184,.198,.139],[s*.291,-.497,.156,.144,.071]],s<0?P.ivory:P.bone,s<0?'enamel':'bone','y','bone');
  cable(knee,[[s*.357,-.06,-.069,.093],[s*.367,-.368,-.103,.085],[s*.379,-.633,-.053,.06]],P.copper,'alloy',7);
  const foot=joint(knee,'boot'+s,0,-.702,0);
  plate(foot,[[s*.268,-.026,-.249,.134,.128],[s*.287,-.036,-.104,.219,.177],[s*.329,-.039,.213,.232,.151],[s*.377,-.088,.362,.207,.076]],P.tar,'rubber');
  plate(foot,[[s*.291,.051,-.063,.213,.133],[s*.309,.062,.194,.23,.154],[s*.352,.012,.379,.223,.118],[s*.384,-.047,.435,.194,.059]],s<0?P.rust:P.tendon,s<0?'enamel':'muscle');
  for(let i=-1;i<=1;i++){
    const x=s*.367+i*.133;
    plate(foot,[[x,.042,.209,.076,.086],[x,.026,.362,.089,.081],[x*1.081,-.037,.518,.059,.046],[x*1.096,-.147,.591,.017,.024]],s<0?P.steel:P.bone,s<0?'alloy':'bone','z','blade');
  }
}
function remnantArm(b,s){
  const arm=joint(b,'shoulder'+s,s*.67,.786,.031);
  coupling(arm,[s*.103,0,0],'x',s,.297,P.copper,true,10);
  plate(arm,[[s*.031,.155,-.273,.156,.146],[s*.154,.175,-.082,.311,.231],[s*.198,.158,.246,.288,.228],[s*.168,.077,.371,.229,.102]],s<0?P.ivory:P.tendon,s<0?'enamel':'muscle');
  plate(arm,[[s*.192,.32,-.181,.091,.133],[s*.31,.194,-.028,.168,.222],[s*.351,.027,.063,.149,.198],[s*.386,-.187,.083,.082,.127]],s<0?P.rust:P.bone,'enamel','y','bone');
  cable(arm,[[s*.164,-.009,.006,.196],[s*.322,-.314,.029,.197],[s*.372,-.703,.036,.161]],s<0?P.tar:P.organ,s<0?'rubber':'muscle',9);
  cable(arm,[[s*.188,-.142,.177,.059],[s*.228,-.318,.228,.088],[s*.292,-.632,.144,.058]],s<0?P.steel:P.scarlet,s<0?'alloy':'resin',7);
  const elbow=joint(arm,'elbow'+s,s*.371,-.691,.051);
  coupling(elbow,[s*.061,0,0],'x',s,.209,P.steel,true);
  const hand=joint(elbow,'hand'+s,s*.048,-.603,.147);
  if(s<0){
    plate(elbow,[[0,.063,.079,.132,.173],[-.022,-.108,.12,.199,.236],[-.033,-.397,.151,.22,.201],[-.051,-.618,.132,.159,.162]],P.iron,'metal','y');
    plate(elbow,[[-.127,.062,.118,.123,.121],[-.157,-.119,.156,.177,.257],[-.182,-.397,.177,.13,.196],[-.084,-.528,.239,.088,.105]],P.ivory,'enamel','y');
    barrel(elbow,[-.037,-.537,.162],'y',.189,.122,P.copper,'alloy',9);
    plate(hand,[[0,.071,0,.17,.158],[-.081,-.128,.074,.204,.185],[-.056,-.269,.09,.181,.121]],P.tar,'rubber','y');
    for(let i=-1;i<=1;i++){
      const x=-.076+i*.123;
      plate(hand,[[x,-.184,.113,.063,.112],[x,-.343,.177,.068,.084],[x+.013,-.461,.237,.059,.081],[x+.044,-.477,.368,.034,.041]],i?P.iron:P.ivory,i?'metal':'enamel','y');
    }
    cable(hand,[[.039,-.049,.135,.087],[.183,-.158,.183,.094],[.174,-.239,.352,.062],[.121,-.281,.388,.043]],P.ivory,'enamel',7);
  }else{
    pod(elbow,[.113,-.297,.143],[.374,.421,.372],P.organ,'muscle',10);
    for(let i=-1;i<=1;i++){
      const x=.117+i*.216;
      cable(elbow,[[.012,.03,.096,.137],[x,-.243,.411-.111*i*i,.144],[x,-.436,.363-.096*i*i,.123],[x*.611,-.649,.257,.077]],i===0?P.tendon:P.wine,'muscle',8);
      plate(elbow,[[x,.068,.199,.028,.052],[x+.084,-.197,.446-.103*i*i,.091,.129],[x+.038,-.391,.453-.101*i*i,.113,.097],[x*.624,-.549,.354,.032,.026]],P.bone,'bone','y','blade');
      plate(hand,[[x,.132,.044,.118,.096],[x,-.066,.144,.151,.119],[x,-.181,.292,.14,.12],[x*.844,-.232,.451,.113,.081]],P.tendon,'resin','z','bone');
      plate(hand,[[x,-.145,.322,.127,.089],[x*1.042,-.223,.459,.113,.12],[x*.861,-.196,.721-.079*i*i,.078,.073],[x*.716,-.063,.881-.06*i*i,.051,.041],[x*.514,.156,.941-.064*i*i,.009,.016]],i?P.bone:P.ivory,'bone','z','blade');
    }
    plate(hand,[[-.076,-.049,.051,.155,.091],[-.288,-.003,.214,.143,.087],[-.358,.133,.443,.081,.092],[-.299,.212,.712,.011,.018]],P.bone,'bone','z','blade');
    plate(elbow,[[.211,-.524,-.01,.167,.113],[.38,-.273,-.097,.137,.141],[.502,.204,-.216,.071,.085],[.392,.61,-.317,.014,.023]],P.bone,'bone','y','blade');
  }
}
function remnant(root){
  const b=joint(root,'body',0,1.46,-.117);
  plate(b,[[0,-.233,.024,.372,.302],[0,.016,.028,.593,.426],[0,.392,.025,.584,.459],[0,.674,0,.758,.492],[0,.944,-.026,.682,.423],[0,1.029,-.021,.408,.296]],P.tar,'rubber','y');
  plate(b,[[0,-.179,.123,.369,.258],[0,.024,.147,.578,.323],[0,.113,.143,.546,.318]],P.iron,'metal','y');
  plate(b,[[0,.25,.062,.391,.418],[0,.576,.01,.723,.497],[0,.857,-.039,.668,.494],[0,.946,.003,.547,.411]],P.ivory,'enamel','y');
  const lung=joint(b,'lung',.079,.508,.388);
  pod(lung,[0,-.031,0],[.318,.392,.289],P.organ,'muscle',10);
  pod(lung,[0,.041,.117],[.241,.289,.218],P.ruby,'resin',9);
  cable(lung,[[-.024,.266,.253,.023],[-.094,.171,.282,.043],[.021,.067,.335,.04],[-.04,-.033,.317,.055],[.008,-.181,.244,.017]],P.scarlet,'vein',6);
  for(const s of sides){
    const g=joint(b,'wing'+s,s*.16,.392,.386);
    for(let j=0;j<3;j++){
      const y=j*.147-.183;
      plate(g,[[s*.364,y+.071,-.31,.111,.072],[s*.393,y+.09,-.097,.139,.081],[s*.232,y+.016,.098,.113,.072],[s*.078,y-.035,.213,.033,.044]],s>0?P.bone:P.rust,'bone','z','blade');
    }
    cable(b,[[s*.209,.142,.404,.055],[s*.441,.297,.479,.092],[s*.661,.638,.26,.075],[s*.49,.651,-.204,.062]],s>0?P.wine:P.tar,s>0?'muscle':'rubber',7);
    tanks(b,s);remnantArm(b,s);remnantBoot(root,s);
  }
  arc(b,[-.041,.926,.216],'y',.432,.064,.112,P.copper,'alloy',0,TAU,14);
  helmet(b);
}
function poseRemnant(r,e,t,m,step,wind,strike,fall,entry,phase,reduce){
  const b=r.body,h=sin(t*3.13),stride=m*cos(step),arc=e.jump||0,a=e.action;
  const rush=a==='rush',sweep=a==='cleave'||a==='wheel',slam=a==='leap',pulse=a==='pulse';
  const open=ease(1,2,phase),bloom=ease(2,3,phase),weak=aperture(e);
  const tuck=(slam?.228:rush?.281:.113)*wind+.286*entry+.074*weak;
  const hip=1.36+.043*h-.086*m*cos(step*2)-tuck-.129*strike-.311*fall;
  b.position.set(.069*stride,hip+.107+arc*1.293,-.117-.036*entry-.069*wind+.093*strike);
  b.rotation.set(.144+.094*m-.136*wind+.192*strike+.239*entry+.063*weak+.423*fall,
    .048*h+.129*stride+(sweep?.37*wind-.411*strike:0),-.056+.077*stride+.082*wind-.217*fall);
  r.helm.rotation.set(-.253+.082*h-.139*wind+.238*strike+.43*weak+.788*entry+.62*fall,
    -.076*sin(t*2.33)-.099*stride-.142*entry,.086+.074*h-.49*bloom+.18*weak);
  r.helm.position.y=1.103+.06*h+.037*wind-.094*entry-.173*weak;
  r.visor.rotation.set(-.22*open-.261*bloom,.135*wind,-.159*open-.391*bloom-.294*weak);
  r.respirator.rotation.x=.021+.064*h+.328*wind+.112*entry+.603*fall;
  r.lung.scale.setScalar(.91+.134*h+.166*wind+.234*weak-.392*fall);
  r.lung.position.z=.388+.121*weak+.072*pulse*wind;
  for(const s of sides){
    const lift=s>0?1:.27,rib=r['wing'+s],leg=r['hip'+s],boot=r['boot'+s];
    leg.position.set(s*.411,hip+arc*1.293,-.141);
    walk(leg,r['knee'+s],boot,.753,.702,hip-.217-.331*arc,.107*s-.225*arc,1,step+(s>0?PI:0),m,rates.remnant,.223);
    rib.rotation.y=s*(.028+.128*h+.247*wind+.413*weak+.263*bloom);
    rib.position.x=s*(.16+.091*open+.077*wind+.185*weak);
    r['tank'+s].rotation.set(-.172-.12*h-.69*open-.361*bloom-.123*wind+.18*entry,0,s*(-.076-.781*open-.104*wind-.21*fall));
    const spine=r['sprocket'+s];
    spine.rotation.set(-.271+.081*h+.169*wind,0,s*(-.108-.381*bloom+.152*h*open-.23*wind));
    spine.scale.setScalar(.117+.491*open+.392*bloom+.151*wind*open-.087*fall);
    const arm=r['shoulder'+s],elbow=r['elbow'+s],hand=r['hand'+s];
    const spread=(sweep?.691:rush?.211:.341)*wind+.132*open;
    arm.rotation.set(.197+s*.34*stride-(1.14*lift+(slam?.424:0))*wind+.082*strike-.321*entry-.392*arc,
      s*(.162+spread-.273*strike),s*(.113+.066*h+.18*m+.197*wind+.138*entry));
    elbow.rotation.set(-.614+.067*h-.198*entry-.439*wind-.061*strike-.122*weak,
      s*(-.148-.204*wind-.315*strike),s*(-.069+.102*wind));
    hand.rotation.set(.303+.068*h+.116*entry-.214*wind-.062*strike,.147*s*h,s*(.122+.218*wind+.362*fall));
  }
}

// Сердце мёртвой планеты. Опоры шахтной установки стоят на палубе.
// Наверху парит глыба с открытым разломом. Внутренний слой светится
// только в настоящих зазорах между разорванными плитами.
const oreDark=0x291e2a,oreMid=0x47313b,orePale=0x745050,slag=0xdc4720;
function seam(g,points,size=1){
  cable(g,points.map(([x,y,z,d])=>[x,y,z,d*size]),slag,'resin',6);
  cable(g,points.map(([x,y,z,d])=>[x,y,z+d*size*.67,d*size*.51]),P.amber,'lamp',5);
}
function pit(root,index){
  const base=joint(root,'derrick'+index);
  base.rotation.y=TAU*(index+.5)/4;
  plate(base,[[0,.289,.207,.321,.198],[0,.418,.694,.376,.298],[.018,.315,1.027,.307,.277],[.047,.139,1.518,.147,.117],[.014,.078,1.883,.064,.043]],oreMid,'basalt','z','flint');
  plate(base,[[0,.152,.314,.256,.124],[0,.194,.874,.348,.179],[0,.105,1.341,.251,.112],[0,.073,1.566,.139,.074]],P.tar,'rubber');
  plate(base,[[0,.258,.49,.282,.117],[.029,.552,.638,.341,.118],[.022,.595,.991,.287,.174],[.068,.339,1.311,.242,.133],[.049,.144,1.498,.114,.084]],P.iron,'metal','z','bone');
  plate(base,[[-.073,.466,.704,.167,.089],[-.037,.663,.876,.175,.13],[-.109,.472,1.237,.172,.143],[-.049,.211,1.502,.056,.049]],index===2?P.ivory:P.oxide,'enamel','z','flint');
  for(const s of sides){
    coupling(base,[s*.295,.434,.923],'x',s,.144,P.copper,true,8);
    cable(base,[[s*.127,.421,.783,.074],[s*.222,.365,1.104,.061],[s*.201,.191,1.367,.044],[s*.139,.111,1.594,.016]],s<0?P.copper:P.amber,s<0?'alloy':'vein',6);
  }
  const drill=joint(base,'arm'+index,0,.457,.848);
  plate(drill,[[0,-.139,0,.193,.178],[0,.211,.125,.244,.193],[0,.633,.128,.203,.229],[0,.889,.204,.167,.163]],P.tar,'rubber','y');
  plate(drill,[[0,.026,.057,.161,.136],[0,.217,.323,.224,.146],[.049,.467,.329,.174,.149],[.055,.588,.232,.121,.106]],index===1?P.oxide:P.rust,'enamel','y');
  barrel(drill,[0,.661,.158],'y',.206,.273,P.steel,'metal',9);
  arc(drill,[0,.544,.138],'y',.213,.045,.054,P.copper,'alloy',0,TAU,10);
  const ram=joint(drill,'ram'+index,0,.771,.15);
  barrel(ram,[0,-.052,0],'y',.162,.446,P.silver,'alloy',9);
  arc(ram,[0,.116,0],'y',.151,.053,.083,P.tar,'rubber',0,TAU,8);
  plate(ram,[[0,.104,0,.154,.156],[0,.231,.103,.224,.247],[-.025,.439,.081,.246,.143],[.083,.643,-.044,.086,.061]],P.iron,'metal','y','flint');
  plate(ram,[[.061,.193,.235,.061,.084],[-.033,.249,.291,.109,.133],[.017,.451,.201,.092,.081],[.087,.594,.011,.036,.048]],P.ivory,'enamel','y','blade');
}
function faultPlate(g,index){
  const i=index,a=TAU*(i+.5)/7,x=sin(a),z=cos(a);
  const rock=joint(g,'crust'+i,.388*x,.044,.388*z);
  const v=sin(i*4.73)*.055,k=i===0||i===6?.79:1+.104*cos(i*13.4);
  plate(rock,[[0,-.769,.203,.184,.131],[.015,-.516,.514,.336,.182],[-.041,-.183,.663,.442,.238],[.059,.279,.589,.346,.215],[-.022,.713*k,.388,.292,.149],[v,.953*k,.107,.099,.063]],i%2?P.cinder:slag,'resin','y','flint');
  // Эрозия идёт ступенями. Части остаются раздельными и при остывании.
  const lining=i%3===0?oreMid:oreDark;
  plate(rock,[[v,-.824,.203,.084,.144],[-.033,-.472,.644,.323,.255],[.008,-.243,.736,.371,.211],[-.069,.113+v,.74,.386,.239],[.058,.257+v,.741,.314,.232]],lining,'basalt','y','flint');
  plate(rock,[[.017,.224+v,.716,.327,.233],[-.06,.338+v,.73,.407,.241],[.011,.662*k,.586,.338,.195],[.064,.877*k,.394,.261,.143],[-.061,1.044*k,.171,.123,.114]],i%2?oreDark:oreMid,'basalt','y','flint');
  plate(rock,[[-.071,-.544,.733,.149,.143],[-.098,-.237,.876,.176,.124],[-.157,.054+v,.908,.146,.094],[-.078,.207+v,.913,.081,.057]],orePale,'basalt','y','blade');
  plate(rock,[[.204,.341+v,.829,.139,.127],[.161,.633*k,.721,.18,.101],[.107,.848*k,.554,.14,.133],[.197,1.096*k,.473,.038,.071]],i%3===2?P.rust:orePale,'basalt','y','flint');
  seam(rock,[[-.152,-.619,.574,.022],[.001,-.294,.963,.039],[-.017,-.142,.992,.04],[.148,.112+v,.956,.052],[.066,.262+v,.969,.058],[.131,.43+v,.884,.031],[.004,.651*k,.763,.019]]);
  cable(rock,[[.056,.25+v,.919,.024],[-.114,.316+v,.922,.034],[-.194,.522*k,.832,.012]],P.amber,'vein',5);
  const igneous=joint(rock,'slab'+i,.014,.766*k,.407);
  plate(igneous,[[-.017,.012,-.072,.128,.208],[.106,.151,.064,.239,.211],[v,.416,-.042,.157,.109],[.028,.544,-.154,.065,.044]],i%3===1?P.rust:oreMid,'basalt','y','flint');
  plate(igneous,[[-.099,.028,.163,.068,.084],[-.118,.16,.154,.102,.127],[-.136,.343,.066,.059,.044]],orePale,'basalt','y','blade');
  seam(igneous,[[-.143,.053,.202,.019],[.012,.186,.234,.037],[-.031,.331,.143,.024],[.072,.421,.028,.018]]);
  const thorn=joint(rock,'ice'+i,.134,.303,.593);
  for(let j=0;j<3;j++){
    const y=.09+.122*j,w=.133+.054*sin(3.83*i),d=.055*j;
    plate(thorn,[[-.106*j,-.086,.034,.094,.084],[-.114*j,y,.31+d,w,w],[-.069*j,.461+d,.537+d,.124,.12],[.074-.098*j,.823+d,.697+d,.012,.018]],j===1?P.frost:j===0?P.lilac:P.ice,'ice','y','flint');
  }
}
function heart(root){
  plate(root,[[0,.021,0,.668,.672],[0,.15,0,.779,.781],[0,.319,0,.684,.699],[0,.414,0,.568,.574]],oreDark,'basalt','y','flint');
  arc(root,[0,.316,0],'y',.706,.076,.157,P.copper,'alloy',0,TAU,14);
  barrel(root,[0,.449,0],'y',.641,.147,P.iron,'metal',14);
  arc(root,[0,.554,0],'y',.536,.062,.047,P.amber,'vein',0,TAU,18);
  for(let i=0;i<4;i++)pit(root,i);
  const b=joint(root,'body',0,1.827,0);
  const seed=joint(b,'seed',0,0,.101);
  pod(seed,[0,-.074,.042],[.778,.871,.744],P.cinder,'resin',14);
  plate(seed,[[-.074,-.743,.023,.174,.21],[.04,-.472,.083,.526,.571],[.011,-.226,.077,.697,.714],[-.041,.133,.049,.79,.814],[.062,.474,.017,.644,.679],[-.083,.804,-.131,.312,.369],[.012,.952,-.095,.072,.089]],slag,'vein','y','flint');
  plate(seed,[[-.048,-.408,.417,.14,.178],[.107,-.201,.601,.253,.244],[-.062,.094,.714,.341,.214],[.077,.387,.58,.242,.206],[-.089,.666,.277,.108,.096]],P.amber,'lamp','y','flint');
  plate(seed,[[.06,-.194,.796,.088,.048],[-.053,.114,.86,.186,.116],[.053,.349,.793,.121,.071],[-.099,.471,.656,.049,.016]],P.hot,'lamp','y','blade');
  for(let i=0;i<7;i++){
    const a=TAU*i/7,x=sin(a),z=cos(a);
    cable(seed,[[.19*x,-.769,.19*z,.047],[.543*x,-.472,.559*z,.079],[.684*x,-.123,.737*z,.077],[.707*x,.241,.799*z,.101],[.499*x,.635,.534*z,.061],[.211*x,.859,.234*z,.016]],i%2?P.oxide:P.rust,'basalt',7);
    plate(seed,[[x*.166,.6,z*.164,.143,.131],[x*.344,.825,z*.341,.162,.151],[x*.38,.924,z*.392,.108,.141],[x*.263,1.132,z*.28,.016,.027]],i%2?P.cinder:P.amber,i%2?'basalt':'vein','y','flint');
    faultPlate(b,i);
  }
  const collar=joint(b,'track',0,.034,-.012);
  for(let i=0;i<7;i++){
    const a=TAU*i/7,x=sin(a),z=cos(a);
    arc(collar,[0,0,0],'y',1.336,.067,.117,P.iron,'metal',a,.723,4);
    arc(collar,[0,.051,0],'y',1.397,.051,.041,i%2?P.copper:P.rust,'alloy',a,.683,4);
    arc(collar,[0,-.046,0],'y',1.392,.021,.022,i%2?P.amber:P.oxide,'vein',a,.36,3);
    coupling(collar,[x*1.348,.063,z*1.348],'y',1,.147,P.copper,i%2===0,8);
  }
}
function poseHeart(r,e,t,m,step,wind,strike,fall,entry,phase,reduce){
  const h=sin(4.7*t),w=sin(9.4*t+.361),b=r.body,a=e.action;
  const fault=a==='fault',cold=a==='freeze',eruption=a==='eruption',spin=a==='wheel';
  const open=ease(1,2,phase),eject=ease(2,3,phase),weak=aperture(e);
  const heave=wind*(eruption?.219:fault?-.139:.069)-strike*(eruption?.271:.126);
  const heat=wind*(cold?-.216:.134)+.174*weak;
  const p=.041*h+.019*w;
  b.position.y=1.827+p+.059*eject+heave-.583*entry-.785*fall;
  b.rotation.set(-.303+.04*h+.064*wind-.26*fall,.044*w+.079*spin*wind,.071+.018*h+.093*wind-.51*fall);
  b.scale.setScalar(1-.426*entry);
  r.seed.position.set(-.053*h,.054*w+.173*eject+.127*weak,.101+.141*weak);
  r.seed.scale.setScalar(1+p+heat-.436*fall);
  r.seed.rotation.set(-.096*h,.124*h+.131*strike,.216*h);
  r.track.rotation.set(.437+.42*open-.711*eject+.22*weak,t*.261+.932*wind+.411*strike,-.361+.234*h-.42*eject);
  r.track.scale.setScalar(1+.071*wind+.064*open-.183*eject-.521*fall);
  for(let i=0;i<4;i++){
    const piston=r['arm'+i],v=sin(t*3.48+i*.63);
    piston.rotation.x=.114+.087*v+.43*entry+.442*open+.124*wind-.191*strike+.261*fall;
    r['ram'+i].position.y=.731+.072*h+.055*v+.148*wind-.087*strike;
  }
  for(let i=0;i<7;i++){
    const a=TAU*(i+.5)/7,v=sin(t*2.83+i),front=i===0||i===6;
    const rise=(front?.296:.152)*open+.191*eject+.164*weak;
    const rock=r['crust'+i],slab=r['slab'+i],ice=r['ice'+i];
    const split=.388+rise+.024*v+wind*(fault?.056:.113)-.122*entry+.123*fall;
    rock.position.set(sin(a)*split,.044+.043*v+.107*eject*v-(front?.196:0)*open,cos(a)*split);
    rock.rotation.set(.041*h+.217*open+.402*eject+(front?.501:.273)*weak+.151*wind-.165*strike,
      a+.096*eject*v,.096*eject*h+(front?Math.sign(sin(a))*.133*open:0),'YXZ');
    slab.position.set(.033*v,.761+.132*open+.39*eject+.172*v*eject+.153*wind,.418+.102*eject);
    slab.rotation.set(.148*v-.46*eject+.36*weak,.304*eject*h,.48*eject*v);
    slab.scale.setScalar(1-.172*open-.161*eject+.062*wind);
    const frost=cold?max(wind,.786*strike):0;
    ice.scale.setScalar(.001+frost*(.919+.146*v));
  }
}

// Последний горизонт — механизм врат, вывернутый наизнанку.
// Непрозрачная сердцевина поглощает свет, поверх неё во время разрыва
// проступает рассечённый шов. Все ободы имеют глубину и разные оси.
function singularity(b){
  const core=joint(b,'eclipse',0,0,.108);
  pod(core,[0,.018,0],[.698,.714,.69],P.void,'void',22);
  arc(core,[0,.011,.088],'z',.661,.049,.103,P.rose,'vein',0,TAU,32);
  arc(core,[0,.019,.106],'z',.696,.036,.034,P.nerve,'lamp',-.19,4.236,24);
  arc(core,[0,.007,.172],'z',.711,.017,.024,P.hot,'lamp',.437,2.18,13);
  const lens=joint(core,'lens',0,-.074,.119);
  for(let i=0;i<3;i++){
    const a=TAU*i/3;
    arc(lens,[0,0,0],'y',.811,.092,.032,P.pulp,'resin',a,1.93,9);
    arc(lens,[0,.028,0],'y',.828,.048,.017,i?P.nerve:P.amber,'lamp',a+.19,1.61,8);
    arc(lens,[0,.008,0],'y',.962,.019,.011,P.rose,'vein',a+.27,1.106,7);
  }
  const split=joint(core,'rift',0,0,.582);
  plate(split,[[-.026,-.713,-.264,.017,.018],[.062,-.414,-.011,.088,.05],[-.046,-.186,.104,.128,.037],[.039,.021,.149,.063,.029],[-.018,.174,.104,.152,.051],[.057,.466,-.038,.076,.031],[-.051,.674,-.267,.012,.021]],P.nerve,'lamp','y','flint');
  plate(split,[[-.004,-.51,-.08,.017,.031],[.002,-.16,.144,.076,.042],[.054,.024,.186,.033,.024],[.009,.193,.151,.078,.031],[.038,.52,-.122,.016,.019]],P.chalk,'lamp','y','blade');
  for(const s of sides){
    cable(split,[[.012*s,.149*s,.137,.051],[.154*s,.284*s,.071,.036],[.246*s,.232*s,.052,.026],[.404*s,.264*s,-.013,.011]],P.nerve,'lamp');
    plate(split,[[.279*s,.213*s,.038,.036,.028],[.322*s,.114*s,.064,.073,.021],[.383*s,.023*s,-.019,.016,.026]],P.lilac,'vein','y','blade');
  }
}
// Три самостоятельные шкалы в механизме циферблата. При «Записи»
// метки поворачиваются к игроку. На «Разрыве» раскрываются три оси.
function astrolabe(b){
  const dial=joint(b,'dial',0,.061,-.399);
  for(let i=0;i<3;i++){
    const g=joint(dial,'quadrant'+i);
    arc(g,[0,0,0],'z',1.336,.068,.084,P.indigo,'metal',.032,1.956,13);
    arc(g,[0,0,.073],'z',1.348,.037,.039,P.brass,'alloy',.084,1.833,13);
    arc(g,[0,0,.094],'z',1.272,.014,.019,P.nerve,'vein',.491,1.229,9);
    for(let j=0;j<4;j++){
      const a=j*.455+.071,x=cos(a),y=sin(a),k=i===1?j+1:j;
      arc(g,[0,0,.023],'z',1.453,.098,.073,k%2?P.slate:P.iron,'metal',a,.372,4);
      arc(g,[0,0,.08],'z',1.506,.036,.043,k%2?P.lilac:P.ivory,k%2?'ice':'enamel',a+.069,.231,3);
      plate(g,[[1.31*x,1.31*y,.049,.072,.062],[1.428*x,1.428*y,.137,.094,.078],[1.602*x,1.602*y,.108,.037,.049]],k%2?P.copper:P.rust,'alloy',Math.abs(x)>Math.abs(y)?'x':'y','flint');
      barrel(g,[x*1.404,y*1.404,.184],'z',.044,.057,j===1?P.nerve:P.brass,j===1?'lamp':'alloy',6);
    }
    const index=joint(g,'index'+i,1.387,0,.014);
    coupling(index,[0,0,.063],'z',1,.157,P.copper,true,10);
    plate(index,[[-.174,-.049,.011,.071,.092],[-.088,-.192,.124,.148,.182],[.059,-.301,.043,.19,.231],[.119,-.471,-.09,.088,.127],[.223,-.773,-.208,.013,.046]],i===1?P.bone:P.lilac,'bone','y','blade');
    plate(index,[[-.111,-.133,.193,.083,.086],[.149,-.316,.171,.118,.053],[.229,-.495,.068,.061,.084],[.211,-.629,-.103,.011,.012]],P.rose,'resin','y','blade');
    cable(index,[[-.053,-.12,.241,.023],[.112,-.324,.232,.029],[.201,-.49,.117,.013]],P.nerve,'lamp');
  }
}
function horizonValve(b,s){
  const half=joint(b,'half'+s,.251*s,0,.213);
  // Замки несимметричны. Одна из костяных пластин заменена металлом.
  plate(half,[[s*.127,-1.428,-.03,.024,.051],[s*.232,-.814,.071,.137,.168],[s*.412,-.384,.104,.262,.248],[s*.518,.097,.023,.276,.317],[s*.346,.631,.061,.197,.193],[s*.183,.944,-.014,.089,.123],[s*.293,1.274,-.114,.024,.041]],P.night,'metal','y','bone');
  plate(half,[[s*.112,-1.452,.033,.019,.036],[s*.169,-.938,.125,.076,.081],[s*.201,-.564,.319,.161,.161],[s*.353,-.208,.396,.173,.147],[s*.37,.193,.406,.203,.199],[s*.223,.574,.296,.169,.171],[s*.141,.819,.152,.102,.127],[s*.271,1.292,-.047,.024,.047]],s<0?P.ivory:P.lilac,s<0?'enamel':'ice','y','bone');
  plate(half,[[s*.17,-.786,.276,.046,.026],[s*.113,-.537,.418,.118,.071],[s*.264,-.151,.528,.143,.108],[s*.301,.189,.554,.123,.064],[s*.196,.506,.469,.118,.051],[s*.061,.831,.241,.021,.032]],s<0?P.iron:P.indigo,'metal','y','blade');
  cable(half,[[s*.126,-.474,.497,.034],[s*.273,-.169,.639,.044],[s*.331,.164,.621,.041],[s*.258,.359,.556,.038],[s*.157,.575,.469,.014]],s<0?P.brass:P.nerve,s<0?'alloy':'vein',6);
  for(let j=0;j<3;j++){
    const y=.171-j*.246;
    plate(half,[[s*.223,y-.103,.491,.072,.046],[s*.46,y-.026,.519,.097,.041],[s*.606,y+.072,.39,.066,.029],[s*.869,y+.334,.184,.023,.016]],j===1?P.copper:P.slate,'alloy','y','blade');
  }
  arc(half,[-s*.103,0,.008],'z',.794,.113,.112,P.copper,'alloy',s>0?-.992:PI-.992,2.151,11);
  const thorn=joint(half,'horn'+s,s*.234,.638,.011);
  plate(thorn,[[0,-.137,0,.176,.172],[s*.186,.134,-.036,.189,.213],[s*.317,.374,-.033,.132,.157],[s*.469,.733,.011,.082,.046],[s*.417,1.103,.115,.014,.012]],s>0?P.slate:P.iron,'metal','y','flint');
  plate(thorn,[[s*.067,.097,.18,.091,.093],[s*.218,.257,.197,.114,.084],[s*.367,.541,.134,.078,.076],[s*.412,.899,.119,.026,.041]],s>0?P.ivory:P.lilac,'bone','y','blade');
  cable(thorn,[[s*.239,.089,.091,.051],[s*.448,.386,.011,.042],[s*.532,.696,.027,.063],[s*.439,.998,.124,.011]],P.nerve,'vein',6);
  const tail=joint(half,'pendulum'+s,s*.438,-.389,-.113);
  tail.scale.y=.891;
  coupling(tail,[0,.064,.047],'z',1,.143,P.brass,true);
  for(let j=0;j<2;j++){
    const x=.067+j*.162;
    plate(tail,[[s*(x-.123),.094,-.054,.079,.081],[s*x,-.278,-.119,.126,.069],[s*(x+.029),-.562,-.249,.137,.096],[s*(x-.098),-.874,-.416,.059,.042],[s*(x-.222),-1.159+.189*j,-.416,.013,.021]],j?P.indigo:P.rubber,'metal','y','blade');
    cable(tail,[[s*(x+.063),-.197,-.072,.061],[s*(x+.081),-.544,-.176,.062],[s*(x+.021),-.702,-.281,.049],[s*(x-.143),-.917+.106*j,-.343,.021]],j?P.lilac:P.copper,j?'ice':'alloy');
  }
  // Передние скобы раскрываются наподобие измерительного циркуля.
  const mandible=joint(half,'arm'+s,s*.574,.074,-.028);
  coupling(mandible,[s*.042,.052,.121],'z',1,.211,P.steel,true);
  plate(mandible,[[-s*.057,.007,0,.123,.147],[s*.272,.048,.023,.172,.181],[s*.411,.115,.019,.115,.166],[s*.651,.011,.097,.092,.101]],P.indigo,'metal','x');
  plate(mandible,[[s*.084,.047,.096,.152,.171],[s*.226,.189,.11,.182,.111],[s*.438,.226,.083,.107,.079],[s*.659,.193,.103,.015,.014]],s>0?P.ivory:P.lilac,'bone','x','blade');
  cable(mandible,[[s*.116,-.094,.157,.056],[s*.263,-.112,.108,.064],[s*.421,-.018,.137,.054],[s*.641,-.055,.186,.031]],P.copper,'alloy',6);
  const talon=joint(mandible,'hand'+s,s*.584,.021,.127);
  coupling(talon,[s*.041,-.027,.023],'z',1,.163,P.copper,false);
  pod(talon,[s*.107,-.048,.153],[.096,.137,.106],P.nerve,'vein',9);
  for(const j of sides){
    plate(talon,[[s*.034,j*.066,.017,.061,.08],[s*.206,j*.168,.047,.086,.084],[s*.314,j*.114,.196,.086,.075],[s*.443,j*.012,.322,.031,.042],[s*.468,-j*.193,.451,.007,.01]],j>0?P.slate:P.bone,j>0?'metal':'bone','z','blade');
    cable(talon,[[s*.197,j*.143,.088,.021],[s*.298,j*.093,.233,.041],[s*.396,j*.029,.383,.017]],j<0?P.nerve:P.brass,j<0?'vein':'alloy');
  }
}
function horizon(root){
  const b=joint(root,'body',0,1.98,0);
  singularity(b);astrolabe(b);
  for(const s of sides)horizonValve(b,s);
}
function poseHorizon(r,e,t,m,step,wind,strike,fall,entry,phase,reduce){
  const b=r.body,h=sin(t*2.39),v=cos(t*3.23),a=e.action,jump=e.jump||0;
  const rift=a==='rift',record=a==='record',split=a==='split'||a==='veil',wheel=a==='wheel';
  const portal=ease(1,2,phase),expanse=ease(2,3,phase),weak=aperture(e);
  const flare=sin(entry*PI)*.21,opening=wind*(rift?.287:split?.31:record?.03:.186);
  b.position.y=1.98+.077*h+.116*wind-.111*strike+.918*jump+.143*entry-.441*fall;
  b.rotation.set(-.377+.052*v+.063*m-.129*wind+.177*strike,.088*sin(t*1.61)+.078*m*cos(step),.048*h+.096*strike-.529*fall);
  b.scale.setScalar(1-.453*entry+flare*.356-.227*fall);
  r.eclipse.scale.setScalar(.966+.037*h+.086*portal+.078*expanse+.169*wind+.123*weak-.334*fall);
  r.lens.rotation.set(.138+.236*v+.513*wind,.733*t+.071*h+.97*strike,.273+.351*h+.34*expanse);
  r.lens.scale.setScalar(.851+.093*portal+.176*expanse+(rift?.671:.12)*wind+.258*strike-.791*weak);
  r.rift.scale.setScalar(.005+.995*weak);
  r.rift.position.z=.582+.051*weak;
  r.dial.scale.set(.648+.274*portal+.104*expanse,.898+.054*portal+.021*expanse,.811+.134*expanse);
  r.dial.position.y=.089+.044*portal+.056*expanse+.06*strike;
  r.dial.rotation.set(.089*v+.187*wind+.474*entry,.133*h+.291*portal-.611*expanse,t*.148+.53*wind+.19*strike+.607*entry-.471*fall);
  for(let i=0;i<3;i++){
    const u=TAU*i/3,p=r['quadrant'+i],q=r['index'+i];
    p.rotation.set(.047*sin(t*1.39+i)+.207*expanse,.082*h-(rift?.323:.112)*wind,u+.183*record*wind+.199*strike);
    p.position.z=.081*v+sin(t*2.14+i*2.19)*(.104*portal+.139*expanse);
    q.scale.setScalar(.921-.08*expanse);
    q.rotation.z=.125+.082*h-.624*record*wind-.537*rift*wind+.273*strike;
  }
  for(const s of sides){
    const half=r['half'+s],arm=r['arm'+s],claw=r['hand'+s];
    const spread=.267+.018*h+.194*portal+.159*expanse+.26*weak+opening+.594*entry;
    half.position.set(s*spread,.035*s*v+.189*s*portal-.27*s*expanse,.213-.124*portal+.123*wind-.36*entry);
    half.rotation.set(.074*v+.217*strike,s*(.42*weak+.251*expanse+.114*wind),s*(.038-.142*portal+.209*expanse+.287*wind+.436*fall));
    r['horn'+s].rotation.z=s*(-.094-.164*portal-.412*expanse-.281*wind+.526*entry);
    r['pendulum'+s].rotation.set(-.115+.153*h-.086*m-.261*wind,.076*v,s*(.034*h+.201*portal+.31*expanse+.181*wind));
    arm.rotation.set(-.066+.21*h-.434*wind+.39*strike,
      s*(-.237-.251*m-.471*wind+.116*expanse),s*(-1.141+.061*v+.493*portal+.754*expanse+(wheel?.409:.183)*wind-.446*strike+.573*entry));
    claw.rotation.set(.159*h-.611*wind+.43*strike,s*(-.271+.14*v-.657*wind),s*(.224+.119*h+.531*portal-.701*expanse-.39*entry));
  }
}

export const bossMeshes={sentinel,mother,remnant,heart,horizon};
export const bossPoses={sentinel:poseSentinel,mother:poseMother,remnant:poseRemnant,heart:poseHeart,horizon:poseHorizon};
