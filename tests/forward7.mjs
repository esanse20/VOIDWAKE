// Input is a read-only 6.0 distribution. No Chrome profile, fixtures or
// fabricated earnings are written. All snapshots come from a live 6.0 run.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {unpackProfile} from '../src/profileTransfer.js'
import {parse,write,read,key,bak} from '../src/save.js'
import {encounter} from '../src/sim.js'
import {options} from '../src/run.js'
const home=fileURLToPath(new URL('../',import.meta.url))
const inputs=[process.argv[2],process.env.VOIDWAKE_TEST_6,'../VOIDWAKE-3D-6.0','../base/VOIDWAKE-3D-6.0','../../../outputs/VOIDWAKE-3D-6.0']
const source=inputs.filter(Boolean).map(p=>resolve(home,p)).find(p=>existsSync(p+'/index.html'))
assert.ok(source,'node tests/forward7.mjs /path/to/VOIDWAKE-3D-6.0')
assert.match(readFileSync(source+'/index.html','utf8'),/name="application-version" content="6.0"/)
const load=path=>import(pathToFileURL(resolve(source,path+'.js')))
const old=await load('src/save'),game=await load('src/run')
const {encounter:enter,tick}=await load('src/sim')
const {prepareRoute,deliberate,selectCard,chooseNode,peaceful}=await load('tests/choices')
const {learn,assign,embark}=await load('src/academy')
const {bank}=await load('src/discovery')
const {destination}=await load('src/compartments')
const {trialNow,armTrial}=await load('src/contour')
const {provision}=await load('src/provisions')
const v=old.fresh(),store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,x)=>store.set(k,x)}
const t={snapshots:0,rooms:0,plans:0,doors:0,covers:0,states:{},data:[]}
function check(slot=v){
 const raw=JSON.stringify(slot)
 const six=old.parse(raw),{v:next,source,oldRoute,older}=unpackProfile(raw)
 assert.equal(older,false)
 assert.equal(oldRoute,false)
 assert.equal(source,5)
 assert.deepEqual(next,six)
 assert.equal(JSON.stringify(six),raw) // Undefined properties disappear in the file.
 const seen=storage.getItem(key)
 const now=write(storage,next,seen)
 if(seen)assert.equal(storage.getItem(bak),seen)
 assert.equal(now,storage.getItem(key))
 assert.deepEqual(parse(now),next)
 const {save,warning}=read(storage,undefined,true)
 assert.equal(warning,undefined)
 assert.deepEqual(save,next)
 const kind=next.run?.stage||'history'
 t.states[kind]=(t.states[kind]||0)+1
 t.snapshots++
 if(kind==='map'){assert.deepEqual(options(save.run),game.options(slot.run));t.plans++}
 return save.run
}
function geometry(s){
 const h=s.world?.complex
 return {
  id:s.world?.id,task:s.task,p:[s.p.x,s.p.z,s.p.hp,s.p.shield,s.max],
  rooms:h?.rooms.map(c=>[c.k,c.style,c.id,c.tiles.map(t=>[t.x,t.z,t.level])]),
  doors:h?.doors.map(d=>[d.x,d.z,d.kind,d.a.id,d.b.id]),
  objects:s.obstacles.map(q=>[q.x,q.z,q.r])
 }
}
// Branch two legal negative outcomes off the same exported entrance.
// One squad is left untouched, one mission is allowed to time out.
function branch(slot,lethal){
 const profile=old.parse(JSON.stringify(slot)),r=profile.run,s=enter(r)
 for(let f=0;!s.done&&f<60*200;f++){
  if(s.complete)tick(s,deliberate(s))
  else if(lethal&&!s.enemies.some(e=>!e.death&&e.hp>0)){
   const aim=destination(s)||s.world?.complex?.rooms.find(c=>c.k==='core')?.tiles[0]
   tick(s,aim?s.toward(s.p,aim):{})
  }else tick(s,{})
 }
 if(s.done!==(lethal?'death':'failed'))return
 bank(s);game.resolve(s)
 if(lethal){
  assert.ok(game.finish(profile,r).source)
  check(profile);t.loss=true
 }else{
  const loss=check(profile)
  assert.ok(loss.last.reason)
  game.advance(r);check(profile)
 }
}
for(const [role,gun,seed,bold] of [['vanguard','blade','ПОЛЮС-19',false],['sniper','rifle','ЛАБ-2',true],['cryo','disc','СМЕНА-7',false]]){
 if(v.total){for(const id of ['hull','guides','grant','pilot','parts'])learn(v,id);assign(v,'parts')}
 const r=v.run=game.start(seed,role,gun)
 assert.ok(embark(v,r))
 for(let i=0;i<40;i++){
  assert.equal(r.stage,'map')
  prepareRoute(r)
  if(r.depth===7){
   if(bold&&trialNow(r)?.open)armTrial(r)
   provision(r,bold?'raid':'guard')
  }
  check()
  const ways=game.options(r)
  const prefer=!bold&&ways.find(n=>n.kind==='repair')
  const [id,risk]=prefer?[prefer.id,false]:chooseNode(r,ways,bold)
  game.enter(r,id,risk)
  const next=check()
  const s=enter(r),six=geometry(s),seven=geometry(encounter(next))
  if(!t.loss&&r.node.task==='clear')branch(v,true)
  if(!t.states.failed&&s.mission)branch(v,false)
  assert.deepEqual(seven,six,[role,r.sector,r.depth,r.stage].join('/'))
  t.rooms++;t.doors+=six.doors?.length||0;t.covers+=six.objects.length
  for(let f=0;!s.done&&f<60*230;f++)tick(s,deliberate(s))
  assert.ok(s.done,'time cap '+[role,r.stage,r.sector,r.depth])
  bank(s)
  if(s.done==='terminal'){r.visited=true;r.time+=s.t;check();peaceful(r,true)}
  else{
   game.resolve(s)
   if(r.stage==='death')break
   check()
   if(r.stage==='reward')selectCard(r)
   else if(r.stage==='failed')game.advance(r)
  }
 }
 assert.ok(['victory','death'].includes(r.stage))
 const report=game.finish(v,r)
 check()
 const row={role,seed,bold,won:report.win,cleared:r.cleared,bosses:r.bosses,profile:v.data,owned:v.training.owned.length}
 console.log('TRANSFER',JSON.stringify(row));t.data.push(row)
}
assert.ok(t.data.some(d=>d.won))
assert.ok(t.loss)
for(const key of ['map','battle','reward','shop','repair','event','failed','victory','history'])assert.ok(t.states[key],key)
console.log('PASS 6.0 → 7.0',JSON.stringify(t))
