// The only new service considered by this pilot is a paid gun modification.
// No item, opening balance, character parameter or simulation state is set by the test.
import {engine,flight} from '../flight.mjs'
import {existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [path,count='3',first='1',resume]=process.argv.slice(2)
assert.ok(path&&+first>0&&+count>0)
const A=await engine(path)
assert.equal(A.tag,'5.0')
const completed=new Set(resume&&existsSync(resume)?readFileSync(resume,'utf8').trim().split('\n').filter(Boolean).map(row=>JSON.parse(row).id):[])
const offers=A.supplyMenu
A.supplyMenu=r=>offers(r).filter(o=>o.id==='tune')

function metrics(){
 return {primary:0,secondary:0,hits:0,aimed:0,distCm:0,readyFire:0,instantFire:0,
  readyDash:0,instantDash:0,readyCover:0,instantCover:0,exact:0,loads:0,
  flashes:0,injuries:0,resonance:0,charged:0,markers:0,melee:0,cancelled:0,windMs:0}
}

// Observe inputs at the public tick boundary. A stopped clock, travel, the
// post-battle walk, a held weapon in recovery and an unavailable ability
// are deliberately excluded from immediate-response measurements.
let tape
const advance=A.tick
const wind=new WeakMap()
A.tick=(s,i={},dt)=>{
 const p=s.p
 if(s.peaceful||s.complete||s.done||p.death||s.leaving)return advance(s,i,dt)
 const {shots,hits,t,received}=s,quick=s.stats.quick,res=s.stats.resonances
 const aim=i.aim&&i.fire?A.dist(p,i.aim):null
 const readyDash=i.dash&&!p.dash&&!p.dashCd
 const free=!p.dash&&!i.dash&&!(s.buffer.dash?.until>=t)
 const w=s.weapon,k=s.kit
 const readyFire=free&&i.fire&&!p.attack&&!k.loading&&!i.reload&&
   !(s.buffer.reload>=t)&&(!w.cell||k.used<w.cell)
 const readyCover=free&&s.role.id==='titan'&&i.skill&&!p.cd&&p.energy>=28
 const pending=p.pending,loading=k.loading
 const result=advance(s,i,dt)
 if(s.t<=t)return result

 if(readyDash){tape.readyDash++;if(p.dash)tape.instantDash++}
 if(readyFire){tape.readyFire++;if(s.shots>shots)tape.instantFire++}
 if(readyCover){tape.readyCover++;if(p.cd&&p.iframes)tape.instantCover++}
 if(s.shots>shots){
  assert.equal(s.shots,shots+1)
  if(p.heavy)tape.secondary++
  else tape.primary++
  if(aim!=null){tape.aimed++;tape.distCm+=Math.round(100*aim)}
  if(p.pending)wind.set(s,s.t)
 }
 if(pending&&!p.pending&&wind.has(s)){
  if(p.dash)tape.cancelled++
  else{tape.melee++;tape.windMs+=Math.round(1000*(s.t-wind.get(s)))}
  wind.delete(s)
 }
 tape.hits+=s.hits-hits
 if(!loading&&k.loading)tape.loads++
 tape.exact+=s.stats.quick-quick
 if(s.received>received){tape.injuries++;if(p.flash)tape.flashes++}
 if(s.stats.resonances>res){tape.resonance++;if(p.res)tape.charged++}
 if(s.lastMark?.at===s.t)tape.markers++
 return result
}

for(let n=+first;n<+first+(+count);n++){
 const seed='ОРБИТА-'+String(n).padStart(3,'0')
 for(const {id:role}of A.roles)for(const {id:gun}of A.weapons){
  const level=0,policy='supply'
  const id=[A.tag,'armory',seed,level,role,gun,policy].join('/')
  if(completed.has(id))continue
  tape=metrics()
  try{
   // Use the ordinary outfitting schedule. Filtering earlier restricts
   // decisions only, and the game still checks the real shop and charges.
   const run=flight(A,{id,seed,role,level,gun,job:'outfit',policy})
   const paid=run.ledger.filter(v=>v[1].startsWith('service:'))
   assert.ok(paid.length<=1&&paid.every(v=>v[1]==='service:tune'&&v[3]<0&&v[4]===-2))
   assert.equal(run.honing[gun],paid.length?A.tuneFor(gun).id:undefined)
   assert.ok(tape.hits<=tape.primary+tape.secondary)
   assert.equal(tape.exact,run.quick)
   assert.equal(tape.resonance,run.resonance)
   console.log(JSON.stringify({...run,job:'armory',tracking:tape}))
  }catch(e){console.error('Interrupted trial',id);throw e}
 }
}

