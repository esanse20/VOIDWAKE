import {darkMesh,darkPose,crest9} from './darkMorph9.js'
import {flinchAt} from './contact.js'
import * as T from '../vendor/three.module.min.js';
import {organs,muscle} from './faunaOrgans.js';
import {beastMeshes,poseBeast} from './beastModels.js';
import {crowns,deploy} from './faunaCores.js';
import {bossMeshes,bossPoses,aperture} from './bossModels.js';
import {forms} from '../data/beasts.js';
import {makeEnemy} from './ai.js';
import {joint,sides,TAU,batchFauna,bindClone,rigidPart,skin,P,plate,arc,cable,barrel,focusMobHero as sightline} from './faunaSurface.js';
import {ease,clamp01,legPhase} from './faunaGait.js';

const {sin,cos,min,max,PI}=Math;
const cache=new Map(),rigs=new WeakMap(),mutations=new Map();
const longRelease=new Set(['slam','presses','wheel','petals','leap','coast','rift']);
const recovery=e=>e.boss&&longRelease.has(e.action)?.62:.36;

// Одна из семи независимых конструкций, по названиям из intents.
// Они закреплены на корпусе. У обычных видов вторую сетку не рисуем.
const collars={
  hound:[.25,-.183,.91],orb:[.148,-.038,.97],suit:[.27,-.11,.94],shell:[.42,-.01,1.37],
  spider:[.25,-.15,1.02],leaper:[.17,-.121,1.01],mirror:[.018,-.095,.92],
  hive:[.57,0,1.2],warden:[.133,0,.91],morph:[.329,-.095,1.12],cutter:[.291,-.129,1.03],
  mortar:[.457,-.192,1.17],coil:[.191,0,1.04],shade:[.247,-.039,.98],scribe:[.047,-.034,.94],maw:[.213,-.154,1.17]
};
// Посадочное место определяется профилем спины. У плоского ската
// броня проходит над крылом, у Покровителя корона не закрывает ядро.
const collarLift={
  hound:[.018,.031,.013,.046],orb:[.186,.099,.063,.071],
  suit:[.123,.111,.038,.113],shell:[.052,.074,.047,.085],
  spider:[.096,.09,.078,.084],leaper:[.072,.043,.073,.043],
  mirror:[.107,.12,.143,.061],hive:[.241,.207,.148,.166],
  warden:[.261,.219,.184,.146],morph:[.172,.092,.057,.118],
  cutter:[.091,.122,.091,.057],mortar:[.067,.109,.106,.064],
  coil:[.181,.133,.117,.086],shade:[.163,.111,.036,.018],
  scribe:[.206,.151,.208,.088],maw:[.13,.098,.165,.067]
};
for(const d of Object.values(forms))if(d.dark){
  collars[d.id]=crest9(d.id);
  collarLift[d.id]=[.048,.088,.071,.085];
}
function mutation(id){
  if(mutations.has(id))return mutations.get(id);
  const g=joint(null,'накладка');
  if(id===1){
    // Корона перед круговым залпом поднимает семь эмиттеров.
    arc(g,[0,.089,0],'y',.421,.043,.063,P.brass,'alloy',0,TAU,14);
    for(let i=0;i<7;i++){
      const a=i*TAU/7,x=sin(a),z=cos(a);
      plate(g,[[x*.36,.04,z*.36,.087,.084],[x*.471,.203,z*.471,.101,.084],[x*.55,.413,z*.55,.059,.046],[x*.578,.554,z*.578,.014,.017]],i%2?P.copper:P.brass,'alloy','y','fin');
      cable(g,[[x*.482,.163,z*.482,.047],[x*.561,.384,z*.561,.051],[x*.597,.491,z*.597,.023]],P.amber,'lamp',5);
    }
  }else if(id===2){
    // След отслаивается двумя парами асимметричных лент.
    for(const s of sides)for(let i=0;i<2;i++){
      const y=.041+i*.186,l=.948+.179*i;
      barrel(g,[s*.354,y+.063,-.015],'x',.096,.178,P.copper,'alloy',7);
      plate(g,[[s*.239,y,.147,.079,.063],[s*.469,y+.085,-.128,.142,.131],[s*.603,y+.153,-.426,.126,.118],[s*.694,y+.162,-.741,.074,.092],[s*.61,y+.314,-l,.014,.026]],i?P.brass:P.ruby,'enamel','z','blade');
      cable(g,[[s*.491,y+.163,-.181,.036],[s*.662,y+.249,-.449,.061],[s*.704,y+.24,-.726,.052],[s*.617,y+.332,-l,.024]],P.nerve,'lamp',5);
    }
  }else if(id===3){
    // Панцирь окружает основной силуэт дополнительным поясом накладок.
    for(const s of sides){
      plate(g,[[s*.127,.311,-.314,.064,.037],[s*.243,.339,-.179,.139,.076],[s*.284,.316,.171,.128,.07],[s*.223,.262,.275,.073,.044]],P.copper,'alloy','z','flint');
      cable(g,[[s*.157,.334,-.259,.018],[s*.263,.417,-.128,.038],[s*.279,.396,.13,.039],[s*.241,.308,.229,.018]],P.lilac,'lamp',6);
    }
    for(const s of sides)for(let i=-1;i<=1;i++){
      const z=i*.235,x=(.536-.071*i*i)*s;
      plate(g,[[x*.81,-.315,z,.063,.071],[x,-.178,z,.114,.163],[x,.113,z,.141,.182],[x*.81,.293,z-.096,.142,.118],[x*.62,.369,z-.119,.099,.071]],i?P.brass:P.ivory,'alloy','y','bone');
      cable(g,[[x*1.155,-.15,z,.026],[x*1.246,.039,z,.038],[x*1.082,.257,z-.062,.033],[x*.825,.355,z-.119,.021]],P.lilac,'lamp',5);
    }
  }else if(id===5){
    // Призма. Две огранённые колонки подсвечивают края свободного прохода.
    for(const s of sides){
      const x=s*.48;
      plate(g,[[x*.62,.032,-.18,.112,.103],[x,.25,-.144,.156,.13],[x,.54,-.027,.121,.093],[x,.72,.041,.013,.01]],P.brass,'alloy','y','flint');
      cable(g,[[x,.165,-.03,.04],[x,.391,.024,.062],[x,.565,.099,.046]],P.amber,'lamp',6);
      plate(g,[[x*1.14,.176,-.081,.061,.067],[x*1.37,.362,-.06,.092,.093],[x*1.39,.591,.026,.008,.01]],P.copper,'alloy','y','blade');
    }
  }else if(id===6){
    // Скользящий. Три трубки указывают направление бокового манёвра.
    for(let i=0;i<3;i++){
      const z=-.21+i*.215;
      plate(g,[[0,.054,z,.072,.089],[.372,.27,z,.096,.084],[.661,.32,z-.043,.063,.072],[.904,.31,z-.079,.011,.014]],P.brass,'alloy','x','fin');
      cable(g,[[-.267,.134,z,.031],[.198,.25,z,.044],[.585,.392,z-.035,.043],[.771,.394,z-.061,.036]],P.nerve,'lamp',6);
    }
    barrel(g,[-.216,.137,0],'z',.126,.537,P.copper,'alloy',7);
  }else if(id===7){
    // Смычка. Замкнутый контур перед передачей разряда.
    arc(g,[0,.314,.03],'z',.383,.062,.109,P.copper,'alloy',0,TAU,14);
    arc(g,[0,.314,.092],'z',.332,.029,.054,P.lilac,'lamp',0,TAU,14);
    for(const s of sides)barrel(g,[s*.394,.321,.061],'z',.113,.22,P.brass,'alloy',8);
  }else{
    // Клещи направлены навстречу друг другу, как и их парные лучи.
    for(const s of sides){
      barrel(g,[s*.434,.079,-.181],'z',.134,.264,P.rust,'alloy',8);
      plate(g,[[s*.234,-.107,-.216,.164,.135],[s*.449,.092,-.198,.161,.132],[s*.616,.368,-.164,.111,.094],[s*.581,.597,-.036,.077,.089],[s*.339,.762,.084,.013,.012]],P.brass,'alloy','y','blade');
      cable(g,[[s*.544,.081,-.114,.062],[s*.661,.356,-.092,.047],[s*.557,.612,.046,.054],[s*.348,.736,.104,.019]],P.scarlet,'lamp',6);
      plate(g,[[s*.398,-.039,-.093,.138,.136],[s*.586,.073,.017,.127,.066],[s*.667,.263,.093,.027,.014]],P.ruby,'enamel','y','blade');
    }
  }
  // A brass or ceramic satellite on each elite implant stays legible
  // from above, even against matching colours on the host's shell.
  if(id===1){
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      barrel(g,[.56*sin(a),.434,.56*cos(a)],'y',.057,.087,P.hot,'beacon',6);
    }
  }else if(id===6){
    for(let i=0;i<3;i++){
      const z=-.21+i*.215;
      plate(g,[[.673,.303,z-.081,.074,.044],[.796,.439,z-.089,.068,.084],[.977,.56,z-.114,.037,.023]],P.hot,'beacon','x','fin');
    }
  }else for(const s of sides){
    if(id===2){
      plate(g,[[.553*s,.292,-.411,.063,.071],[.811*s,.37,-.69,.13,.083],[.953*s,.523,-.861,.108,.051],[1.003*s,.742,-.993,.014,.028]],P.hot,'amber','z','blade');
      cable(g,[[s*.635,.343,-.418,.043],[s*.901,.439,-.727,.036],[s*1.006,.751,-.991,.012]],P.nerve,'beacon',5);
    }else if(id===3){
      arc(g,[s*.554,.036,-.018],'x',.218,.039,.037,P.iron,'metal',.172,TAU-.291,9);
      barrel(g,[s*.635,.036,-.018],'x',.108,.088,P.lilac,'beacon',8);
    }else if(id===4){
      plate(g,[[s*.551,.12,-.042,.059,.087],[s*.719,.261,.067,.137,.113],[s*.873,.349,.134,.072,.126],[s*.923,.513,.291,.016,.027]],P.hot,'amber','y','blade');
      barrel(g,[s*.691,.248,.17],'z',.069,.113,P.scarlet,'beacon',7);
    }else if(id===5){
      arc(g,[s*.5,.436,.067],'z',.196,.047,.056,P.ivory,'prism',-.186,TAU-.672,9);
      barrel(g,[s*.5,.436,.124],'z',.081,.11,P.hot,'beacon',6);
    }else if(id===7){
      plate(g,[[s*.286,.304,.167,.081,.083],[s*.421,.409,.101,.153,.089],[s*.513,.632,-.017,.09,.078],[s*.48,.823,-.113,.016,.019]],P.brass,'alloy','y','flint');
      barrel(g,[s*.381,.321,.166],'z',.088,.111,P.hot,'beacon',7);
    }
  }
  // Гибкая подошва врастает в корпус под рогами и боковыми накладками.
  if(id>1)for(const s of sides){
    const high=id===3?.167:.052;
    cable(g,[[s*.069,-.143,-.059,.072],[s*.21,-.066,-.071,.106],[s*.381,high,-.054,.102],[s*.479,high+.04,-.088,.071]],P.rubber,'rubber',7);
    barrel(g,[s*.377,high,-.063],'x',.107,.11,P.copper,'alloy',7);
  }
  const geo=rigidPart(g);mutations.set(id,geo);
  return geo;
}
function build(type){
  const d=forms[type];
  if(!d)throw Error('Неизвестный организм '+type);
  const root=joint(null,type),axis=joint(root,'axis');
  if(d.boss){
    bossMeshes[type](axis);
    crowns[type](axis);
  }
  else{
    if(d.dark)darkMesh(axis,d);
    else{
      beastMeshes[type](axis);
      organs[type](axis,axis.getObjectByName('body'));
    }
    const [y,z]=collars[type];
    const crest=joint(axis.getObjectByName('body'),'crest',0,y,z);
    const mesh=new T.Mesh(mutation(1),skin('elite'));
    mesh.name='мутация';mesh.castShadow=true;mesh.matrixAutoUpdate=false;
    crest.add(mesh);crest.visible=false;
  }
  return batchFauna(root,d.boss);
}
export function modelReady(type){return cache.has(type)}
export function prepareMob(type){
  if(!cache.has(type))cache.set(type,build(type));
  return cache.get(type);
}
export function makeMob(type){
  const g=prepareMob(type).clone(),rig={};
  g.traverse(n=>{
    if(n.isGroup)rig[n.name]=n;
    if(n.isSkinnedMesh)rig.skin=n;
  });
  if(rig.skin)bindClone(rig.skin,rig);
  rigs.set(g,rig);
  return g;
}

function treatment(e,t,wind,hit,death,reduce){
  if(death>.21)return 'wither';
  if(death>0)return reduce?'bruise':'breach';
  const ice=e.frozen>t||e.crack>t||e.slow>0||wind>.42&&(e.action==='freeze'||e.action==='frost');
  if(hit>.58&&!reduce)return ice?'coldHit':'hit';
  if(hit>.17)return ice?'coldBruise':'bruise';
  if(ice)return 'cold';
  if(e.stun>0)return 'stun';
  if(e.weak>0)return 'weak';
  if(e.protected>0)return 'guard';
  if(e.burn>0)return 'burn';
  if(e.poison>0)return 'poison';
  if(wind>.56)return 'hot';
  return 'rest';
}
// Разлетаются настоящие элементы модели. Меняем только личные матрицы
// конкретного скелета. В самом конце враг исчезает по таймеру из sim.
function scatter(r,e,fall,reduce){
  if(!fall&&!r.broken)return;
  r.broken=fall>0;
  const {bones,boneInverses}=r.skin.skeleton;
  const spread=e.type==='horizon'?-.41:e.boss?.74:.39;
  const force=ease(.12,.76,fall)*(reduce?.39:1),travel=sin(fall*PI);
  for(let i=0;i<bones.length;i++){
    const m=boneInverses[i];
    if(!fall||bones[i].name==='body'){m.identity();continue}
    const a=2.39996*i,d=spread*force*(.74+.11*(i%4));
    m.makeRotationZ(sin(a+.52)*force*1.39);
    m.setPosition(cos(a)*d,d*.45*travel,sin(a)*d);
  }
}
function decorate(r,e,t,wind,strike,death){
  const crest=r.crest;
  crest.visible=!!e.elite&&death<.77;
  if(!crest.visible)return;
  const id=e.variant||1,p=collars[e.type],h=.034*sin(3*t);
  const guard=id===3&&e.protected>0?ease(0,.24,e.protected):0;
  const span=id===4?1+.141*wind-.111*strike:id===2?.949+.064*wind:id===3?.965-.055*guard:1;
  crest.children[0].geometry=mutation(id);
  crest.children[0].material=skin(guard>0?'eliteGuard':'elite');
  const tilt=id===2?.113*sin(t*3)-wind*.21:id===4?.224*wind-.169*strike:id===7?-.311*wind:0;
  const yaw=id===1?t*.413+.336*wind:id===5?.329*wind-.238*strike:id===6?(e.side||1)*(.106+.382*wind):0;
  crest.rotation.set(tilt,yaw,id===6?.292*strike:0);
  crest.position.y=p[0]+collarLift[e.type][id>4?3:id-1]+h+.049*wind-.049*guard;
  crest.scale.set(p[2]*span,.858+.244*wind+.063*(id===4)+.153*guard,p[2]*(id===2?.841+.076*wind:1));
}
export function animateMob(group,e,dt,t,reduce=false,light=1){
  const r=rigs.get(group),x=r.axis,boss=!!forms[e.type].boss;
  r.dt=dt;
  const frozen=e.frozen>t&&e.stun>0,step=e.stride||0;
  const m=frozen||e.stun?0:e.motion||0,hit=clamp01((e.flash||0)*6.45);
  const kick=clamp01((e.kick||0)/.2),death=clamp01((e.death||0)/.55);
  const phase=e.phaseTime==null?e.phase||1:e.phase-1+ease(0,1.08,e.age-e.phaseTime);
  const age=e.age??2,entry=reduce||e.watch||e.settled!=null?0:1-ease(.025,boss?1.22:.26,age);
  // Один откат на удар. У боссов встречаются два окна восстановления.
  const length=recovery(e),elapsed=length-(e.recover||0);
  const strike=e.recover?ease(.001,.087,elapsed)*(1-ease(.087,length,elapsed)):0;
  const wind=e.wind?ease(0,1,1-e.wind/(e.windMax||forms[e.type].delay)):
    e.recover&&e.cycle>0?1-ease(0,.097,elapsed):0;
  const size=(e.elite?1.17:1)*(1-ease(.385,1,death));
  x.scale.setScalar(size);
  const flinch=(reduce?.41:1)*(boss?.36:1);
  x.rotation.set(death*(boss?.144:.38),0,death*(boss?.092:.287));
  r.body.rotation.set(0,0,0);
  x.position.set(0,0,e.type==='hive'?0:-flinch*(hit*.024+kick*.041));
  if(r.skin){
    r.skin.boundingBox=null;
    r.skin.material=skin(treatment(e,t,wind,hit*light,death,reduce));
    scatter(r,e,death,reduce);
  }
  // Заморозка останавливает движение обычного противника. У боссов
  // это лишь уязвимость, поэтому замах и прыжок продолжают идти по AI.
  const held=frozen?(e.thaw?e.frozen-.7:age):
    !boss&&e.thaw>t?t-.7*(1-ease(0,.82,t-e.frozen)):t;
  const clock=held+.072*step+(e.side<0?.31:0),stride=legPhase(e,step);
  if(boss){
    bossPoses[e.type](r,e,clock,m,stride,wind,strike,death,entry,phase,reduce);
    deploy[e.type](r,e,clock,wind,strike,phase,aperture(e));
  }
  else{
    decorate(r,e,clock,wind,strike,death);
    if(forms[e.type].dark)darkPose(r,e,clock,m,stride,wind,strike,death,entry)
    else{
      poseBeast(r,e,clock,m,stride,wind,strike,death,entry);
      muscle[e.type](r,e,clock,wind,strike);
    }
  }
  // Реакция проходит через корпус. Лапы сохраняют опору на настиле.
  const torso=r.stalk||r.body;
  if(hit||kick)torso.rotation.x-=flinch*(hit*.117+kick*.169);
  const bend=flinchAt(e,t)*flinch*(1-death)*(e.wind?.37:1);
  if(bend){
    const from=e.struck.a-(e.a||0)
    torso.rotation.z-=Math.sin(from)*bend*.18
    torso.rotation.x+=Math.cos(from)*bend*.156
  }
  if(e.stun>0&&!frozen)torso.rotation.z+=.063*sin(t*17)*flinch;
}
// Локальный просмотрщик задаёт только позу. Оригинальный противник и
// симуляция никогда не передаются в этот конструктор иллюстраций.
export const mobClips=[
  {id:'idle',name:'Покой'},{id:'move',name:'Движение'},{id:'enter',name:'Появление'},
  {id:'attack',name:'Атака'},{id:'weak',name:'Уязвимость'},{id:'hit',name:'Попадание'},
  {id:'stun',name:'Оглушение'},{id:'freeze',name:'Заморозка'},{id:'burn',name:'Горение'},
  {id:'poison',name:'Отравление'},{id:'shield',name:'Защита'},{id:'death',name:'Распад'}
];
export function previewMobState(type,clip,seconds,options={}){
  const d=forms[type],e=makeEnemy(type,0,0,1,!!options.elite);
  const phase=min(3,max(1,Math.floor(options.phase||1)));
  const t=max(0,seconds),age=t+3;
  e.age=age;e.phase=d.boss?phase:type==='morph'&&phase>1?2:1;
  e.variant=e.elite?min(7,max(1,Math.floor(options.variant||1))):0;
  if(type==='morph')e.molt=phase>=2;
  if(type==='scribe'&&clip==='attack'){
    const n=min(6,1+Math.floor(t/.42));
    for(let i=0;i<n;i++)e.memory.push({x:i-2.5,z:2});
  }
  switch(clip){
    case 'enter':e.age=t%(d.boss?2.36:1.55);break;
    case 'phase':{
      if(d.boss){
        const transition=t%2.46;
        e.phase=max(2,phase);e.phaseTime=e.age-transition;
        e.weak=max(0,1.08-transition);
      }
      break;
    }
    case 'move':
      e.motion=1;e.stride=t*d.speed*(e.molt?1.83:1)*(d.boss?2.45:4.2);break;
    case 'attack':{
      const cycle=d.delay+.99,u=t%cycle;
      e.cycle=Math.floor(t/cycle);
      if(d.boss){
        const moves=d.patterns[phase-1];
        e.action=moves.includes(options.action)?options.action:moves[e.cycle%moves.length];
      }
      if(u<d.delay){
        e.windMax=d.delay;e.wind=d.delay-u;
        if(type==='leaper'||e.action==='leap')e.jump=sin(PI*clamp01((u/d.delay-.2)/.8));
        if(type==='shade')e.warp={x:2.86,z:0};
      }else{
        e.cycle++;e.recover=max(0,recovery(e)-(u-d.delay));
        if(type==='shell')e.weak=2.04-(u-d.delay);
        if(e.boss&&longRelease.has(e.action))e.weak=1.84-(u-d.delay);
        if(e.elite&&e.variant===3)e.protected=1.21-(u-d.delay);
      }
      break;
    }
    case 'hit':e.flash=max(0,.155-t%1.12);e.kick=max(0,.2-t%1.12);break;
    case 'weak':e.weak=1;break;
    case 'stun':e.stun=1;break;
    case 'freeze':e.age=3;e.frozen=t+1;e.stun=1;break;
    case 'shield':e.protected=1;break;
    case 'burn':e.burn=1;break;
    case 'poison':e.poison=1;break;
    case 'death':e.death=clamp01((t%1.72-.43)/.55)*.55;break;
  }
  return e;
}

// Высота подписи над экранным силуэтом. Высоты в метрах недостаточно:
// в изометрии дальнее крыло, гребень или хвост оказываются выше головы.
// Сначала дешёвая проверка границы шарнира. Если узел может выступать
// выше остальных, проверяем реальные вершины без дублей на стыках.
const worldToClip=new T.Matrix4(),localToClip=new T.Matrix4();
// Шкалы раскладываются от низа экрана вверх независимо от очереди врагов.
// Привязка к экземпляру не даёт следующей модели в пуле унаследовать сдвиг.
const barOffsets=new WeakMap(),placed=[],pending=[];
function barState(e){
 let row=barOffsets.get(e);
 if(!row){row={};barOffsets.set(e,row)}
 return row;
}
let frame=0,battleCamera;
export function focusMobHero(hero,camera){
  sightline(hero,camera);
  frame+=battleCamera===camera?1:2;
  battleCamera=camera;placed.length=0;pending.length=0;
}
function laneCost(y,offset,previous,ceiling){
  offset=min(ceiling,max(-.0046,offset));
  let cost=.65*Math.abs(offset)+1.2*Math.abs(previous-offset);
  for(let i=0;i<placed.length;i++){
    const b=placed[i];
    if(b.cross>0)cost+=13*b.cross*max(0,b.gap-Math.abs(y+offset-b.y));
  }
  return cost;
}
function stackBars(row,dt,x,y,width,height){
  if(row.frame===frame)return row.offset;
  const recent=row.frame===frame-1,previous=recent?row.offset:0;
  const ceiling=min(.0444,height*3.35);
  for(let i=0;i<placed.length;i++){
    const b=placed[i];
    b.cross=clamp01(((width+b.width)*.51-Math.abs(x-b.x))/(width*.15));
    b.gap=.695*(height+b.height);
  }
  let goal=0,best=laneCost(y,0,previous,ceiling);
  for(let i=0;i<placed.length;i++){
    const b=placed[i];
    if(!b.cross)continue;
    for(const s of sides){
      const offset=b.y+s*b.gap-y,cost=laneCost(y,offset,previous,ceiling);
      if(cost<best){best=cost;goal=min(ceiling,max(-.0046,offset))}
    }
  }
  // При притяжении дистанция между врагами быстро меняется. Ограничены
  // подъём и ускорение подписи. На высоте 900 пикселей это максимум
  // 20 пикселей над естественным положением, на 2 пикселя ниже него.
  let current=recent?previous:goal,velocity=recent?row.velocity:0;
  const steps=min(6,max(1,Math.round((dt||1/60)*60)));
  for(let i=0;i<steps;i++){
    const delta=goal-current,desired=.44*delta+.14*velocity;
    const v=min(velocity+.00342,.0084,max(velocity-.00342,-.0084,desired));
    const next=Math.abs(delta)<.00073&&Math.abs(velocity)<.0008?goal:min(ceiling,max(-.0046,current+v));
    velocity=next-current;current=next;
  }
  row.frame=frame;row.offset=current;row.velocity=velocity;
  row.x=x;row.y=y+current;row.width=width;row.height=height;
  placed.push(row);
  return current;
}
function top({bounds,points},node,limit){
  const a=localToClip.multiplyMatrices(worldToClip,node.matrixWorld).elements;
  if(Number.isFinite(limit)){
    const x=a[1]-limit*a[3],y=a[5]-limit*a[7],z=a[9]-limit*a[11];
    const l=bounds.min,h=bounds.max;
    if(x*(x>0?h.x:l.x)+y*(y>0?h.y:l.y)+z*(z>0?h.z:l.z)+a[13]<=limit*a[15])return limit;
  }
  for(let i=0;i<points.length;i+=3){
    const x=points[i],y=points[i+1],z=points[i+2];
    const den=x*a[3]+y*a[7]+z*a[11]+a[15];
    const num=x*a[1]+y*a[5]+z*a[9]+a[13];
    if(den>.01&&num>limit*den)limit=num/den;
  }
  return limit;
}
export function mobBarHeight(e,group,cam,back,front){
  const rig=rigs.get(group),mesh=rig?.skin;
  if(!mesh||!cam)return 1.21+e.r*1.26+(e.jump||0)*1.27;
  group.updateMatrixWorld(true);
  worldToClip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const a=worldToClip.elements,{x,y,z}=group.position;
  let height=-Infinity;
  const {bones}=mesh.skeleton,{support}=mesh.geometry.userData;
  for(let i=0;i<bones.length;i++)height=top(support[i],bones[i],height);
  if(rig.crest?.visible){
    const c=rig.crest.children[0];
    height=top(c.geometry.userData.support[0],c,height);
  }
  const up=x*a[1]+y*a[5]+z*a[9]+a[13],depth=x*a[3]+y*a[7]+z*a[11]+a[15];
  if(!Number.isFinite(height)||depth<=0)return 1.21+e.r*1.26;
  height+=.018;
  if(cam===battleCamera){
    const h=(height*depth-up)/(a[5]-height*a[7]),d=depth+h*a[7];
    const center=(x*a[0]+(y+h)*a[4]+z*a[8]+a[12])/d;
    const p=cam.projectionMatrix.elements;
    if(d>.01&&Math.abs(center)<1.17&&Math.abs(height)<1.14){
      const row=barState(e);
      if(back){
        // Keep projected support coordinates. The second pass needs no
        // repeated vertex/bone traversal and never sorts the enemy array.
        row.base=height;row.depth=depth;row.up=up;row.floor=y;
        row.center=center;row.w=p[0]/d;row.h=.096*p[5]/d;row.dt=rig.dt;
        row.back=back;row.front=front;row.ay=a[5];row.aw=a[7];
        row.priority=height+(row.frame===frame-1?.28*row.offset:0);
        pending.push(row);
      }else height+=stackBars(row,rig.dt,center,height,p[0]/d,.096*p[5]/d);
    }
  }
  return max(.98,min(5.61,(height*depth-up)/(a[5]-height*a[7])));
}

// Reconcile the small residual collisions left by eased movement. Both
// neighbours share the correction within their existing velocity envelopes.
function separateBars(){
  const n=placed.length;
  for(let pass=0;pass<n;pass++){
    let changed=false;
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      const a=placed[i],b=placed[j];
      if(Math.abs(a.x-b.x)>(a.width+b.width)*.52+.004)continue;
      const gap=(a.height+b.height)*.543;
      if(Math.abs(a.y-b.y)>=gap-1e-7)continue;
      const up=a.base+a.high-(b.base+b.low),down=b.base+b.high-(a.base+a.low);
      const above=up>=gap&&down>=gap?a.base>b.base:up>down;
      const top=above?a:b,bottom=above?b:a;
      const total=gap-(top.y-bottom.y);
      const rise=min(top.high-top.offset,max(.81*total,total-bottom.offset+bottom.low));
      const fall=min(bottom.offset-bottom.low,total-rise);
      if(rise+fall<=1e-7)continue;
      top.offset+=rise;bottom.offset-=fall;
      top.y=top.base+top.offset;bottom.y=bottom.base+bottom.offset;
      changed=true;
    }
    if(!changed)break;
  }
}
// During a fast crossing the available vertical displacement can be less
// than one bar thickness. Shift both planes along the camera's right vector.
function slideBars(){
  const n=placed.length;
  for(let pass=0;pass<n;pass++){
    let changed=false;
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      const a=placed[i],b=placed[j];
      const dy=Math.abs(a.y-b.y),gap=(a.height+b.height)*.506;
      const edge=dy>=gap;
      if(edge&&(pass>0||dy>1.73*gap||Math.abs(a.lastY-b.lastY)<=dy+.006))continue;
      const projection=Math.abs(a.x-b.x)<(a.width+b.width)*.16;
      const l=(projection?a.future<=b.future:a.x<=b.x)?a:b,r=l===a?b:a;
      const need=((a.width+b.width)*.512-(r.x-l.x))*(edge?.31:1);
      if(need<=1e-7)continue;
      const left=min((.55+l.slide)*l.width,max(need*.5,need-(.55-r.slide)*r.width));
      const right=min((.55-r.slide)*r.width,need-left);
      if(left+right<=1e-7)continue;
      l.x-=left;l.slide-=left/l.width;
      r.x+=right;r.slide+=right/r.width;
      changed=true;
    }
    if(!changed)break;
  }
}
const lowerFirst=(a,b)=>a.priority-b.priority;
export function alignMobBars(){
  if(!pending.length)return placed;
  if(pending.length>1)pending.sort(lowerFirst);
  for(const row of pending){
    const recent=row.frame===frame-1,previous=recent?row.offset:0;
    const step=.0084*min(6,max(1,Math.round((row.dt||1/60)*60)));
    row.slide=recent?Math.sign(row.slide||0)*max(0,Math.abs(row.slide||0)-.056):0;
    row.lastY=recent?row.y:row.base;
    row.future=row.center+(recent&&Number.isFinite(row.prevCenter)?1.9*(row.center-row.prevCenter):0);
    row.prevCenter=row.center;
    row.low=recent?max(-.0046,previous-step):-.0046;
    row.high=recent?min(.0444,previous+step):.0444;
    stackBars(row,row.dt,row.center,row.base,row.w,row.h);
  }
  separateBars();
  for(const row of pending){
    const y=row.y,h=(y*row.depth-row.up)/(row.ay-y*row.aw);
    const actual=max(.98,min(5.61,h)),p=battleCamera.projectionMatrix.elements;
    row.front.position.y=row.back.position.y=row.floor+actual;
    const depth=row.depth+actual*row.aw;
    row.width=p[0]/depth;row.height=.096*p[5]/depth;
    row.x=row.center*row.width/row.w+row.slide*row.width;
    row.y=(row.up+actual*row.ay)/depth;
  }
  slideBars();
  for(const row of pending){
    if(row.slide){
      const m=battleCamera.matrixWorld.elements,dx=row.slide*m[0],dz=row.slide*m[2];
      row.front.position.x+=dx;row.front.position.z+=dz;
      row.back.position.x+=dx;row.back.position.z+=dz;
    }
    row.front=row.back=null;
  }
  pending.length=0;
  return placed;
}
