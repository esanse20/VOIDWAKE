import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {encounter} from '../src/sim.js'
import {dist} from '../src/room.js'
import {missions} from '../data/world.js'

// Independent four-connected flood, 25 cm pitch, wider footprint than the hero.
// Cache by physical floor plan, including reflected objects, slopes and missing tiles.
const cache=new Map()
function walkable(s){
 const tiles=s.world?.tiles
 const key=JSON.stringify([s.w,s.h,s.obstacles,s.start,tiles?.map(t=>[t.i,t.j,t.y,t.gx,t.gz])])
 if(cache.has(key))return cache.get(key)
 const w=4*Math.ceil(tiles?Math.max(...tiles.map(t=>Math.abs(t.x)))+3:s.w)+1
 const h=4*Math.ceil(tiles?Math.max(...tiles.map(t=>Math.abs(t.z)))+3:s.h)+1
 const pitch=w*2+1,bits=new Uint8Array(pitch*(h*2+1)),queue=new Int32Array(bits.length)
 const cell={x:0,z:0},radius=s.p.r+.035
 let tail=0
 function visit(i){
  if(bits[i]!==0)return
  cell.x=(i%pitch-w)*.25;cell.z=(Math.floor(i/pitch)-h)*.25
  if(s.blocked(cell,radius)){bits[i]=1;return}
  bits[i]=2;queue[tail++]=i
 }
 visit((h+Math.round(s.p.z*4))*pitch+w+Math.round(s.p.x*4))
 for(let i=0;i<tail;i++){
  const n=queue[i]
  visit(n+1);visit(n-1);visit(n+pitch);visit(n-pitch)
 }
 function reaches(p,range=.83){
  const u=Math.round(p.x*4),v=Math.round(p.z*4)
  const radius=Math.ceil(range*4)
  for(let z=v-radius;z<=v+radius;z++)for(let x=u-radius;x<=u+radius;x++){
   if(bits[(h+z)*pitch+w+x]===2&&Math.hypot(x*.25-p.x,z*.25-p.z)<range)return true
  }
  return false
 }
 cache.set(key,reaches)
 return reaches
}
const kinds={collect:'station',lasers:'station',escape:'station',destroy:'station',escort:'rescue',defend:'rescue',hunt:'mini'}
for(const task of [...Object.keys(missions),'shop','vault'])test('Доступные цели и шлюз • '+task,()=>{
 const layouts=new Set()
 for(let n=0;n<128;n++){
  const r=start('ШЛЮЗ-'+n),peaceful=['shop','vault'].includes(task)
  r.node={kind:peaceful||task==='boss'?task:kinds[task]||'battle',id:'3-2',depth:3,task:peaceful?undefined:task}
  r.sector=n%5;r.depth=3
  const s=encounter(r),reaches=walkable(s)
  layouts.add(s.layout)
  assert.ok(!s.blocked(s.p,s.p.r))
  for(const item of s.items){
   assert.ok(dist(s.p,item)>s.p.r+(item.r||.5),r.seed+' start')
   assert.ok(!s.blocked(item,.39),r.seed+' object')
  }
  const targets=[s.door,...s.items,...(s.secret?[s.secret]:[]),...(s.world?.sites||[])]
  for(const item of targets)assert.ok(reaches(item,s.world?.sites.includes(item)?1.37:.83),r.seed+' inaccessible '+JSON.stringify(item))
  // Central pillars can occupy tile centres. Require a safe point inside every deck tile.
  for(const tile of s.world?.tiles||[])assert.ok(reaches(tile,2.4),r.seed+' inaccessible '+tile.key)
 }
 if(!['boss','shop','vault','lasers'].includes(task))assert.equal(layouts.size,5)
})
