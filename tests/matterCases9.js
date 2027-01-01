import assert from 'node:assert/strict'
import {fixed,step,dash,skill,bullet,shot} from './rigCases.js'
import {tick} from '../src/sim.js'
import {makeEnemy} from '../src/ai.js'
const act=s=>{s.p.charge=100;tick(s,{res:true})}
const alternate=(s,e)=>{
 const e2=makeEnemy('hound',2,e.z)
 Object.assign(e2,{hp:500,max:500,cd:99,speed:0})
 s.enemies.push(e2);shot(s);s.enemies.reverse();shot(s);return e2
}
const proc=(s,amt)=>assert.ok(s.queue.some(q=>q.d===amt),amt)
const zone=(s,type)=>assert.ok(s.zones.some(z=>z.kind===type),type)
const cases={
 pommel(s,p){p.energy=1;shot(s);assert.ok(p.energy>=11&&p.energy<12)},
 gouge(s){shot(s);shot(s);shot(s);proc(s,32)},
 bevel(s){shot(s,true);proc(s,39)},
 talon(s,p,e){p.x=-3;dash(s);step(s,15);shot(s);assert.ok(e.stun>.8&&s.dealt>=108)},
 cleave(s,p,e){e.hp=1;shot(s);zone(s,'ice');proc(s,52)},
 parallax(s,p){p.cd=4;shot(s);assert.ok(p.cd<3.41&&p.cd>3.32)},
 tripod(s){step(s,41);shot(s);zone(s,'ice')},
 axis(s,p,e){const other=makeEnemy('hound',.8,.4);other.cd=99;s.enemies.push(other);shot(s,true);assert.ok(s.stats.sources.wire>0)},
 detent(s){s.rand=()=>.01;shot(s);step(s,4);shot(s);proc(s,44)},
 asterism(s,p,e){alternate(s,e);assert.equal(s.queue.filter(x=>x.d===40).length,2)},
 billow(s,p){p.energy=15;p.slow=1;dash(s);assert.equal(p.slow,0);assert.ok(p.energy>=21)},
 skid(s){step(s,50,{x:1});dash(s);zone(s,'lava')},
 gust(s,p,e){e.x=3;dash(s);step(s,18);assert.equal(s.stats.sources.rebound,24)},
 feint(s,p,e){dash(s);s.hurt(e,5);step(s,14);shot(s);proc(s,31)},
 crosswind(s,p,e){Object.assign(e,{x:1.55,z:p.z});dash(s);step(s,15);assert.ok(s.stats.sources.wire>0)},
 inlay(s,p){p.shield=0;p.wait=3;shot(s);assert.ok(p.wait<2)},
 bandage(s,p){p.hp=35;skill(s);assert.equal(p.hp,43);p.cd=0;skill(s);assert.equal(p.hp,43)},
 canopy(s,p,e){s.hurt(e,50);assert.equal(s.rig.screens[0].n,2)},
 oasis(s,p,e){s.hurt(e,50);step(s,70,{x:1});assert.equal(p.shield,14);zone(s,'ice')},
 lattice(s,p,e){s.hurt(e,50);shot(s);assert.equal(p.shield,14)},
 dynamo(s,p){step(s,60,{x:1});p.energy=1;shot(s);assert.ok(p.energy>12)},
 overflow(s,p){bullet(s,p,1);bullet(s,p,2);shot(s);assert.equal(s.rig.erased,2)},
 cellar(s,p){skill(s);shot(s,true);assert.ok(p.energy>63&&p.energy<66)},
 inductor(s,p){p.energy=37;shot(s,true);assert.equal(s.drones.length,1)},
 supercell(s){shot(s,true);shot(s,true);shot(s,true);proc(s,86);zone(s,'well')},
 entrance(s,p,e){dash(s);s.hurt(e,5);assert.equal(p.charge,31)},
 spire(s){act(s);assert.ok(s.stats.sources.chain>=32)},
 governor(s,p){act(s);for(let i=0;i<20;i++)shot(s);assert.equal(s.rig.events.governor,3);assert.ok(p.res>8&&p.res<9)},
 beads(s,p){act(s);p.res=.01;step(s,1);proc(s,43)},
 syzygy(s){act(s);step(s,2);zone(s,'well');proc(s,48)},
 rime(s,p,e){assert.ok(alternate(s,e).slow>1.3)},
 viscosity(s){shot(s,true);zone(s,'ice')},
 fungus(s,p,e){e.slow=1;shot(s);zone(s,'spores')},
 tongs(s,p,e){e.slow=1;shot(s,true);assert.ok(e.stun>.8)},
 plume(s,p,e){e.poison=2;shot(s);zone(s,'lava')},
 socket(s){dash(s);step(s,14);shot(s);assert.equal(s.drones.length,1)},
 caretaker(s,p){p.shield=1;p.wait=4;skill(s);step(s,2);assert.ok(s.drones.length&&p.shield>4)},
 flare(s){shot(s,true);assert.equal(s.drones.length,1)},
 airlift(s,p,e){dash(s);s.hurt(e,5);assert.ok(s.drones[0].orbit)},
 pincer(s){act(s);step(s,19);assert.equal(s.drones.length,2);assert.equal(s.queue.filter(x=>x.d===40).length,2)}
}
export function darkCase(id){
 const a=fixed([id],'vanguard','','rail',['axis','parallax'].includes(id)?6:2.2)
 cases[id](...a)
 assert.ok(a[0].rig.events[id],id)
}
