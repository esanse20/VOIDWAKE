// Counterfactual arena check. Change only the 12 fitted modules, keep pilot,
// boss, weapon, health, skill level, starting charge and sector rules identical.
import {readFileSync} from 'node:fs'
import {roles} from '../data/gear.js'
import {start,route} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {deliberate} from './choices.js'
import assert from 'node:assert/strict'
const rows=p=>readFileSync(p,'utf8').trim().split('\n').map(line=>JSON.parse(line))
const baseline=rows(process.argv[2]||'tests/results/3.0/measure.jsonl').filter(v=>v.won)
const adaptive=rows(process.argv[3]||'tests/results/3.0/easy.jsonl').map(q=>q.report).filter(q=>q.win)
function run(m,gun,mods){
 const r=start(m.seed,m.role,gun)
 r.sector=4;r.depth=7;r.mods=[...mods]
 r.stage='battle';r.node=route(r)[7][0]
 const s=encounter(r)
 for(let n=0;n<240*60&&!s.done;n++)tick(s,deliberate(s))
 assert.ok(['reward','death'].includes(s.done))
 return {mods,result:s.done,seconds:+s.t.toFixed(2),hurt:Math.round(s.received),resonance:s.stats.resonances,ruptures:s.stats.ruptures||0,links:s.stats.links}
}
for(const m of baseline){
 const gun=roles.find(v=>v.id===m.role).weapon
 const a=adaptive.find(q=>q.role===m.role&&q.seed===m.seed&&q.startGun===gun)
 assert.ok(a,m.seed+' '+gun)
 console.log(JSON.stringify({seed:m.seed,role:m.role,gun,first:run(m,gun,m.mods),selected:run(m,gun,a.mods)}))
}
