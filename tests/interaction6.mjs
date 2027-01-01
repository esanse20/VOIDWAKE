// Inventory of ordinary generated points. Does not invent completed missions
// or visit states. Detached archives open only after player actions.
import assert from 'node:assert/strict'
import {graph,lineView} from '../src/map.js'
import {start} from '../src/run.js'
import {room} from '../src/room.js'
import {slots} from '../src/density.js'
const counts={},violations=[],depths=slots.map((limit,index)=>({index,limit,low:Infinity,high:0,optional:0,nodes:0}))
const totals={sectors:0,nodes:0,physical:0,before:0,optional:0,lifts:0,secret:0,maxSector:0,counts,depths}
for(let k=0;k<32;k++){
 const r=start('ВЕЩЬ-'+k,'vanguard','blade',k%11)
 if(k%2)Object.assign(r.contour,{spores:k%4,grid:k%5-2,shelter:k%3-1,cells:k%6,keys:k%4})
 for(let sector=0;sector<5;sector++){
  r.sector=sector
  const chart=graph(r.seed,sector,r.difficulty,lineView(r))
  totals.sectors++
  const max=new Map()
  for(const node of chart.flat()){
   const d=node.depth,summary=depths[d]
   r.depth=d;r.node=node;r.cleared=8*sector+d
   const x=room(r),w=x.world
   totals.nodes++
   if(!w){assert.equal(node.kind,'boss');continue}
   const rooms=w.complex.rooms
   const list=w.sites.filter(q=>q.kind!=='lift')
   summary.nodes++;summary.optional+=list.length
   summary.low=Math.min(summary.low,list.length);summary.high=Math.max(summary.high,list.length)
   totals.optional+=list.length;totals.lifts+=w.sites.length-list.length
   totals.before+=w.supply.old-2 // the original pair of lifts is transit, never loot
   totals.physical+=rooms.length
   totals.secret+=Number(!!x.secret)
   max.set(d,Math.max(max.get(d)||0,list.length))
   const where=[r.seed,sector,node.id]
   const present=kind=>list.find(x=>x.kind===kind)
   const check=(good,tag)=>{if(!good)violations.push([tag,...where])}
   check(list.length<=slots[d],'limit')
   check(list.length===new Set(list.map(q=>w.complex.at(q))).size,'overlap')
   check(!x.secret||!list.some(q=>w.complex.at(q)===w.complex.at(x.secret)),'portal overlap')
   check(!!present('cache')?.locked===!!present('relay'),'relay')
   check(!!present('beacon')===!!w.scan,'scanner')
   check(!x.secret||!r.cleared||d===3||d===5,'portal')
   for(const q of list)counts[q.kind]=(counts[q.kind]||0)+1
  }
  totals.maxSector=Math.max(totals.maxSector,[...max.values()].reduce((x,y)=>x+y,0))
 }
}
for(const x of depths)if(!x.nodes)x.low=x.high=0
console.log(JSON.stringify({...totals,errors:violations.length,samples:violations.slice(0,5)}))
assert.equal(violations.length,0)
assert.ok(totals.maxSector<=slots.reduce((a,b)=>a+b))
assert.ok(totals.optional<totals.before)
