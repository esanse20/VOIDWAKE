import {isolated} from './relocate.js'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {makeEnemy} from '../src/ai.js'
import {circuits} from '../data/circuits.js'
import {by} from '../data/gear.js'
import {tuneFor} from '../data/styles.js'
export function fixed(mods=[],role='vanguard',style='',gun='rail',distance=2.2,tune=false){
 const r=start('duel',role,gun,0,{specialty:style})
 if(tune)r.honing[gun]=tuneFor(gun).id
 r.mods=mods
 r.node={id:'0-0',kind:'battle',task:'clear',depth:0}
 const calls=[],s=encounter(r,a=>calls.push(a)),p=s.p
 s.calls=calls
 s.spawns.length=s.obstacles.length=0;s.wave=s.waves;s.rand=()=>.96
 p.x=0;p.z=3;isolated(s)
 const e=makeEnemy('hound',0,3-distance)
 Object.assign(e,{hp:1e6,max:1e6,cd:99,speed:0})
 s.enemies.push(e)
 s.trainingShooter=e
 assert.ok(s.lineOfSight(p,e))
 return [s,p,e]
}
export const step=(s,k,input={})=>{for(let i=0;i<k;i++)tick(s,input)}
export function bullet(s,q,x=0,z=.61){
 const v={x:q.x+x,z:q.z+z,r:.12,vx:.01,vz:0,time:3,owner:s.enemies[0]||s.trainingShooter,dmg:13,color:0xff99dd}
 s.bullets.push(v)
 return v
}
export function shot(s,alt=false,autoClose=true){
 const p=s.p
 if(autoClose){p.attack=0;p.pending=false}
 tick(s,{[alt?'alt':'fire']:true,aim:s.enemies[0]})
}
export const dash=s=>tick(s,{x:1,dash:true})
export const skill=s=>tick(s,{skill:true,aim:s.enemies[0]})
const rows={
 moor:(s,p,e)=>{
  p.shield=0;shot(s,true);assert.ok(s.rig.moor)
  p.z=e.z+.92;step(s,1);assert.ok(p.shield>10&&s.rig.moor===null)
 },
 scrim:(s,p)=>{
  const v=bullet(s,p);dash(s);assert.equal(v.time,0);assert.equal(s.rig.erased,1);assert.ok(!s.received)
 },
 notch:(s,p,e)=>{shot(s);assert.ok(e.notch);shot(s,true);assert.ok(e.stun>.8)},
 latch:(s,p)=>{p.cd=4;shot(s);shot(s,true);assert.ok(p.cd<2.8&&p.cd>2.69)},
 keel:(s,p)=>{step(s,69,{x:1});assert.equal(s.rig.meters,6);bullet(s,p);bullet(s,p,.45,.68);dash(s);assert.equal(s.rig.erased,2);assert.equal(s.rig.meters,0)},
 wakepin:(s,p)=>{dash(s);step(s,14);const v=p.dashCd;shot(s);assert.ok(p.dashCd<v-.66)},
 dawn:(s,p,e)=>{p.charge=100;tick(s,{res:true});assert.ok(e.stun>.84)},
 dusk:(s,p)=>{p.charge=100;tick(s,{res:true});p.shield=0;p.res=.01;bullet(s,p);bullet(s,p,1);tick(s,{});assert.equal(s.rig.erased,2);assert.ok(p.shield>=12)},
 cot:(s,p,e)=>{s.hurt(e,40,'cone');assert.equal(p.shield,0);assert.ok(s.rig.cot);step(s,95);assert.equal(p.shield,16)},
 sheller:(s,p)=>{skill(s);assert.equal(s.rig.screens[0].n,2);p.shield=3;p.wait=3;p.cd=0;skill(s);assert.ok(p.wait<1.01)},
 winch:(s,p,e)=>{skill(s);shot(s,true);const d=s.drones.find(x=>!x.orbit);assert.ok(d&&Math.abs(d.x-e.x)<.1&&Math.abs(d.z-e.z)<.11)},
 watch:s=>{skill(s);shot(s);assert.ok(s.queue.some(q=>q.mode==='chain'&&q.d===28));step(s,12);assert.ok(s.stats.sources.chain>0)},
 hot:(s,p)=>{p.energy=35;shot(s,true);step(s,24);assert.equal(s.stats.sources.chain,26)},
 dry:(s,p,e)=>{p.shield=0;p.wait=2;p.energy=1;const z=e.z;shot(s);assert.ok(p.energy>12&&e.z<z-1)},
 tuner:(s,p,e)=>{for(let i=0;i<3;i++)shot(s);assert.ok(e.bell>s.t);shot(s,true);step(s,20);assert.equal(s.stats.sources.pulse,43)},
 clock:s=>{for(let i=0;i<3;i++)shot(s);assert.equal(s.zones.filter(z=>z.kind==='ice').length,1)}
}
export function modCase(id){const a=fixed([id]);rows[id](...a)}
export function linkCase(id,role='vanguard',style=''){
 const c=by(circuits,id)
 const [s,p,e]=fixed([c.a[0],c.b[0]],role,style,'rail',id==='laser9'?6:2.2)
 switch(id){
 case 'anvil9':shot(s,true);assert.ok(s.zones.some(z=>z.kind==='well'));break
 case 'laser9':shot(s,true);assert.ok(s.queue.some(q=>q.d===65));break
 case 'sail9':dash(s);step(s,15);assert.ok(s.zones.some(z=>z.kind==='ice'));break
 case 'refit9':s.hurt(e,50);shot(s);assert.equal(p.shield,22);break
 case 'supply9':p.dashCd=1;skill(s);shot(s,true);assert.equal(p.dashCd,0);break
 case 'spire9':p.charge=100;tick(s,{res:true});assert.ok(s.stats.sources.chain>=78);break
 case 'bloom9':e.slow=1;shot(s);assert.ok(s.queue.some(q=>q.d===54));break
 case 'sentry9':dash(s);step(s,14);shot(s,true);assert.ok(s.queue.some(q=>q.d===50));break
 case 'trip':dash(s);step(s,11);assert.ok(e.stun>0);assert.equal(s.stats.sources.delay,62);break
 case 'volley':for(let i=0;i<3;i++)shot(s);assert.ok(s.rig.surge7>s.t);shot(s,true);assert.ok(p.energy>=s.energyMax-12);break
 case 'clinch':p.shield=0;p.wait=3;shot(s);assert.equal(p.shield,8);assert.ok(e.stun>.55);break
 case 'port':shot(s,true);dash(s);assert.ok(s.rig.moor.frozen&&s.zones.some(v=>v.kind==='ice'));break
 case 'snare':shot(s);shot(s,true);assert.ok(s.zones.some(v=>v.kind==='well'));break
 case 'tack':step(s,71,{x:1});dash(s);step(s,22);assert.ok(s.queue.some(v=>v.d===38&&v.mode==='echoHit'));break
 case 'sun':p.charge=100;tick(s,{res:true});for(let i=0;i<5;i++)shot(s);assert.equal(s.queue.filter(v=>v.d===29).length,3);break
 case 'harbor':s.hurt(e,50,'cone');assert.equal(s.rig.screens[0].n,3);break
 case 'radio':skill(s);shot(s,true);assert.ok(s.zones.some(v=>v.kind==='ice'));break
 case 'arrears':p.shield=1;p.energy=43;shot(s,true);assert.ok(p.shield>=11&&p.energy<15);break
 case 'pendulum':for(let i=0;i<3;i++)shot(s);shot(s,true);assert.ok(s.queue.some(q=>q.mode==='rebound'));break
 default:throw Error('Missing link case '+id)
 }
 assert.ok(s.calls.includes('pair'));assert.equal(s.run.uses[id],1)
 return s
}
