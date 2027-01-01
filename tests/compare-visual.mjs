// Run from the 4.0 directory. Pass a local 3.0 source directory, never
// a browser profile. This comparison does not call either save writer.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const current=fileURLToPath(new URL('../',import.meta.url))
const before=resolve(process.argv[2]||join(current,'../VOIDWAKE-3D'))
assert.notEqual(resolve(current),before,'Expected a separate VOIDWAKE 3.0 directory')
assert.match(readFileSync(join(before,'index.html'),'utf8'),/application-version" content="3.0"/)
const totals={ticks:0,rooms:0,graphs:0,layouts:0,probes:0,events:0,gate:0,legacy:0,checkpoints:0,shots:0}
const log=x=>console.log(JSON.stringify(x))
const clone=structuredClone
const digest=createHash('sha256')
const bytes=p=>readFileSync(p)
const files={}
for(const dir of ['assets/audio','data','vendor']){
 const list=root=>readdirSync(join(root,dir),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('.')).map(f=>join(f.parentPath,f.name).slice(join(root,dir).length+1)).sort()
 files[dir]=list(before)
 assert.deepEqual(files[dir],list(current),dir)
}
files.src='ai annex audio controls discovery firearms flightHints intents labScenario map reactions renderScale rescue rhythm room run salvage save sim walking workshop world'.split(' ').map(x=>x+'.js')
files.tests=['choices.js','pilot.js','fieldwork.js']
for(const [dir,items] of Object.entries(files))for(const f of items){
 const local=bytes(join(current,dir,f))
 assert.ok(local.equals(bytes(join(before,dir,f))),dir+'/'+f)
 digest.update(dir+'/'+f+'\n').update(local)
}
log({identical:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,v.length])),sha256:digest.digest('hex')})
async function engine(root){
 const entries=await Promise.all('src/run src/sim src/discovery src/save src/scout src/room data/gear data/events data/transmissions tests/choices tests/fieldwork'.split(' ').map(file=>import(pathToFileURL(join(root,file+'.js')))))
 return Object.assign({},...entries)
}
const [a,b]=await Promise.all([engine(before),engine(current)])
const engines=[a,b],both=fn=>engines.map(fn)
const equal=(pair,why)=>{
 const old=JSON.stringify(pair[0]),live=JSON.stringify(pair[1])
 if(old!==live)assert.deepEqual(JSON.parse(old),JSON.parse(live),why)
 return pair[0]
}
const compare=(fn,why)=>equal(both(fn),why)
for(const f of ['profile-2.1','routes-2.1']){
 const raw=JSON.parse(readFileSync(new URL('./fixtures/'+f+'.json',import.meta.url)))
 for(const q of Array.isArray(raw)?raw:[raw]){
   const str=JSON.stringify(q.profile||q)
   compare(k=>k.parse(str),f+' '+(q.id||'pilot'))
   totals.legacy++
 }
}
for(const v of a.events)for(const choice of [0,1])for(const funded of [false,true]){
 compare(k=>{
  const r=k.start('РЕШЕНИЕ','vanguard','blade')
  Object.assign(r,{stage:'event',node:{id:'3-2'},sector:v.sector??2,depth:3,event:v.id,
   find:'wing',gunFind:'rifle',hp:funded?91:1,parts:funded?8:0,credits:funded?700:0,mods:['edge','prism']})
  const result=k.outcome(r,k.events.find(e=>e.id===v.id).options[choice][1])
  return [result,k.chooseEvent(r,choice),r]
 },v.id+' / '+choice)
 totals.events++
}
for(let mask=0;mask<32;mask++)for(const rescued of [0,1])for(const secrets of [0,1])for(const records of [0,1,2])for(const stage of ['map','victory']){
 compare(k=>{
   const r={stage,records,rescued,secrets,log:k.fragments.filter((_,i)=>mask&(1<<i))}
   return [k.access(r),[0,1,2,3].map(i=>{
    const row=clone(r)
    return [k.chooseEnding(row,i),row.ending]
   })]
 },'Доступ к эпилогам')
 totals.gate+=4
}
const seen=new Set(),stages=new Set(),paths=new Set(),foes=new Set(),attacks=new Set()
function snapshot(s){
 const w=s.world
 return [s.layout,s.kind,s.task,s.obstacles,s.start,s.door,s.terminal,s.secret,
  w?[w.id,w.name,w.sign,w.mirror,w.tiles,w.sites,w.goals,w.lanes]:null,s.spawns,s.items,s.p,s.kit]
}
for(let i=0;i<60;i++)for(let sector=0;sector<5;sector++){
 const seed='СЕТЬ-'+i
 const graph=compare(k=>{
   const r=k.start(seed,'vanguard','blade',i%11)
   r.sector=sector
   return k.route(r)
 },'Граф '+seed)
 totals.graphs++
 const rooms=both(k=>{
   const r=i%2?k.trip(sector,seed):k.start(seed,'sniper','rifle',i%11)
   if(!r.roam){
    const row=graph[(i/2)%8]
    r.node=clone(row[i%row.length]);r.sector=sector;r.depth=r.node.depth
   }
   return k.encounter(r)
 })
 const s=rooms[0]
 equal(rooms.map(snapshot),'Палуба '+seed)
 totals.layouts++
 if(s.world){
   paths.add(s.world.id)
   for(const tile of s.world.tiles)for(const shift of [0,2.52,2.99,3.01]){
     const x=tile.x+shift,z=tile.z-shift*.5
     equal(rooms.map(o=>[o.world.floor(x,z),o.blocked({x,z},o.p.r),o.world.tileAt(x,z)?.key]),'Коллизия')
     totals.probes++
   }
 }
}
assert.equal(paths.size,12)
log({plans:[...paths].sort((a,b)=>a-b),...totals})

// Each engine calculates the same command in its own object space. Only
// coordinates go into the trace, never a reference to the other engine.
const compact=i=>[i.x,i.z,i.aim?.x,i.aim?.z,i.fire,i.alt,i.use,i.tapUse,i.dash,i.skill,i.res,i.reload]
function state(s){
 return [s.t,s.p,s.kit,s.done,s.stop,s.received,s.dealt,s.wave,s.kills,s.perfect,s.shots,s.hits,s.target?.hp,s.complete,s.failed,
   s.enemies.map(e=>[e.type,e.r,e.x,e.z,e.a,e.hp,e.cycle,e.action,e.wind,e.recover,e.cd,e.stun,e.weak,e.variant,e.phase,e.protected,e.frozen,e.burn,e.poison,e.death,e.jump]),
   s.bullets.map(v=>[v.x,v.z,v.vx,v.vz,v.r,v.friend,v.time,v.dmg,v.shot]),
   s.warns.map(o=>[o.kind,o.x,o.z,o.r,o.a,o.arc,o.width,o.time,o.delay]),
   s.effects.map(v=>[v.kind,v.x,v.z,v.r,v.time]),s.spawns.map(v=>[v.type,v.x,v.z,v.time])]
}
function play(runs,limit,survey=false,controls=null){
 const [x,y]=both((k,i)=>k.encounter(runs[i]))
 const trips=[{},{}]
 const key=x.run.seed+' '+x.sector+' '+x.run.node.id
 equal([snapshot(x),snapshot(y)],key+' старт')
 totals.rooms++
 for(let n=0;n<limit&&!x.done;n++){
  const input=(k,s,j)=>{
   const cmd=controls?controls(n):k.deliberate(s)
   return survey?k.fieldSurvey(s,cmd,trips[j]):cmd
  }
  const i=input(a,x,0),j=input(b,y,1)
  equal([compact(i),compact(j)],key+' ввод '+n)
  a.tick(x,i);b.tick(y,j)
  equal([state(x),state(y)],key+' такт '+n)
  totals.ticks++
  for(const e of x.enemies){
   foes.add(e.type)
   if(e.wind)attacks.add(e.boss?e.type+'/'+e.phase:e.type)
  }
  if(n%120===0||x.done){
   equal([x.stats,y.stats],key+' статистика')
   equal([x.discovery,y.discovery],key+' находки')
  }
 }
 totals.shots+=x.shots
 equal([x.stats,y.stats],key+' конец')
 return [x,y]
}
for(let idx=0;idx<a.weapons.length;idx++){
 const weapon=a.weapons[idx],role=a.roles[idx%6]
 const runs=both(k=>{
  const r=k.start('СТЕНД-'+idx,role.id,weapon.id)
  r.sector=idx%5;r.node=k.route(r).at(-1)[0];r.depth=r.node.depth;r.stage='battle'
  r.charge=100;r.mods=k.modules.slice(4*idx,4*idx+10).map(m=>m.id)
  return r
 })
 const [s]=play(runs,750)
 seen.add(s.weapon.id)
}
assert.equal(seen.size,11)
log({weapons:[...seen],ticks:totals.ticks})

let completed=0,orders=0
for(const [idx,role] of a.roles.entries()){
 const seed=idx===0?'ЛАБ-2':'ЛАБ-1',search=idx===0
 const core=search&&process.argv.includes('--core-fixture')
 const saves=both(k=>k.fresh())
 const runs=both((k,i)=>saves[i].run=k.start(seed,role.id,role.weapon))
 const trail=[]
 const r=runs[0],startTick=totals.ticks
 while(r.stage==='map'&&r.cleared<40){
   const opt=compare((k,i)=>{
     k.prepareRoute(runs[i])
     const path=k.options(runs[i])
     const station=core&&runs[i].records<2&&path.find(n=>n.kind==='signal')
     return station?[station.id,false]:k.chooseNode(runs[i],path)
   },'Выбор отсека')
   engines.forEach((k,i)=>k.enter(runs[i],...opt))
   equal(runs,'Переход')
   const cases=play(runs,14400,search)
   const s=cases[0]
   assert.ok(s.done,seed+' '+r.role+' '+r.node.kind+' timeout')
   stages.add(r.node.kind)
   trail.push([r.node.id,s.kind,s.kills,s.done])
   engines.forEach((k,i)=>{
     const q=runs[i],room=cases[i]
     k.bank(room)
     if(room.done!=='death'&&room.found&&!q.looted){
       q.looted=true;q.credits+=45;q.research++;q.secrets++
     }
     if(s.done==='terminal'){
       q.visited=true;q.time+=room.t
       if(!(core&&q.node.kind==='signal'&&k.chooseEvent(q,0)))k.peaceful(q,true)
     }else k.resolve(room)
   })
   if(r.forged)orders++
   equal(runs,'Результат и предложения')
   engines.forEach((k,i)=>{
     const q=runs[i]
     if(q.stage==='reward')k.selectCard(q)
     else if(q.stage==='failed')k.advance(q)
   })
   equal(runs,'Инвентарь и выбор награды')
   if(r.stage==='map'){
     compare((k,i)=>k.parse(JSON.stringify(saves[i])),seed+' серия контрольных точек')
     totals.checkpoints++
   }
 }
 const win=r.stage==='victory'
 if(win){
   compare((k,i)=>k.parse(JSON.stringify(saves[i])),seed+' сохранение у ядра')
   totals.checkpoints++
   assert.equal(r.cleared,40);completed++
   if(core){
    writeFileSync(join(current,'tests/fixtures/core.json'),JSON.stringify(saves[1])+'\n')
    log({core:seed,signals:r.log.length,records:r.records,secrets:r.secrets,rescued:r.rescued,open:[0,1,2,3].map(i=>engines[1].chooseEnding(clone(runs[1]),i))})
   }
   for(const i of [0,1,2,3])compare((k,j)=>{
     const save=clone(saves[j])
     if(!k.chooseEnding(save.run,i))return false
     const summary=k.finish(save,save.run)
     delete summary.date
     return save
   },'Вариант финала '+i)
 }
 const report=compare((k,j)=>{
    const row=k.finish(saves[j],runs[j])
    delete row.date
    return row
 },'Итог забега')
 equal(saves,'Профиль')
 if(search&&win)assert.equal(report.echoes.length,5,'Не все сигналы доставлены')
 log({seed,role:role.id,ticks:totals.ticks-startTick,cleared:r.cleared,kills:r.kills,win,echoes:report.echoes,
   trajectory:createHash('sha256').update(JSON.stringify(trail)).digest('hex')})
}
assert.ok(completed>0)
log({completed,orders,types:[...stages],encountered:[...foes],attacks:[...attacks].sort(),...totals,ok:true})

