import {guardian9,windDark,darkRelease,accent9} from './patrol9.js'
import {sequence8} from './pressure8.js'
import {stageCounter,readCounter} from './vigil.js'
import {steerPost,keepSpace,readyToCast,attackPoint,chase8} from './formation7.js'
import {present} from './compartments.js'
import {pattern,launchPattern} from './intents.js'
import {trialMove,trialWind,trialRelease,trialStride,clearTrial} from './threatsBoss.js'
import {mutationWind,mutationRelease,readyThreat,squadWind,threatTarget} from './threats.js'
import {forms} from '../data/beasts.js';
const {sin,cos,hypot,atan2,PI,min,max,round}=Math;
const angle=(e,p)=>atan2(p.x-e.x,p.z-e.z),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const turn=(a,b)=>atan2(sin(b-a),cos(b-a)),clamp=(v,l,h)=>max(l,min(v,h));
const point=(p,a,r)=>({x:p.x+sin(a)*r,z:p.z+cos(a)*r});
const onFloor=(s,x,z,pad=.5)=>s.world?{x,z}:({x:clamp(x,-s.w+pad,s.w-pad),z:clamp(z,-s.h+pad,s.h-pad)});
const safe=(s,q,r)=>s.world?!s.blocked(q,r):Math.abs(q.x)<=s.w-r&&Math.abs(q.z)<=s.h-r&&!s.obstacles.some(o=>dist(o,q)<r+o.r);
export function makeEnemy(type,x,z,scale=1,elite=false){
  const d=forms[type],boss=!!d.boss;
  elite=!!elite&&!boss;
  const hp=round(d.hp*scale*(elite?1.65:1));
  return {type,name:d.name,x,z,a:0,hp,max:hp,r:d.r*(elite?1.17:1),speed:d.speed*(elite?1.1:1),
    elite,boss,phase:1,stun:0,flash:0,slow:0,age:0,weak:0,protected:0,cd:boss?1.65:.75,
    wind:0,recover:0,motion:0,stride:0,cycle:0,side:1,dmg:round(d.dmg*(elite?1.21:1)),
    variant:0,jump:0,memory:[],record:0,leap:null,warp:null,lunge:0};
}
// Переход через стену возможен только для бесплотной Тени и прыгуна.
function pathFree(s,e,p){
  if(s.lineOfSight)return s.lineOfSight(e,p,.09);
  const x=p.x-e.x,z=p.z-e.z;
  return !s.obstacles.some(o=>{
    const f=clamp(((o.x-e.x)*x+(o.z-e.z)*z)/(x*x+z*z||1),0,1);
    return hypot(o.x-e.x-x*f,o.z-e.z-z*f)<o.r+.09;
  });
}
function launch(s,e,p,r,mark){
  const q=onFloor(s,p.x,p.z,e.r);
  if(!safe(s,q,e.r)){
    for(let i=0;i<8;i++){
      const v=point(q,i*PI/4,1.52);
      if(safe(s,v,e.r)){Object.assign(q,v);break}
    }
  }
  if(!safe(s,q,e.r)){q.x=e.x;q.z=e.z}
  e.leap={x:e.x,z:e.z,q};
  mark('circle',{...q,r});
}
function airborne(s,e){
  if(!e.leap)return;
  const l=e.leap,u=clamp((1-e.wind/e.windMax-.2)/.8,0,1);
  e.jump=sin(u*PI);
  const x=l.x+(l.q.x-l.x)*u,z=l.z+(l.q.z-l.z)*u;
  // Коллизии остаются у родительского цикла даже на дуге прыжка.
  s.move(e,x-e.x,z-e.z);
  if(!e.wind){e.leap=null;e.jump=0}
}
function summon(s,e,type,a,r){
  for(let i=0;i<9;i++){
    const q=point(e,a+i*1.86,r+(i>4?1.66:0));
    if(safe(s,q,forms[type].r+.05)&&dist(q,s.p)>2.35&&pathFree(s,e,q)&&s.enemies.every(n=>n===e||dist(n,q)>n.r+.5)){
      s.spawn(type,q.x,q.z);return;
    }
  }
}
function remember(e,p,dt){
  e.record-=dt;
  if(e.record<=0){
    e.record=.42;e.memory.push({x:p.x,z:p.z});
    if(e.memory.length>6)e.memory.shift();
  }
}
function shadows(e,p,mark){
  const trail=[{x:p.x,z:p.z}];
  for(let i=e.memory.length-1;i>=0;i--){
    if(trail.every(q=>dist(q,e.memory[i])>1.56))trail.push(e.memory[i]);
  }
  for(const [i,q] of trail.entries())mark('circle',{...q,r:e.boss?1.5:1.04,delay:e.windMax+.123*i});
}
function rush(e,p,mark,len,width){
  const r=min(len,dist(e,p)+.86);
  e.lunge=r;mark('line',{r,width});
}
function bossWind(s,e,p,d,mark){
  const order=e.trial?trialMove(e,d):sequence8(s,e,d),move=order[e.cycle%order.length],a=e.a;
  e.action=move==='cleave'&&dist(e,p)>3.8?'beam':move;
  if(e.trial&&trialWind(s,e,p,mark))return;
  if(s.dark9&&guardian9(e,p,mark))return;
  switch(e.action){
    case 'cleave':mark('cone',{r:4.15,arc:2.56});break;
    case 'beam':mark('line',{width:1.55});break;
    case 'presses':{
      // The centre fires first. Move back into its empty lane before the sides close.
      mark('line',{width:1.75,r:23});
      for(const sign of [-1,1])mark('line',{...point(e,a+PI*.5,sign*2.08),r:23,width:2.33,delay:d.delay+.58,color:0xff7c35});
      break;
    }
    case 'split':for(const u of [-.54,0,.54])mark('line',{width:.98,a:a+u});break;
    case 'wheel':for(let i=0;i<4;i++)mark('line',{width:1.1,a:a+i*PI*.5});break;
    case 'slam':mark('ring',{r:4.05,width:2.55});break;
    case 'bloom':
      mark('circle',{x:p.x,z:p.z,r:1.64});
      for(let i=0;i<4;i++)mark('circle',{...point(e,a+i*PI*.5,4.27),r:1.46,delay:d.delay+.28});
      break;
    case 'frost':mark('circle',{x:p.x,z:p.z,r:2.52,slow:1.16,color:0xdf86ff});break;
    case 'veil':
      for(const sign of [-1,1])mark('line',{...point(e,a+PI*.5,sign*1.87),width:2.05});
      mark('ring',{r:5.86,width:1.64,delay:d.delay+.32});break;
    case 'rush':rush(e,p,mark,8.48,2.1);break;
    case 'leap':launch(s,e,p,2.56,mark);break;
    case 'pulse':mark('circle',{r:3.34});break;
    case 'fault':
      for(const u of [-1,1]){
        const b=a+u*.44;
        mark('line',{...point(p,b,-13),a:b,r:26,width:1.4});
      }break;
    case 'freeze':
      for(let i=0;i<3;i++)mark('circle',{...point(p,a+PI*.5,(i-1)*3),r:1.78,slow:1.25,color:0xd08bfc});
      break;
    case 'eruption':
      for(let i=0;i<5;i++){
        const q=point(e,a+i*PI*.4,4.28);
        mark('circle',{...q,r:2.14,delay:d.delay+.132*i});
      }
      break;
    case 'coast':mark('ring',{r:max(1.05,dist(p,e)),width:2.24});break;
    case 'record':shadows(e,p,mark);break;
    case 'rift':{
      const b=2*PI*(e.cycle%5)/5;
      for(let i=0;i<3;i++){
        const u=b+i*PI/3;
        mark('line',{...point(e,u,-14),r:28,a:u,width:1.19,delay:d.delay+.24*i});
      }
      break;
    }
    default:s.fx('wave',e.x,e.z,1.42,d.glow);
  }
}
function bossRelease(s,e,d){
  const a=e.a;
  switch(e.action){
    case 'summon':summon(s,e,'hound',a+1.6,3);summon(s,e,'orb',a-1.6,3);break;
    case 'brood':
      for(let i=0;i<e.phase+1;i++)summon(s,e,i%2?'orb':'hound',a+i*2.35,3.8);
      break;
    case 'rift':if(e.phase>=2)summon(s,e,'shade',a+PI,4.1);break;
  }
  if(['slam','presses','wheel','petals','leap','coast','rift'].includes(e.action)){
    e.weak=1.84;e.recover=.62;
    s.fx('wave',e.x,e.z,1.9,0xffe6aa);
  }
  s.fx('spark',e.x,e.z,1,d.glow);
  e.cd*=s.protocol8?[0,.86,.75,.66][e.phase]:1-.09*(e.phase-1);
  if(s.dark9&&!e.trial)e.cd*=.9;
  if(e.trial)trialRelease(s,e);
}
function changePhase(s,e,d){
  if(e.phase>=3||e.hp/e.max>(e.phase===1?.67:.34))return;
  if(e.trial)clearTrial(e);
  e.open7=null;e.won7=0
  e.phase++;e.cycle=0;e.wind=0;e.action=null;e.cd=s.protocol8?1.03:1.22;e.weak=1.08;e.phaseTime=e.age;
  e.leap=null;e.jump=0;e.lunge=0;e.salvo=null;
  s.sound('phase');s.fx('wave',e.x,e.z,3,d.glow);
  // В паузе между фазами у каждого вида свой узнаваемый, безопасный эффект.
  switch(e.type){
    case 'sentinel':{
      const q=point(e,e.a+(e.phase===2?-1:1)*PI*.5,e.r);
      s.fx('blast',q.x,q.z,1.04,d.glow);
      break;
    }
    case 'mother':
      for(let i=0;i<6;i++){
        const q=point(e,e.a+i*PI/3,1.46);
        s.fx('wave',q.x,q.z,1.17,d.glow,{ttl:.64+i*.075});
      }
      break;
    case 'remnant':
      for(let i=-1;i<=1;i+=2)s.fx('slash',e.x,e.z,2.4,d.glow,{ttl:.58,a:e.a+i*PI*.5,arc:2.52});
      break;
    case 'heart':
      for(let i=0;i<7;i++){
        const q=point(e,e.a+i*PI*2/7,1.62);
        s.fx('spark',q.x,q.z,.89,i%2?d.glow:0x9caaff);
      }
      break;
    case 'horizon':
      for(let i=0;i<3;i++)s.fx('wave',e.x,e.z,2.62-.48*i,i===1?0xffdda7:d.glow,{ttl:.54+.22*i});
      break;
  }
}
function attack(s,e,p,d){
  // The rifleman's long-range sight line is vulnerable to the two ice
  // lanes while lining up a shot. Give a little more *visible* commitment
  // at range; preserve the near-game wind-up and the fixed firing angles.
  const scoped=s.dark9&&s.sector===1&&s.role.id==='sniper'&&p===s.p&&
    (e.type==='skater'||e.type==='spider'||e.type==='mirror')&&dist(e,p)>5
  e.wind=e.windMax=d.delay+(scoped?.17:0);
  s.sound('mob:'+e.type,e);
  const a=e.a;
  const mark=(kind,props)=>s.warn(e,{kind,x:e.x,z:e.z,a,r:18,delay:e.windMax,dmg:e.dmg,phase:e.phase,...props});
  const altered=e.mutation&&mutationWind(s,e,mark);
  if(e.formation)squadWind(s,e,p);
  if(altered)return;
  if(e.boss){bossWind(s,e,p,d,mark);if(s.guardHall)stageCounter(s,e,p)}
  else if(d.dark)windDark(s,e,p,mark,q=>safe(s,q,e.r)&&pathFree(s,e,q)&&(!s.world?.complex||s.world.complex.at(q)===s.world.complex.current))
  else switch(e.type){
    case 'hound':mark('cone',{r:2.08,arc:1.75});break;
    case 'suit':rush(e,p,mark,4.77,1.32);break;
    case 'shell':mark('circle',{r:2.76});break;
    case 'spider':for(const q of [-.156,.156])mark('line',{a:a+q,r:8.2,width:.84,slow:1.46,color:0xd678ff});break;
    case 'leaper':launch(s,e,p,1.77,mark);break;
    case 'mirror':{
      const vertical=Math.abs(p.x)/s.w>Math.abs(p.z)/s.h;
      const cell=s.world?.tileAt(p.x,p.z)
      const origin=cell?{x:cell.x+(p.x>=cell.x?2.75:-2.75),z:p.z}:vertical?{x:p.x>0?s.w:-s.w,z:p.z}:{x:p.x,z:p.z>0?s.h:-s.h};
      const l=dist(e,origin);
      mark('line',{a:angle(e,origin),r:l,width:.81});
      mark('line',{...origin,a:angle(origin,p),width:1.12,delay:e.windMax+.33});
      break;
    }
    case 'morph':if(e.molt)mark('cone',{arc:2.81,r:2.54});break;
    case 'cutter':for(const q of [-.81,.81])mark('cone',{a:a+q,r:2.83,arc:1.82});break;
    case 'mortar':
      mark('circle',{x:p.x,z:p.z,r:1.59});
      mark('circle',{...onFloor(s,p.x+(p.vx||0)*.62,p.z+(p.vz||0)*.62),r:1.42,delay:d.delay+.42});
      break;
    case 'coil':for(const r of [2.28,5.35])mark('ring',{r,width:1.58});break;
    case 'shade':{
      const q=point(p,a+e.side*1.51,2.86);
      if(safe(s,q,e.r)&&pathFree(s,e,q)){e.warp=q;s.fx('wave',q.x,q.z,.9,d.glow)}
      mark('line',{width:.9,r:8.34});break;
    }
    case 'scribe':shadows(e,p,mark);break;
    case 'maw':mark('cone',{r:5.24,arc:1.78,slow:.84});break;
  }
  e.salvo=pattern(e,d);
  if(e.elite&&e.variant===4){
    for(const sign of [-1,1]){
      const u=a+PI/2*sign,from=point(p,u,2.52);
      if(pathFree(s,e,from))mark('line',{...from,a:u+PI,delay:d.delay+.46,r:2.72,width:1.25,dmg:round(e.dmg*.82)});
    }
  }
  if(e.elite&&e.variant===2)mark('circle',{x:p.x,z:p.z,r:1.54,delay:e.windMax+.49,dmg:round(e.dmg*.72)});
}
function release(s,e,d){
  if(e.augment&&mutationRelease(s,e,d))return;
  launchPattern(s,e);
  if(d.dark)darkRelease(s,e,(type,a,r)=>summon(s,e,type,a,r));
  if(e.lunge>0){
    const steps=Math.ceil(e.lunge/.21);
    for(let i=0;i<steps;i++)s.move(e,sin(e.a)*e.lunge/steps,cos(e.a)*e.lunge/steps);
    e.lunge=0;s.fx('wave',e.x,e.z,.89,d.glow);
  }
  if(e.warp){
    if(dist(s.p,e.warp)>1.78&&s.enemies.every(n=>n===e||dist(n,e.warp)>n.r+e.r)){
      e.x=e.warp.x;e.z=e.warp.z;e.side*=-1;
    }
    e.warp=null;
  }
  switch(e.type){
    case 'shell':e.weak=2.04;s.fx('wave',e.x,e.z,1.53,0xffbb33);break;
    case 'hive':
      if(e.cycle<3)summon(s,e,'hound',e.a+e.cycle*2.06,2.36);
      break;
    case 'warden':
      for(const n of s.enemies)if(n!==e&&!n.boss&&n.type!=='warden'&&dist(n,e)<4.71&&pathFree(s,e,n)){
        // The partner follows the visible link. A second shield
        // from the same source would outlive the stated interruption.
        if(e.formation==='escort'&&e.rank===0&&n.squad===e.squad&&n.rank===1)continue;
        n.protected=2.82;if(e.post)n.source7=e;
      }
      s.fx('wave',e.x,e.z,4.71,0xffcc66);break;
  }
  if(e.elite){
    if(e.variant===3){e.protected=1.21;s.fx('wave',e.x,e.z,1.38,0xffc767)}
  }
  e.cycle++;e.cd=d.cd*(e.elite?.8:1)*(s.level>=1?.9:1);
  if(s.protocol8&&!e.boss)e.cd*=.91-.012*s.sector;
  e.recover=.36;
  if(e.boss)bossRelease(s,e,d);
}
function walk(s,e,p,dt,d,range,reach,blocked){
  if(e.type==='hive')return;
  // Ranged support looks for a companion before sidestepping out of range.
  // A last straggler hidden behind machinery need not wait for an escort.
  // Stop the faster travel at first sight, never boost a visible attack.
  const catchUp=s.dark9&&blocked&&p===s.p&&e.post&&range>reach+1.5&&
    !s.spawns.length&&!s.enemies.some(n=>n!==e&&n.hp>0&&!n.death);
  const post=steerPost(s,e,p,range,reach,blocked)
  if(post){p=post;blocked=true}
  if(!blocked&&e.type==='warden'&&e.cd>.4){
    const ally=s.enemies.find(n=>n!==e&&n.type!=='warden'&&n.hp>0&&!n.boss&&dist(n,e)>4.12&&dist(n,e)<8.6);
    if(ally){p=ally;blocked=true}
  }
  const dir=chase8(s,e,attackPoint(s,e,p,reach),reach);
  let x=dir.x,z=dir.z;
  if(!blocked&&d.orbit&&!e.molt&&range<reach+1){
    const f=clamp((range-reach)/2,-.68,.7),side=e.side*d.orbit;
    x=dir.x*f+dir.z*side;z=dir.z*f-dir.x*side;
  }else if(!blocked&&range<=reach*.8)return;
  const twitch=e.type==='suit'?.25+1.33*max(0,sin(e.age*8.15)):1;
  const l=(blocked&&e.type==='heart'?1.66:e.speed)*(e.slow>0?.48:catchUp?1.18:1)*dt*twitch;
  const oldX=e.x,oldZ=e.z;
  const lean=keepSpace(s,e,d.dark&&!blocked?accent9(e,{x,z},range):{x,z},p)
  s.move(e,lean.x*l,lean.z*l);
  const moved=hypot(e.x-oldX,e.z-oldZ);
  e.stride+=moved*(e.boss?2.45:4.2);
  e.motion=min(1,e.motion+moved*9/max(1,e.speed));
}
export function updateEnemy(s,e,dt){
  const d=forms[e.type];
  if(!e.age){
    const side=s.rand()<.5?-1:1;e.side=e.post?.side||side;
    e.cd+=s.rand()*.5;
    e.stride=s.rand()*PI*2;
    e.a=angle(e,s.p);
    if(e.elite)e.variant=1+Math.floor(s.rand()*(s.level>=6?4:s.level>=3?3:2));
    if(e.formation||e.mutation)readyThreat(s,e);
  }
  e.age+=dt;e.motion=max(0,e.motion-4*dt);
  for(const k of ['weak','protected','recover'])e[k]=max(0,e[k]-dt);
  if(e.boss){changePhase(s,e,d);if(s.guardHall)readCounter(s,e,dt)}
  if(e.type==='morph'&&e.hp<e.max*.5&&!e.molt){
    // The discarded shell cancels pending elite attacks, just like a boss phase.
    e.molt=true;e.phase++;e.speed*=1.83;e.recover=.31;e.wind=0;e.salvo=null;
    s.fx('blast',e.x,e.z,1.09,d.glow);
  }
  const focus=s.target?.hp>0&&present(s,s.target)&&e.side===1&&!e.boss?s.target:s.p;
  const p=e.formation?threatTarget(s,e,focus):focus;
  if(e.type==='scribe'||e.type==='horizon'||e.trial==='echo')remember(e,p,dt);
  if(e.wind>0){
    if(e.trial==='echo')trialStride(s,e,dt);
    e.wind=max(0,e.wind-dt);airborne(s,e);
    if(!e.wind)release(s,e,d);
    return;
  }
  if(e.recover>0)return;
  const a=angle(e,p),range=dist(e,p);
  e.a+=clamp(turn(e.a,a),-dt*7,dt*7);
  const reach=e.molt?1.84:d.reach;
  const blocked=(!e.boss||s.guardHall)&&!pathFree(s,e,p);
  if((e.cd-=dt)<=0&&!blocked&&(e.boss||range<=reach+.3)&&Math.abs(turn(e.a,a))<.32&&readyToCast(s,e)){
    attack(s,e,p,d);
  }else walk(s,e,p,dt,d,range,reach,blocked);
}
