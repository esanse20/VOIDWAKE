// Known starting transforms for five openings. After the first frame only
// movement, aim, fire and dash are used. Also used for the Chrome stills.
import {makeEnemy} from '../src/ai.js'
import {bosses} from '../data/beasts.js'
import {tick} from '../src/sim.js'
export function opening(s){
 const sector=s.sector,phase=sector===0?2:1,cycle=sector===3?1:0
 const b=makeEnemy(bosses[sector].id,0,-2),p=s.p
 Object.assign(b,{phase,age:4,cd:0,a:0,cycle,hp:phase===2?b.max*.55:b.max})
 Object.assign(p,{x:0,z:2.6,a:Math.PI})
 if(sector===4){
  const o=s.obstacles[0]
  Object.assign(p,{x:o.x*.59,z:o.z+2.25})
  Object.assign(b,{x:o.x,z:o.z-3.1})
 }
 b.a=Math.atan2(p.x-b.x,p.z-b.z)
 s.t=4;s.spawns=[];s.enemies=[b];s.rand=()=>.96
 tick(s)
 return b
}
export function approachCounter(s,b,j){
 const i={aim:b}
 switch(s.sector){
  case 0:i.x=j<21?1:j>=54&&j<75?-1:0;break
  case 1:i.z=j<28?1:j>=66&&j<94?-1:0;break
  case 2:i.x=j<25?1:0;i.tapFire=j===60;break
  case 3:i.z=j<25?-1:j>=67&&j<92?1:0;break
  case 4:i.x=j<21?Math.sign(s.obstacles[0].x):0;break
 }
 return i
}
