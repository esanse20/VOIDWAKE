// Cross-version benchmark. Only the system under test comes from the chosen game folder.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=pathToFileURL(resolve(process.argv[2]||'.')+'/')
const get=file=>import(new URL(file,root))
const {weapons,roles,modules}=await get('data/gear.js')
const {start,resolve:resolveFight,advance,take,repair,enter,options,buy,service,chooseEvent,choices}=await get('src/run.js')
const {tick,encounter}=await get('src/sim.js'),{makeEnemy}=await get('src/ai.js')
const {pilot}=await get('tests/pilot.js')
const round=x=>Number(x.toFixed(2))
const duration=12
const runDPS=(weapon,mods,d,n,alt)=>{
 const r=start('ЦЕЛЬ-'+d+'-'+n,'vanguard',weapon)
 r.mods=mods
 r.node={kind:'battle',id:'bench',task:'clear',depth:0}
 const s=encounter(r),p=s.p
 s.spawns.length=0;s.obstacles.length=0;s.wave=s.waves
 Object.assign(p,{x:0,z:5,a:Math.PI})
 for(let i=0;i<n;i++){
  const e=makeEnemy('hound',0,0)
  Object.assign(e,{hp:1e6,max:1e6,stun:0,speed:0,cd:99})
  s.enemies.push(e)
 }
 const fixed=s.enemies.map((e,i)=>({x:[0,-1.25,1.25,0][i],z:5-d-(i===3?1.3:0)}))
 let first=0,threshold=0,active=0,groups=[]
 for(let k=0;k<duration*60;k++){
  Object.assign(p,{x:0,z:5})
  s.enemies.forEach((e,i)=>Object.assign(e,fixed[i]))
  const old=s.dealt
  tick(s,{aim:fixed[0],fire:true,alt:alt&&p.energy>=52})
  if(s.dealt>old&&!first)first=k+1
  if(s.dealt>=180&&!threshold)threshold=k+1
  active+=s.dealt>old
  if(k%60===59)groups.push(Math.round(s.dealt))
 }
 return {dps:round(s.dealt/duration),firstMs:round(first/60*1000),time180:round(threshold/60),shots:s.shots,hitFrames:active,cumulative:groups}
}
const guns=weapons.map(w=>{
 const reach=w.arc?1.76:2.1
 return {id:w.id,name:w.name,normal:runDPS(w.id,[],reach,1,false),secondary:runDPS(w.id,[],reach,1,true),distant:runDPS(w.id,[],8,1,true),group:runDPS(w.id,[],reach,4,true)}
})
const pairs=[['rail','frost','shatter'],['gravity','relay','coil'],['rifle','claw','fang'],['blade','lava','fire'],['rifle','drone','link'],['bio','spore','strain'],['rail','scope','fire'],['hammer','impact','shatter']]
const synergies=pairs.map(([w,x,y])=>{
 const test=mods=>runDPS(w,mods,w==='rail'?6.4:2,4,true).dps
 return {weapon:w,a:x,b:y,base:test([]),left:test([x]),right:test([y]),pair:test([x,y])}
})
let frequency={},seen=0,firsts=0,tags=0,rooms=0
for(let n=0;n<2000;n++)for(const role of roles){
 const r=start('ВЫДАЧА-'+n,role.id,role.weapon)
 r.depth=n%8;r.sector=n%5
 const a=choices(r,'reward',3,n%4===0)
 const w=weapons.find(w=>w.id===r.weapon)
 a.forEach((id,j)=>{
  const m=modules.find(m=>m.id===id)
  const o=frequency[id]??={id,rarity:m.rarity,times:0,first:0}
  o.times++;seen++
  if(j===0){firsts++;o.first++}
  if(m.tags.includes(w.tag))tags++
 })
 rooms++
}
frequency=Object.values(frequency).sort((a,b)=>b.times-a.times)
console.log(JSON.stringify({version:weapons.length,seconds:duration,guns,synergies,frequency,rooms,seen,firsts,tags}))
if(!process.argv.includes('--runs'))process.exit(0)
// Routes never use the optional risk switches. First available module, buy if possible.
for(let code=1;code<=3;code++)for(const role of roles){
 const r=start('ЛАБ-'+code,role.id,role.weapon),rows=[]
 let fullTime=0
 for(let j=0;r.stage==='map'&&j<40;j++){
  const nodes=options(r)
  repair(r)
  const n=nodes.find(q=>q.kind==='shop')||nodes.find(q=>['signal','anomaly','ruin','cache'].includes(q.kind))||nodes[0]
  enter(r,n.id)
  const s=encounter(r)
  const killed=new Set(),firstHit=new Map(),ttk=[],engaged=[],species=[]
  for(let k=0;k<60*200&&!s.done;k++){
   tick(s,pilot(s))
   for(const e of s.enemies){
    if(e.hp<e.max&&!firstHit.has(e))firstHit.set(e,s.t)
    // An evacuation can remove survivors with a death animation. Count real kills only.
    if(e.death&&e.hp<=0&&!killed.has(e)){
     killed.add(e);ttk.push(round(e.age||0));engaged.push(round(s.t-firstHit.get(e)));species.push(e.type)
    }
   }
  }
  if(!s.done)throw Error('timeout '+JSON.stringify([r.seed,r.role,r.sector,n.id,s.kind,s.p.x,s.p.z]))
  if(s.kills!==ttk.length)throw Error('Missing kill sample '+JSON.stringify([r.seed,r.role,r.sector,n.id,s.kills,ttk.length]))
  fullTime+=s.t
  const o={i:j+1,sector:r.sector,kind:s.kind,task:s.task,seconds:round(s.t),time:round(fullTime),kills:s.kills,ttk,engaged,species,damage:round(s.dealt),incoming:round(s.received),dashes:s.perfect,charges:s.stats?.resonances||0,done:s.done}
  if(s.done==='terminal'){
    if(r.stage==='event'){if(!chooseEvent(r,0))chooseEvent(r,1)}
    else{if(r.stage==='shop'){service(r);buy(r,0)}advance(r)}
  }else{
    resolveFight(s)
    if(r.stage==='reward'){
      o.offers=r.offers;o.prize=r.prize
      take(r,r.offers[0])
    }else if(r.stage==='failed')advance(r)
  }
  Object.assign(o,{mods:r.mods.length,hp:round(r.hp),credits:r.credits,parts:r.parts})
  rows.push(o)
 }
 console.log(JSON.stringify({seed:r.seed,role:r.role,won:r.stage==='victory',time:round(fullTime),credits:r.credits,parts:r.parts,mods:r.mods,rows}))
}
