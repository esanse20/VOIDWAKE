// Local, read-only packaging check. One folder, including both galleries.
// Uses the supplied inventory to catch incomplete extraction or accidental edits.
import assert from 'node:assert/strict'
import {readFileSync,statSync,lstatSync,realpathSync,accessSync,constants} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,resolve,dirname,relative,isAbsolute} from 'node:path'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)))
const galleryName='gallery',appName='VOIDWAKE-3D-9.1'
const other=join(root,galleryName)
assert(!lstatSync(other).isSymbolicLink()&&statSync(other).isDirectory(),'Missing release gallery')
const read=name=>JSON.parse(readFileSync(join(root,'tests/results/7.0',name+'.json'),'utf8'))
const recent=name=>JSON.parse(readFileSync(join(root,'tests/results/8.0',name+'.json'),'utf8'))
const {files,release,entry:launcher,url}=JSON.parse(readFileSync(join(root,'tests/checksums91.json'),'utf8'))
assert.equal(release,'9.1')
assert.equal(launcher,'Играть.command')
assert.equal(url,'http://127.0.0.1:8811/')
assert.ok(readFileSync(join(root,'index.html'),'utf8').includes('name="application-version" content="9.1"'))
assert.ok(readFileSync(join(root,'server.py'),'utf8').includes('VOIDWAKE3D_PORT", 8811'))
const sizes=new Map(files.map(([k,n,sha])=>[k,[n,sha]]))
const seen=new Set()
let size=0,app=0,media=0
for(const [path,bytes,expected]of files){
 const [first,...parts]=path.split('/')
 assert(first===appName&&parts.length&&parts.every(p=>p&&!p.startsWith('.')&&!p.includes('\\')),path)
 const base=root
 const entry=resolve(base,...parts)
 const rel=relative(base,realpathSync(entry))
 assert(rel&&!rel.startsWith('..')&&!isAbsolute(rel)&&!lstatSync(entry).isSymbolicLink(),path)
 assert(!seen.has(path),path)
 seen.add(path)
 const data=readFileSync(entry)
 assert.equal(data.length,bytes,path)
 assert.equal(createHash('sha256').update(data).digest('hex'),expected,path)
 size+=bytes
 if(parts[0]===galleryName||parts[0]==='guide')media++
 else app++
}
assert(app>0&&media>0)
const demos=files.filter(([path])=>path.startsWith(appName+'/guide/demos9/'))
assert.equal(demos.length,57)
await import('../guide/cards8.js')
for(const id of Object.keys(globalThis.ProtocolLessons.cards)){
 const key=appName+'/guide/demos9/'+id+'.mp4'
 assert.ok(sizes.get(key)?.[0]>16000,key)
}
for(const file of ['assets/art/dock9.webp','assets/plates/alloys9.png','assets/matter9.png','src/matter9.css','src/patrol9.js','src/darkMorph9.js','report.html','PROGRESS.md'])assert.ok(seen.has(appName+'/'+file),file)
for(const v of recent('assets').filter(v=>v.path.startsWith('assets/')))assert.deepEqual(sizes.get(appName+'/'+v.path),[v.bytes,v.sha256],v.path)
// A missing or silently replaced music file must not slip through even
// after a manifest refresh. The complete reference is also shipped.
const old=JSON.parse(readFileSync(join(root,'tests/results/6.0/assets.json'),'utf8'))
const audio=old.filter(v=>v.path.startsWith('assets/audio/'))
assert.ok(audio.length>0)
for(const v of audio)assert.deepEqual(sizes.get(appName+'/'+v.path),[v.bytes,v.sha256],v.path)
for(const name of ['report.html','README.md','CHANGELOG.md','MIGRATION.md','BALANCE.md','QA.md','PERFORMANCE.md','RELEASE.md',
 'PROGRESS.md','ROADMAP.md','DEVELOPMENT7.md','GEAR7.md','guide/report7.css','guide/report7.js','guide/readings7.js','guide/index.html','guide/deck.js','guide/echo.json','tests/results/7.0/performance.json',
 'tests/results/7.0/raw/soak6.jsonl.gz','tests/results/7.0/raw/soak7.jsonl.gz','tests/results/7.0/raw/native7.json',
 'tests/results/7.0/raw/graduate7.json','tests/results/7.0/raw/signals7.json','tests/results/7.0/raw/soak-intermediate7.jsonl.gz',
 'tests/results/7.0/crowd.json','tests/results/7.0/buffers.json','tests/results/7.0/hull-test.json','tests/results/7.0/raw/reverse6.json','tests/results/7.0/raw/reverse7.json',
 'tests/results/7.0/routes.jsonl.gz','tests/results/7.0/novice.jsonl.gz','tests/results/7.0/isolated.jsonl.gz','tests/results/7.0/mixed.json',
 'tests/results/7.0/precursor.jsonl.gz','tests/results/7.0/no-uplink.jsonl.gz','tests/results/7.0/pursuit.json',
 'tests/results/7.0/stride.jsonl.gz','tests/results/7.0/plates/ui-combined7.png',
 'tests/results/7.0/flights.json','tests/results/7.0/complete7.txt','tests/results/7.0/instruments7.txt','tests/results/7.0/instrumentsFinal.txt',
 'tests/results/7.0/projection.json','tests/results/7.0/readback.json','tests/results/7.0/trialRoute7.txt','tests/results/7.0/poses.json',
 'tests/results/7.0/figures.json','tests/results/7.0/hazards.json','tests/results/7.0/docking.json','tests/results/7.0/storm.json',
 'tests/forward7.mjs','src/main.js','src/roomPrep7.js','src/formation7.js','src/director7.js']){
 assert(seen.has(appName+'/'+name),name)
}
for(const name of ['ARENAS8.md','MOTION8.md','ECONOMY8.md','AUDIT8.md','protocol8/lessons.html','protocol8/navigation.html','protocol8/arena8.svg','protocol8/screens/index.html','motion8/index.html','tests/results/8.0/arena-area.json','tests/results/8.0/pressure/summary.json','tests/results/8.0/performance.json','tests/results/8.0/regression.json'])assert(seen.has(appName+'/'+name),name)
assert.equal(files.filter(([path])=>path.startsWith(appName+'/motion8/')&&path.endsWith('.mp4')).length,12)
assert.equal(recent('strategies').length,3)
const tests8=recent('regression'),measure8=recent('performance')
assert.ok(tests8.node>=953&&tests8.chrome===Object.keys(tests8.status).length)
assert.ok(Object.values(tests8.status).every(code=>code===0))
for(const key of ['8.0 entry','8.0 returns7','8.0 handover8','8.0 notice8','8.0 duty8','8.0 cards8','8.0 finals','8.0 peak8','8.0 wave8','7.0 hitch7','8.0 hitch7'])assert.equal(tests8.status[key],0,key)
for(const q of ['1','2']){
 const set=['7','8','peak'].map(key=>measure8[key].crowd[q])
 assert.deepEqual(set.map(r=>r.live),[10,10,12])
 assert.ok(set.every(r=>r.frame.n===300&&r.gpu.n===300))
 for(const row of set)assert.deepEqual(row.render,set[0].render)
}
assert.equal(measure8.peak.seeds.length,4)
assert.ok(measure8.peak.seeds.every(r=>r.peak===12&&!r.lost))
assert.ok(measure8.peak.repeat.length===6&&measure8.peak.repeat.every(r=>!r.lost))
assert.ok(measure8.power.length>5&&new Set(measure8.power.map(r=>[r.adapter,r.profile,r.lowPower].join('/'))).size===1)
assert.ok(recent('arena-area').samples.length===400)
assert.equal(recent('paths').issues.length,0)
assert.equal(recent('paths').total,100)
assert.equal(recent('hazards').length,24)
assert.equal(files.filter(([path])=>path.startsWith(appName+'/protocol8/screens/')&&path.endsWith('.webp')).length,76)
const images=JSON.parse(readFileSync(join(root,'guide/echo.json'),'utf8'))
const methods=new Set(images.filter(f=>f.id.startsWith('move-')).map(f=>f.id))
assert.equal(methods.size,40)
for(const f of images){
 assert.equal(f.edition,'7.0')
 assert.ok(f.title&&f.caption&&f.group&&f.kind)
 for(const dir of ['plates/','plates/small/'])assert.ok(seen.has(appName+'/guide/'+dir+f.id+'.webp'))
}
for(const scene of ['reactor','dorm','threshold','boss0','deck','reward','report']){
 for(const v of [6,7])assert.ok(seen.has(appName+'/tests/results/7.0/plates/compare-'+scene+v+'.webp'))
}
const timing=read('performance')
for(const v of ['6.0','7.0']){
 const a=timing[v].soak
 assert.ok(a.summary.elapsed>=1800000&&a.summary.win>=2&&a.rooms>=80)
 assert.ok(a.recover.some(r=>r.recovered)&&!a.hidden)
}
const evidence=read('power')
assert.ok(evidence.earlier.some(i=>i.adapter)&&evidence.final.length>=2)
const samples=['stressPolish7','longFinal','stressMatched6','longMatched6','reverse6','reverse7','crowd6','crowd7']
for(const tag of samples){
 const data=evidence.final.filter(r=>r.sample===tag)
 assert.ok(data.length>=2&&data.every(r=>r.adapter===false&&r.profile==='Battery Power'&&r.lowPower===false),tag)
}
for(const v of ['6.0','7.0']){
 const {session,reverse,soak}=timing[v]
 assert.equal(session.rooms,17)
 assert.deepEqual(session.games,reverse.games)
 assert.equal(soak.rooms,120)
 assert.equal(soak.summary.count,3)
 const group=read('crowd')[v]
 assert.deepEqual(group.map(r=>r.quality),[1,2,2,1])
 for(const scene of group){
  assert.ok(scene.live===10&&scene.visible===10&&scene.marks.length===10&&scene.aa)
  assert.ok(scene.frames.length===150&&scene.frames.every(r=>r[4]>0)&&scene.gpu.length===150)
  assert.deepEqual(scene.buffer,scene.quality===1?[1800,1028,1800,1028]:[2880,1645,2880,1645])
 }
 const {items,soak:heap}=read('buffers')[v]
 assert.deepEqual(soak.memoryProbes.filter(i=>i.label.startsWith('menu ')).map(r=>r.buffers),
  heap.map(n=>Number((n/1048576).toFixed(2))))
 assert.equal(items.filter(r=>r.point==='rest'&&r.silent&&r.music.length===1&&!r.air.length).length,6)
}
const masks=read('hull-test')
assert.equal(masks.items.length,15)
assert.ok(masks.items.every(i=>i.restoredDiff===0&&(!i.control||i.control.restoredDiff===0)))
const orders=read('volley').rows
assert.equal(orders.length,15)
for(const sector of [1,2,3,4,5]){
 const rows=orders.filter(d=>d.sector===sector)
 assert.equal(rows.length,3)
 assert.ok(rows.some(d=>d.policy==='reserve'&&d.used>0&&d.first<2.4))
}
const watch=read('pursuit')
assert.equal(watch.pursuit.after.n,watch.pursuit.after.ready)
assert.equal(watch.approach.after.wait10,0)
const issued=read('raw/graduate7'),secret=read('raw/signals7')
for(const flight of [read('raw/native7'),issued,secret]){
 assert.equal(flight.states.length,40)
 assert.ok(flight.manual&&!flight.mixed&&flight.report.win&&flight.report.bosses===5)
}
assert.equal(issued.report.receipt7.owned,25)
assert.equal(secret.report.ending,3)
assert.equal(secret.report.echoes.length,5)
const voyages=gunzipSync(readFileSync(join(root,'tests/results/7.0/routes.jsonl.gz'))).toString('utf8').trim().split('\n').map(line=>JSON.parse(line))
assert.equal(voyages.length,1280)
assert.equal(voyages.filter(v=>v.won).length,read('routes').all.victory)
assert.equal(read('tempo').all.nodes,voyages.reduce((n,v)=>n+v.stops.length,0))
const baseline=read('full-browser')
assert.equal(baseline.total,24)
assert.equal(baseline.passed,baseline.total)
const {release6,release7,passed}=read('coverage')
assert.deepEqual(release6.full,baseline.checks.map(q=>q.scenario))
for(const series of ['quick','cabin','six','proof','performance6'])assert.ok(release6[series]?.length)
for(const series of ['echo','durability','endurance','pilot7','suits7','audit7','reportData','presentation','shading7','buffers7','crowd7'])assert.ok(release7[series]?.length)
for(const group of [...Object.values(release6),...Object.values(release7)]){
 for(const cmd of group)assert.equal(passed[cmd]?.code,0,cmd)
}
const projection=read('projection')
for(const x of [projection.after.gl,projection.after.cpu.small.total,projection.after.cpu.wide.total]){
 assert.equal(x.miss+x.leak,0)
}
assert.equal(projection.before.gl.points,projection.after.gl.points)
assert.equal(projection.after.cpu.wide.total.fields,3168)
const cross=read('readback')
assert.deepEqual(cross.chrome,cross.withHUD)
assert.equal(cross.different.isolated,0)
assert.equal(cross.diffs.length,0)
const stress=read('hazards').filter(p=>p.id==='relay')
assert.equal(stress.length,2)
assert.ok(stress.every(p=>p.warnings>=10&&p.bars>=4&&p.conflicts.length===0))
const counted=read('drills7')
assert.equal(counted.length,206)
assert.equal(new Set(counted.filter(a=>a.tag==='pilot').map(a=>a.style)).size,20)
const practice=read('range7')
assert.equal(new Set(practice.map(a=>a.role)).size,10)
assert.equal(new Set(practice.map(a=>a.id)).size,11)
assert.ok(practice.every(a=>!a.gpuLost&&a.hits>0&&(!a.meter||a.meter.mismatch===0)))
const measure=read('stride').all
assert.equal(measure.pause.n,72)
assert.equal(measure.moving.n,measure.pause.n)
assert.equal(measure.moving.won-measure.pause.won,measure.gained-measure.lost)
assert(seen.has(appName+'/Играть.command'))
if(process.platform==='darwin')accessSync(join(root,'Играть.command'),constants.X_OK)
console.log('Совпали все файлы ведомости SHA-256')
console.log(JSON.stringify({release,app,media,bytes:size,checked:seen.size,audio:audio.length,frames:images.length,examples:methods.size}))
