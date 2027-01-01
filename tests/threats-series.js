// Isolate an encounter with a fixed set of old, non-exclusive modules.
// No imported save or browser. Drive the normal simulation with ordinary input.
// --root=/path/to/old/game loads a separate local release for the control arm.
import assert from 'node:assert/strict'
import {respond} from './threats-controls.js'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const args=process.argv.slice(2)
const opt=(name,def)=>args.find(n=>n.startsWith('--'+name+'='))?.split('=')[1]||def
const count=Number(opt('repeat',2))
const levels=opt('levels','0,10').split(',').map(Number)
const root=opt('root','')
const load=file=>import(root?pathToFileURL(resolve(root,file)):new URL('../'+file,import.meta.url))
const {roles,modules,weapons}=await load('data/gear.js')
const {start}=await load('src/run.js')
const {encounter,tick}=await load('src/sim.js')
const {deliberate}=await load('tests/choices.js')
const {pilot}=await load('tests/pilot.js')
const method=opt('pilot','deliberate')
assert.ok(['pilot','deliberate','respond'].includes(method))
const setup=['edge','plate','rapid','wing','guard','claw','fang','renew','pulse','mirror','frost','shatter']
assert.ok(setup.every(id=>modules.some(m=>m.id===id)))
const trials={petals:1,horizon:4,echo:2}
const formations=['escort','cross','pack'],mutations=['prism','drift','relay']
const fixed=n=>+n.toFixed(2)
function runCase(seed,role,level,sector,n,mods){
 const r=start(seed,role.id,role.weapon,level,{legacy:args.includes('--legacy')})
 const node={depth:7,id:'7-0',kind:'boss',task:'boss',...n}
 Object.assign(r,{stage:'battle',sector,depth:node.depth,node,mods:[...mods]})
 if(args.includes('--risk')){
  assert.ok(['mini','battle','elite'].includes(node.kind))
  r.risk=true
 }
 const s=encounter(r),p=s.p
 assert.ok(p.hp===s.max&&s.level===level&&p.shield===s.shieldMax&&p.charge===0)
 let phase=0,minGap=Infinity,maxWarnings=0,bullets=0,fanLane=Infinity
 let ramps=0,bridges=0
 const moves={},hooks={}
 let reason
 for(let k=0;k<60*240&&!s.done;k++){
   const input=method==='pilot'?pilot(s):method==='respond'?respond(s,deliberate(s)):deliberate(s)
   tick(s,input)
   maxWarnings=Math.max(maxWarnings,s.warns.length)
   bullets=Math.max(bullets,s.bullets.length)
   const enemy=s.enemies.find(e=>e.boss)
   if(enemy){
    phase=Math.max(phase,enemy.phase)
    if(enemy.wind===enemy.windMax&&enemy.wind>0){
     moves[enemy.action]=(moves[enemy.action]||0)+1
     if(enemy.salvo)for(const fan of enemy.salvo)if(fan.count>1){
      // Gap between neighboring projectile centers less the two collision radii, 3 m from the origin.
      minGap=Math.min(minGap,6*Math.sin(fan.gap/2)-2*(p.r+fan.r))
      if(enemy.action==='openFan'){
       const lane=2*Math.PI-fan.gap*(fan.count-1)
       fanLane=Math.min(fanLane,6*Math.sin(lane/2)-2*(p.r+fan.r))
      }
     }
    }
   }
   if(k%24===0){
    const terrain=s.world?.tileAt(p.x,p.z)?.style
    if(terrain==='ramp')ramps++
    if(terrain==='bridge')bridges++
    assert.ok([p.x,p.z,p.hp,p.shield,p.energy,s.t,s.received,s.dealt].every(Number.isFinite))
    assert.ok(s.enemies.every(e=>[e.x,e.z,e.hp,e.a].every(Number.isFinite)))
    assert.ok(s.warns.length<=42&&s.bullets.length<=150)
   }
   if(!s.done&&k===60*240-1)reason=[s.task,s.wave,s.steps,p.x,p.z,...s.enemies.map(q=>[q.type,q.x,q.z,q.watch])]
 }
 Object.assign(hooks,s.stats.threats||{})
 const result={seed,method,...(r.risk?{risk:true}:{}),layout:s.layout,ramps,bridges,fanLane:fixed(fanLane),role:role.id,weapon:role.weapon,level,sector,node,mods:s.run.mods,exit:s.done||'timeout',seconds:fixed(s.t),hp:fixed(p.hp),shield:fixed(p.shield),hurt:fixed(s.received),kills:s.kills,phase,perfect:s.perfect,breaches:s.stats.ruptures||0,moves,hooks,maxWarnings,bullets,minGap:fixed(minGap),cause:s.source||'',reason}
 console.log(JSON.stringify(result))
 if(reason)process.exitCode=1
}
assert.ok(['standard','trial','formation','stock','sweep','archive'].includes(args[0]),'standard | trial | formation | stock | sweep | archive')
const suits=args.includes('--weapons')?roles.flatMap(r=>weapons.map(w=>({...r,weapon:w.id}))):roles
for(let j=1;j<=count;j++)for(const level of levels)for(const role of suits){
 const seed='ШАГ-'+j
 if(args[0]==='archive'){
  for(const sector of [2,3,4])runCase(seed,role,level,sector,{trial:'echo',id:'6-1',depth:6},setup.slice(0,sector*2+4))
 }else if(['standard','trial','stock'].includes(args[0])){
  for(const [trial,sector] of Object.entries(trials)){
   const n=args[0]==='standard'?{}:{trial}
   const mods=args[0]==='stock'?[]:setup.slice(0,sector===1?4:sector===2?8:12)
   runCase(seed,role,level,sector,n,mods)
  }
 }else{
  for(const [index,formation] of formations.entries()){
   const mutation=mutations[(index+j-1)%3]
   const sectors=args[0]==='sweep'?[0,1,2,3,4]:[0,2,4]
   for(const sector of sectors){
    const type=args.includes('--mini')?'mini':args.includes('--battle')?'battle':'elite'
    const n={kind:type,task:type==='mini'?'hunt':'clear',id:'4-1',depth:4,formation,mutation}
    runCase(seed,role,level,sector,n,setup.slice(0,Math.min(12,4+2*sector)))
   }
  }
 }
}
