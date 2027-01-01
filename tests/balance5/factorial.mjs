// Run from a disposable working directory. Only a fresh copy of the 4.0
// simulation is instrumented. No UI, audio, browser profiles or network.
import {cpSync,readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const [path,kind,count='8',first='1',resume]=process.argv.slice(2)
assert.ok(path&&['duel','tour','test','probe','stress','check'].includes(kind),'node factorial.mjs <4.0-directory> <duel|tour|test|probe|stress|check> [count] [first] [resume.jsonl]')
const source=resolve(path),data=readFileSync(join(source,'src/sim.js'),'utf8')
assert.ok(readFileSync(join(source,'index.html'),'utf8').includes('name="application-version" content="4.0"'))
const tmp=mkdtempSync(resolve('probe-titan-')),VANILLA=31
const modlist='plate wing renew guard pulse mirror edge frost shatter claw fang motor'.split(' ')
const fingerprint=createHash('sha256').update(data).digest('hex').slice(0,16)
function replaceOnce(s,a,b){
 assert.equal(s.split(a).length,2,a)
 return s.replace(a,b)
}
function clone(){
 for(const n of ['src','data','package.json'])cpSync(join(source,n),join(tmp,n),{recursive:true})
 mkdirSync(join(tmp,'tests'))
 for(const n of ['choices.js','pilot.js'])cpSync(join(source,'tests',n),join(tmp,'tests',n))
 let s=replaceOnce(data,"s.role.id==='titan'?.84:1","s.role.id==='titan'?defence.armour:1")
 s=replaceOnce(s,"if(titan){p.iframes=2.6;","if(titan){p.iframes=Math.max(p.iframes,defence.cover);s.qUses=(s.qUses||0)+1;")
 const regen='if(!p.wait||p.res&&s.role.id===\'titan\')p.shield=min(s.shieldMax,p.shield+dt*(s.has("renew")?10.4:5.2))'
 s=replaceOnce(s,regen,`if(!p.wait||p.res&&s.role.id==='titan'&&defence.regen){
  const before=p.shield,step=dt*(s.has("renew")?10.4:5.2)
  p.shield=min(s.shieldMax,p.shield+(p.wait&&p.res?step*defence.regen:step))
  if(p.wait&&p.res)s.resBonus=(s.resBonus||0)+p.shield-before
 }`)
 writeFileSync(join(tmp,'src/sim.js'),s+'\nexport const defence={}\n')
}
async function load(root){
 const lib=async key=>await import(pathToFileURL(join(root,key+'.js')))
 return {...await lib('data/gear'),...await lib('src/run'),...await lib('src/sim'),...await lib('src/discovery'),...await lib('tests/choices'),...await lib('tests/pilot')}
}
function settings(mask){
 return {cover:mask&1?2.6:0,armour:mask&2?.84:1,hp:mask&4?176:128,shield:mask&8?46:36,regen:mask&16?1:0}
}
function select(A,mask,patch={}){
 const values={...settings(mask),...patch}
 Object.assign(A.defence,values)
 const role=A.roles.find(r=>r.id==='titan')
 role.hp=values.hp;role.shield=values.shield
}
const round=n=>+n.toFixed(3)
function play(A,seed,gun,duel,orders,bold=false){
 const r=A.start(seed,'titan',gun,10)
 if(duel){
  Object.assign(r,{sector:4,depth:7,stage:'battle',mods:[...modlist]})
  r.node=A.route(r)[7][0]
 }
 let t=0,damage=0,blocked=0,slack=0,health=0,hits=0,q=0,res=0,n=0,total=0
 const sequence=[],gear=[]
 do{
  if(!duel){
   A.prepareRoute(r)
   A.enter(r,...A.chooseNode(r,A.options(r),bold))
  }
  const s=A.encounter(r)
  const init=s.p.hp
  for(let i=0;i<60*240&&!s.done;i++){
   const was=s.received
   A.tick(s,bold?A.pilot(s):A.deliberate(s))
   if(s.received>was)hits++
  }
  assert.ok(['reward','terminal','death','failed'].includes(s.done),JSON.stringify({seed,gun,node:r.node}))
  n++;damage+=s.received;blocked+=s.stats.blocked;health+=init-s.p.hp
  slack+=s.resBonus||0;q+=s.qUses||0;res+=s.stats.resonances;t+=s.t
  total+=s.kills
  sequence.push(r.node.id)
  if(duel)return {win:s.done==='reward',hp:round(s.p.hp),sec:round(t),raw:round(damage),shield:round(blocked),hpLost:round(health),extra:round(slack),hits,q,res,cause:s.source||''}
  A.bank(s)
  if(s.done!=='death'&&s.found&&!r.looted){r.looted=true;r.credits+=45;r.research++;r.secrets++}
  if(s.done==='terminal'){
   r.visited=true;r.time+=s.t
   A.peaceful(r,orders)
  }else{
   A.resolve(s)
   if(r.stage==='reward')gear.push(A.selectCard(r))
   else if(r.stage==='failed')A.advance(r)
  }
  if(r.forged)gear.push('+'+r.forged)
 }while(r.stage==='map'&&n<41)
 assert.ok(['death','victory'].includes(r.stage),r.stage)
 return {win:r.stage==='victory',hp:round(r.hp),sec:round(t),raw:round(damage),shield:round(blocked),hpLost:round(health),extra:round(slack),hits,q,res,cause:r.source||'',nodes:r.cleared,kills:total,route:sequence.map(v=>v.slice(-1)).join(''),mods:r.mods,orders:gear.filter(x=>x[0]==='+').length}
}
const probes=[
 ['stock',{}],['cover2.1',{cover:2.1}],['cover1.7',{cover:1.7}],
 ['armour10',{armour:.90}],['armour8',{armour:.92}],['regen50',{regen:.5}],
 ['shield38',{shield:38}],['hp152',{hp:152}]]
function* study(){
 const duel=kind==='duel'
 const pressure=[...probes,['regen25',{regen:.25}],['regen0',{regen:0}],['regen75',{regen:.75}]]
 const cells=['probe','stress'].includes(kind)?pressure.map(([label,patch])=>({mask:31,patch,label})):kind==='check'?[{mask:31,label:'stock'}]:[31,30,29,27,23,15,0,...Array.from({length:32},(_,i)=>i).filter(i=>![31,30,29,27,23,15,0].includes(i))].map(mask=>({mask,label:String(mask)}))
 const guns=['test','probe','stress'].includes(kind)?['hammer']:['hammer','rifle']
 const orders=kind==='stress'?[true]:duel||kind==='test'?[false]:[false,true]
 // Keep the original sweep first so a checkpoint made before the finer
 // recharge comparison resumes without changing the order of the ledger.
 const original=kind==='probe'?8:kind==='stress'?10:cells.length
 for(const block of [cells.slice(0,original),cells.slice(original)])
 for(let j=+first;j<+first+(+count);j++)for(const gun of guns)for(const shop of orders)for(const cell of block){
  const seed=(kind==='stress'?'ВЫХОД-':'ПУЛЬС-')+String(j).padStart(3,'0')
  const id=[fingerprint,kind,seed,gun,Number(shop),cell.label].join('/')
  yield {id,kind,seed,gun,shop,...cell,duel}
 }
}
const finished=new Set(resume&&existsSync(resume)?readFileSync(resume,'utf8').trim().split('\n').filter(Boolean).map(row=>JSON.parse(row).id):[])
try{
 clone()
 const A=await load(tmp),original=await load(source)
 select(A,VANILLA)
 for(const arena of [true,false]){
  const reference=play(original,'СВЕРКА-5','hammer',arena,true),sample=play(A,'СВЕРКА-5','hammer',arena,true)
  const {q,extra,...lhs}=reference,{q:q2,extra:e2,...rhs}=sample
  assert.deepEqual(lhs,rhs)
 }
 for(const trial of study()){
  if(finished.has(trial.id))continue
  select(A,trial.mask,trial.patch)
  const result=play(A,trial.seed,trial.gun,trial.duel,trial.shop,kind==='stress')
  if(trial.kind==='check'){
   const {extra,q,...left}=play(original,trial.seed,trial.gun,trial.duel,trial.shop)
   const {extra:slack,q:casts,...right}=result
   assert.deepEqual(left,right)
  }
  console.log(JSON.stringify({...trial,...result}))
 }
}finally{
 // Exclusively the single directory created by this invocation.
 rmSync(tmp,{recursive:true,force:true})
}
