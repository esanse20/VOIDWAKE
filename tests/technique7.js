// Isolated guide illustrations and regression drills. The same code runs
// in Chrome (drawing each step) and Node (checking mechanics only).
import {encounter,tick} from '../src/sim.js'
import {start} from '../src/run.js'
import {makeEnemy} from '../src/ai.js'
import {getStyle,styles} from '../data/styles.js'
import {circuits} from '../data/circuits.js'
import {by} from '../data/gear.js'
import {isolated} from './relocate.js'
export const ids=[...styles.map(v=>v.id),...circuits.slice(9,20).concat(circuits.slice(0,9),circuits.slice(20)).map(v=>v.id)]
export function demo7(id,i,enter=()=>{},draw=()=>{}){
 const st=getStyle(id),pair=by(circuits,id)
 const role=st?.role||({lock:'engineer',storm:'conduit',trace:'sniper',cloud:'marrow',guard:'titan',pierce:'ghost',glass:'cryo',volley:'sniper',radio:'engineer',port:'titan',arrears:'ghost',pendulum:'sniper',sun:'conduit'})[id]||'vanguard'
 const gun=({trace:'rifle',glass:'rifle',storm:'gravity',volley:'rifle',runner:'blade',fort:'blade',breakwater:'hammer',march:'hammer',skiff:'gravity',crewman:'gravity',catch:'arc',string:'arc',splice:'twins',snare:'arc',sun:'arc'})[id]||'rail'
 const r=start('КАМЕРА-'+[0,7,10,4,0][(i*3)%5],role,gun,0,{specialty:st?id:''})
 Object.assign(r,{stage:'battle',sector:(i*3)%5,depth:0,node:{id:'0-0',kind:'battle',task:'clear',depth:0},mods:pair?[pair.a[0],pair.b[0]]:[]})
 let s
 // The old setup moved the hero into another compartment *after*
 // adding targets. Those targets then remained parked in the entry.
 for(let j=0;j<90;j++){
  s=encounter(r)
  if(!s.blocked({x:0,z:3},.42)&&s.lineOfSight({x:0,z:3},{x:0,z:-3},.55)&&
     s.lineOfSight({x:0,z:3},{x:4,z:3},.42)&&s.lineOfSight({x:0,z:3},{x:-4,z:3},.42))break
  r.seed='КАМЕРА-СТАРТ-'+j
 }
 const p=s.p
 p.x=0;p.z=3;isolated(s);s.wave=s.waves;s.rand=()=>id==='pierce'?.01:.96
 const target=(kind,x,z)=>{
  const e=makeEnemy(kind,x,z)
  // Secondary targets can hit the new covers. Find the nearest clear
  // floor point on their own side of the main firing lane.
  const legal=q=>s.world.complex.at(q)===s.world.complex.current&&
    !s.blocked(q,e.r+.04)&&s.lineOfSight(p,q,.045)&&
    [p,...s.enemies].every(a=>Math.hypot(a.x-q.x,a.z-q.z)>a.r+e.r+.15)
  if(!legal(e)){
   let point
   for(let j=1;j<=16&&!point;j++)for(let n=0;n<24;n++){
    const q={x:x+j*.22*Math.cos(Math.PI*n/12),z:z+j*.22*Math.sin(Math.PI*n/12)}
    if(Math.sign(q.x)===Math.sign(x)&&Math.abs(q.x)>=1.35&&legal(q)){point=q;break}
   }
   if(!point)throw Error('No clear target '+id)
   Object.assign(e,point)
  }
  Object.assign(e,{hp:1300,max:1300,cd:99,speed:0})
  s.enemies.push(e);return e
 }
 const e=target(i%2?'suit':'hound',0,3-(id==='plot'||id==='trace'||id==='laser9'?6:2.2))
 target(['orb','spider','shell'][i%3],-2.1,-.8)
 target(i%2?'hound':'orb',3.3,.03)
 enter(s)
 const frame=(v={})=>{tick(s,v);draw()}
 const step=(n,v)=>{for(let k=0;k<n;k++)frame(v)}
 const shot=(alt=false)=>{
  for(let n=0;(p.attack>0||p.dash>0||s.stop>0)&&n<180;n++)frame({aim:e})
  frame({[alt?'alt':'fire']:true,aim:e})
 }
 const dash=()=>frame({x:1,dash:true})
 const skill=()=>frame({skill:true,aim:e})
 const bullet=(q,x,z=.61)=>s.bullets.push({x:q.x+x,z:q.z+z,r:.12,vx:.01,vz:0,time:3,owner:e,dmg:13,color:0xff99dd})
 draw()
 switch(id){
  case 'sleet':case 'shelter':case 'briar':case 'bud':
  case 'ballast':case 'undertow':case 'solo':case 'repeater':
   shot();step(4);shot();step(4);shot();skill();step(5);break
  case 'runner':shot();step(14);dash();step(25);break
  case 'fort':skill();p.shield=1;p.wait=3;step(39,{x:1});step(39,{x:-1});break
  case 'plot':skill();shot();step(33,{x:1});break
  case 'kick':shot(true);step(6);break
  case 'breakwater':skill();e.z=p.z-1.6;bullet(p,1.52,.4);bullet(p,-1.34,.9);step(8);break
  case 'march':skill();step(52,{x:1});break
  case 'counter':dash();s.hurt(e,12,'cone');step(18);shot(true);step(23);break
  case 'splice':skill();dash();step(5);break
  case 'crewman':skill();step(13);break
  case 'skiff':skill();dash();step(19);break
  case 'catch':skill();p.shield=1;p.energy=5;bullet(s.lens,.11);step(6);break
  case 'string':skill();step(4);break
  case 'glass':shot();shot();shot();step(10);break
  case 'storm':shot(true);step(16);break
  case 'fuse':shot(true);shot();step(13);break
  case 'pierce':shot();shot();step(5);break
  case 'guard':p.shield=1;bullet(p,1.52,.4);bullet(p,-1.34,.9);s.hurt(e,13,'cone');step(4);break
  case 'lock':shot();skill()
   for(let n=0;n<100&&!s.stats.links.lock;n++)frame()
   step(2);break
  case 'back':dash();s.hurt(e,12,'cone');step(20);break
  case 'cloud':e.hp=29;shot();step(10);break
  case 'trace':shot();shot();shot();step(10);break
  case 'anvil9':case 'laser9':shot(true);step(6);break
  case 'sail9':dash();step(15);break
  case 'refit9':s.hurt(e,50);shot();step(4);break
  case 'supply9':skill();shot(true);step(5);break
  case 'spire9':p.charge=100;frame({res:true});step(4);break
  case 'bloom9':shot();step(5);for(let n=0;p.attack>0&&n<60;n++)frame()
   frame({fire:true,aim:s.enemies[1]});step(4);break
  case 'sentry9':dash();step(14);shot(true);step(6);break
  case 'trip':dash();step(11);break
  case 'volley':for(let i=0;i<3;i++){shot();step(4)}shot(true);step(6);break
  case 'clinch':p.shield=0;p.wait=3;shot();step(6);break
  case 'port':shot(true);dash();step(10);break
  case 'snare':shot();step(5);shot(true);step(8);break
  case 'tack':step(36,{x:-1});step(36,{x:1});dash();step(22);break
  case 'sun':p.charge=100;frame({res:true});shot();step(17);break
  case 'harbor':s.hurt(e,50,'cone');step(14);break
  case 'radio':skill();shot(true);step(11);break
  case 'arrears':p.shield=1;p.energy=43;shot(true);step(6);break
  case 'pendulum':for(let i=0;i<3;i++){shot();step(4)}shot(true);step(21);break
 }
 draw()
 return {id,gun,role,seed:r.seed,shots:s.shots,hits:s.hits,activated:st?s.rig.events[id]:s.stats.links[id],fx:s.effects.length,health:p.hp,sector:r.sector,actual:s.world?.id,t:s.t}
}
