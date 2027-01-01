// Off-line migration rehearsal. Use a separate, unchanged release for the reference.
// No files are modified. No localStorage, Chrome profile or real export is consulted.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {unpackProfile} from '../src/profileTransfer.js'
const roots=[resolve(process.argv[2]||'../VOIDWAKE-3D-4.0'),fileURLToPath(new URL('../',import.meta.url))]
async function engine(root,version){
 assert.ok(readFileSync(resolve(root,'index.html'),'utf8').includes('name="application-version" content="'+version+'"'))
 const modules={}
 for(const id of ['src/save','src/run','src/sim','src/discovery','data/gear','tests/choices']){
  modules[id.split('/')[1]]=await import(pathToFileURL(resolve(root,id+'.js')))
 }
 return modules
}
const [a,b]=await Promise.all(roots.map((p,j)=>engine(p,j?'5.0':'4.0')))
const json=o=>JSON.parse(JSON.stringify(o))
const checkpoints={},visits={},endings=[],modes=['supply','breach']
let ticks=0,comparisons=0
function controls(input){
 const {aim,...i}=input
 if(aim)i.aim={x:aim.x,z:aim.z}
 return i
}
function pair(role,seed,policy,level){
 const old=a.save.fresh()
 // These are preselected, available kits in the simulated 4.0 profile.
 old.roles=a.gear.roles.map(x=>x.id)
 old.weapons=a.gear.weapons.map(x=>x.id)
 old.run=a.run.start(seed,role.id,role.weapon,level)
 let now=b.save.parse(JSON.stringify(old))
 const before=ticks
 function check(reason){
  const at=[role.id,seed,policy,old.run?.cleared,reason].join(' ')
  const raw=JSON.stringify(old)
  const {v:migrated,older}=unpackProfile(raw)
  assert.equal(older,true)
  assert.deepEqual(json(a.save.parse(raw)),json(old),at+' original reload')
  assert.deepEqual(json(now),json(migrated),at+' migrated state')
  const {v:round}=unpackProfile(JSON.stringify(now))
  assert.deepEqual(json(round),json(now),at+' new reload')
  if(old.run){
   assert.equal(round.run.legacyRoute,true)
   assert.ok(!round.run.contour)
   if(round.run.stage==='map')assert.deepEqual(json(a.run.options(old.run)),json(b.run.options(round.run)),at+' exits')
  }
  now=round
  comparisons++
  checkpoints[reason]=(checkpoints[reason]||0)+1
 }
 check('opening')
 for(let j=0;j<40;j++){
  const r=old.run
  assert.equal(r.stage,'map')
  a.choices.prepareRoute(r);b.choices.prepareRoute(now.run)
  check('map')
  const next=a.choices.chooseNode(r,a.run.options(r),policy==='breach')
  a.run.enter(r,...next);b.run.enter(now.run,...next)
  check('entry-'+r.stage)
  visits[r.node.kind]=(visits[r.node.kind]||0)+1
  const sa=a.sim.encounter(r),sb=b.sim.encounter(now.run)
  for(let f=0;!sa.done&&f<60*240;f++){
   const input=controls(a.choices.deliberate(sa))
   a.sim.tick(sa,structuredClone(input))
   b.sim.tick(sb,input)
   ticks++
   if(f%120===119||sa.done||sb.done){
    const sample=s=>[s.p.x,s.p.z,s.p.hp,s.p.shield,s.shots,s.dealt,s.wave,s.kills,s.done,s.t]
    assert.deepEqual(sample(sb),sample(sa),[role.id,policy,j,f,'movement'].join(' '))
   }
  }
  assert.ok(sa.done&&sa.done===sb.done,[role.id,j,'timeout'].join(' '))
  for(const [e,s]of [[a,sa],[b,sb]]){
   e.discovery.bank(s)
   if(s.done==='terminal'){s.run.visited=true;s.run.time+=s.t}
   else e.run.resolve(s)
  }
  if(r.stage==='death')break
  check(r.stage)
  for(const [e,run]of [[a,old.run],[b,now.run]]){
   if(run.stage==='reward')e.choices.selectCard(run)
   else if(run.stage==='failed')e.run.advance(run)
   else if(sa.done==='terminal')e.choices.peaceful(run,true)
  }
  if(r.stage==='victory')break
  check('after')
 }
 const result=a.run.finish(old,old.run)
 b.run.finish(now,now.run)
 check('history')
 const fresh=b.run.start(seed,role.id,role.weapon,level)
 assert.ok(fresh.contour&&!fresh.legacyRoute)
 endings.push({role:role.id,weapon:role.weapon,seed,level,policy,ticks:ticks-before,cleared:result.cleared,
  bosses:result.bosses,win:result.win,hits:result.stats.hits,kills:result.kills,mods:result.mods.length,spares:result.cargo.length})
}
for(const [i,p]of modes.entries())for(const [j,role]of a.gear.roles.entries()){
 pair(role,'ПЕРЕХОД-'+(10+2*j+i),p,0)
}
assert.equal(endings.length,12)
assert.ok(a.gear.roles.every(({id})=>endings.some(q=>q.role===id&&q.win&&q.cleared===40&&q.bosses===5)))
assert.ok(checkpoints['entry-repair']&&checkpoints['entry-shop']&&checkpoints['entry-event']&&checkpoints.reward)
console.log(JSON.stringify({reference:'4.0',version:'5.0',ticks,comparisons,checkpoints,visits,endings}))
