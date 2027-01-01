import {test} from 'node:test'
import assert from 'node:assert/strict'
import {practiceRun,arrange,rehearse,lessons,lessonHud} from '../src/practice.js'
import {encounter} from '../src/sim.js'
import {fresh} from '../src/save.js'
import {start} from '../src/run.js'
const lesson=id=>{const s=encounter(practiceRun(id));arrange(s);return s}
function frames(s,n,i){for(let j=0;j<n;j++)rehearse(s,i)}
test('A complete and a failed reload use the same weapon timing as a run',()=>{
 const s=lesson('reload')
 frames(s,1,{reload:true});frames(s,3);frames(s,1,{reload:true});frames(s,68)
 assert.equal(s.stats.quick,0);assert.equal(s.kit.used,9)
 frames(s,1,{reload:true});frames(s,31);frames(s,1,{reload:true});frames(s,98)
 assert.equal(s.stats.quick,1);assert.equal(s.lesson.attempts,2);assert.equal(s.done,'lesson')
})
test('Resonance needs a hit with the effect live, then retries if it lapses',()=>{
 const s=lesson('res')
 rehearse(s,{fire:true});frames(s,22);assert.ok(s.ready)
 rehearse(s,{res:true});frames(s,445);assert.equal(s.p.charge,99);assert.ok(!s.done)
 rehearse(s,{fire:true});frames(s,23);rehearse(s,{res:true});frames(s,6)
 rehearse(s,{fire:true});frames(s,111);assert.equal(s.done,'lesson');assert.equal(s.stats.resonances,2)
})
test('One miss costs no hull and the next dash crosses the actual warning',()=>{
 const s=lesson('dash')
 frames(s,185);assert.equal(s.perfect,0);assert.equal(s.p.shield,s.shieldMax)
 frames(s,115);rehearse(s,{dash:true});frames(s,110)
 assert.equal(s.perfect,1);assert.equal(s.lesson.attempts,2);assert.equal(s.done,'lesson')
})
test('Only activating the equipped circuit counts, an expired mark does not',()=>{
 const s=lesson('link')
 rehearse(s,{fire:true});frames(s,144);rehearse(s,{alt:true});frames(s,45);assert.ok(!s.lesson.cleared)
 rehearse(s,{fire:true});frames(s,29);rehearse(s,{alt:true});frames(s,144)
 assert.equal(s.stats.links.snare,1);assert.equal(s.done,'lesson')
})
test('Scanner, relay and cache use the world interaction logic, leaving is inert',()=>{
 const s=lesson('cache')
 const use=q=>{
  Object.assign(s.p,{x:q.x,z:q.z+.92})
  rehearse(s,{tapUse:true,use:true});frames(s,33)
 }
 const q=k=>s.world.sites.find(o=>o.kind===k)
 use(s.terminal);assert.ok(!s.done);assert.ok(!s.leaving)
 use(q('cache'));assert.ok(!q('cache').used)
 use(q('beacon'));assert.ok(s.world.scanned)
 use(q('relay'));assert.equal(q('cache').locked,false)
 use(q('cache'));frames(s,80);assert.equal(s.done,'lesson')
})
test('Sessions cannot feed meta, cache or control changes into the profile',()=>{
 const v=fresh();v.run=start('SNAP')
 v.settings.reload='KeyY'
 const before=structuredClone(v)
 for(const id of lessons){
  const s=lesson(id),job=lessonHud(s,v.settings)
  if(id==='reload')assert.ok(job.hint.includes('Y'))
  assert.ok(job.title&&job.count&&job.hint);frames(s,600)
  assert.ok(!s.done)
 }
 assert.deepEqual(v,before)
 assert.throws(()=>practiceRun('constructor'))
})
