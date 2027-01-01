// Run from the 5.0 source directory. The optional control arm reads a
// separate 4.0 source directory and compares all recorded encounter fields.
// Without an old build the 5.0 suite is self-contained.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {roles} from '../data/gear.js'
const baseline=process.argv.find(v=>v.startsWith('--baseline='))?.slice(11)
const run=fileURLToPath(new URL('./threats-series.js',import.meta.url))
const groups=[
 ['standard','standard'],['legacy','standard','--legacy'],['trial','trial'],
 ['respond','trial','--pilot=respond'],['pilot','trial','--pilot=pilot'],
 ['stock','stock'],['archive','archive'],['battle','sweep','--battle'],
 ['elite','sweep'],['mini','sweep','--mini']
]
if(baseline)groups.unshift(['baseline','standard','--root='+resolve(baseline)])
const wins=rows=>rows.filter(r=>r.exit==='reward').length
const sum=(rows,fn)=>rows.reduce((n,r)=>n+fn(r),0)
const task={},results={},all=[]
let control
for(const [id,kind,...flags]of groups){
 const waves=kind==='sweep'
 const child=spawnSync(process.execPath,[run,kind,'--repeat=3','--levels='+(waves?'0,10':'0,5,10'),...flags],{encoding:'utf8',maxBuffer:16*1024*1024})
 if(child.error)throw child.error
 if(child.status!==0)throw Error(id+' / '+child.stderr.slice(-1400))
 if(id==='baseline')control=child.stdout
 if(id==='legacy'&&control)assert.ok(control===child.stdout,'4.0 and compatibility records differ')
 const rows=task[id]=child.stdout.trim().split('\n').map(s=>JSON.parse(s))
 assert.equal(rows.length,waves?540:162,id)
 assert.ok(rows.every(r=>['reward','death'].includes(r.exit)),id)
 const byRole=Object.fromEntries(roles.map(v=>[v.id,wins(rows.filter(r=>r.role===v.id))]))
 const counters={}
 for(const r of rows)for(const [k,v]of Object.entries(r.hooks))counters[k]=(counters[k]||0)+v
 const moves=['openFan','seam','memory']
 const casts=Object.fromEntries(moves.map(move=>[move,sum(rows,r=>r.moves[move]||0)]))
 results[id]={count:rows.length,wins:wins(rows),byRole,
  byLevel:Object.fromEntries((waves?[0,10]:[0,5,10]).map(n=>[n,wins(rows.filter(r=>r.level===n))])),
  phase3:rows.filter(r=>r.phase===3).length,perfect:sum(rows,r=>r.perfect),breaches:sum(rows,r=>r.breaches),
  maxWarnings:Math.max(...rows.map(r=>r.maxWarnings)),counters,casts}
 all.push(...rows)
}
const waves=[...task.battle,...task.elite,...task.mini],pairs={}
for(const row of waves){
 const {formation,mutation}=row.node,k=formation+'+'+mutation
 ;(pairs[k]??=[]).push(row)
}
assert.equal(Object.keys(pairs).length,9)
const combinations={}
for(const [key,rows]of Object.entries(pairs)){
 assert.equal(rows.length,180,key)
 const high=roles.map(v=>wins(rows.filter(r=>r.role===v.id&&r.level===10)))
 assert.ok(high.every(Boolean),key+' lacks a win on tier 10')
 combinations[key]={wins:wins(rows),high}
}
for(const {id}of roles)for(const key of ['petals','horizon','echo']){
 const active=task.respond.filter(r=>r.role===id&&r.node.trial===key)
 assert.ok(active.some(r=>r.hooks[key]>0&&r.exit==='reward'),id+' '+key)
 for(const tier of [0,5,10])assert.ok(task.trial.some(r=>r.role===id&&r.node.trial===key&&r.level===tier&&r.exit==='reward'),id+' '+key+' '+tier)
}
const narrow=waves.filter(r=>r.layout===2)
console.log(JSON.stringify({total:all.length,wins:wins(all),baselineCompared:!!control,results,
 waves:{total:waves.length,wins:wins(waves),ramps:waves.filter(r=>r.ramps).length,
  bridges:waves.filter(r=>r.bridges).length,narrow:narrow.length,narrowWins:wins(narrow),combinations}},null,2))
