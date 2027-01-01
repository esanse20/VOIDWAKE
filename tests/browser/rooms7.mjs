import {go,close,size,shot} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import {start} from '../../src/run.js'
import {room} from '../../src/room.js'
import assert from 'node:assert/strict'
const rows=[],seen=new Set()
for(let j=0;j<600&&seen.size<18;j++){
 const seed='СМЕНА-'+j,sector=j%5,r=start(seed,'vanguard','blade')
 Object.assign(r,{stage:'battle',sector,depth:3,node:{kind:'battle',id:'3-2',depth:3,task:'clear'}})
 const {world}=room(r),c=world.complex.rooms.find(t=>t.k==='core')
 if(world.ring)continue
 const id=[0,4].includes(c.style)?c.plan+'-'+c.style:c.style
 if(seen.has(id))continue
 seen.add(id);rows.push({seed,sector,style:c.style,plan:c.plan})
}
try{
 await size(1440,810);await go('?qa');await evaluate(setupControlled)
 for(const [j,row]of rows.entries()){
  const info=await evaluate(async row=>{
   const {localize}=await import('./src/compartments.js'),{observe}=await import('./src/discovery.js')
   await take.startRoom({...row,kind:'battle',role:'vanguard',weapon:'blade',quality:2})
   const {s}=take
   Object.assign(s.p,{x:0,z:3.72});s.move(s.p,0,0);s.resetCamera=true;localize(s);observe(s)
   const c=s.world.complex.current
   await take.settle(5)
   if(document.querySelector('.navMiniTop span')?.textContent!==c.title)throw Error('wrong compartment title')
   return {id:c.style,name:c.title,plan:c.plan,posts:s.obstacles.filter(o=>s.world.complex.at(o)===c).length,active:s.enemies.length,spawns:s.spawns.length}
  },row)
  console.log('FLOOR',j,row.seed,JSON.stringify(info))
  assert.equal(info.id,row.style);assert.equal(info.plan,row.plan);assert.ok(info.posts>=3)
  await shot('hall-'+row.style+'-'+j+'.png')
 }
 assert.equal(new Set(rows.map(r=>r.style)).size,14)
 assert.equal(rows.length,18)
}finally{await close()}
