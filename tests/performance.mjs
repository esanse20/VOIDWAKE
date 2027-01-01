// Offline report for the JSONL captures. FPS probes and GPU instrumentation
// deliberately run separately. Times that overlap should never be summed.
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]||fileURLToPath(new URL('./results/3.0',import.meta.url))
const read=name=>{
 const p=join(dir,name+'.jsonl')
 return existsSync(p)?readFileSync(p,'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x)):[]
}
const round=v=>Math.round((v+1e-8)*100)/100
const sum=(a,f=x=>x)=>a.reduce((s,v)=>s+f(v),0)
const max=(a,k)=>Math.max(...a.map(v=>v[k]))
const sorted=(a,k)=>a.map(v=>v[k]).sort((l,r)=>l-r)
const avg=(a,k)=>round(sum(a,x=>x[k])/a.length)
function median(a,k){
 const all=sorted(a,k)
 return round((all[Math.floor(a.length/2)]+all[Math.floor((a.length-1)/2)])/2)
}
const timing=[]
for(const name of ['base-time','current-time','current-matched','ship-time','ship-matched','prior-time','final-time','final-matched']){
 const [meta,...a]=read(name)
 if(!a.length)continue
 for(const skip of [0,8]){
  const list=a.slice(skip)
  timing.push({name,n:list.length,requests:meta.requests,kiB:meta.kb,load:meta.load,
   start:a[0].first,first:median(list,'first'),p95:sorted(list,'first')[Math.ceil(list.length*.95)-1],
   build:median(list,'build'),submit:median(list,'submit'),next:median(list,'next'),
   calls:median(list,'calls'),tri:median(list,'tri')})
 }
}
console.table(timing)
const plans=name=>read(name).slice(1).map(v=>[v.sector,v.kind,v.plan,v.tiles])
for(const match of ['current-matched','ship-matched','prior-time','final-matched']){
 const planned=[plans('base-time'),plans(match)]
 if(planned.every(g=>g.length))assert.deepEqual(...planned,'Classic plans do not match')
}
const normal=[],budget=[]
for(const name of ['base-fps','current-fps','garden-repeat','base-retina','current-retina','base-cost','current-cost','cost-repeat','base-cost-repeat','ship-fps','retina-limit','retina-adaptive','retina-cost','final-fps','prior-fps','final-classic']){
 const [meta,...list]=read(name)
 for(const v of list){
  const scene={name,key:v.key,plan:v.plan,w:v.w,dpr:v.dpr??meta.dpr,size:v.canvas.join('×'),quality:v.rendererQuality}
  if(v.jsMs){
   const {jsMs:j,gpuMs:g}=v
   budget.push({...scene,js:j.mean,p95js:j.p95,gpu:g?.mean,p95gpu:g?.p95,jsN:j.n,gpuN:g?.n})
  }else normal.push({...scene,frames:v.n,fps:v.fps[0],p95:v.rafMs[2],max:v.rafMs[4],over25:v.over25,over50:v.over50,
   calls:round(v.calls[0]),tri:Math.round(v.triangles[0]),long:v.reported?.length,
   buffers:v.buffers?.map(f=>f[1]).join('→')})
 }
}
console.table(normal)
console.table(budget)
// Compare the two release captures by room ID and by the actual elapsed time.
// The second 3.0 pass uses the old 2.1 layouts including their original tile counts.
const timingBefore=read('prior-time').slice(1)
if(timingBefore.length){
 const checks=[]
 assert.equal(timingBefore.length,48)
 for(const name of ['final-time','final-matched']){
  const now=read(name).slice(1)
  if(!now.length)continue
  assert.deepEqual(now.map(q=>[q.index,q.kind,q.sector]),timingBefore.map(q=>[q.index,q.kind,q.sector]))
  const old=median(timingBefore,'first'),value=median(now,'first')
  checks.push({name,old,value,improvement:round(100*(1-value/old)),faster:now.filter((q,i)=>q.first<timingBefore[i].first).length,
    different:now.filter((q,i)=>q.plan!==timingBefore[i].plan).length})
 }
 console.table(checks)
}
const sessions=['prior-fps','final-fps','final-classic'].map(tag=>[tag,read(tag).slice(1)])
if(sessions.every(([,data])=>data.length)){
 const signature=rows=>rows.map(v=>[v.key,v.w,v.h,v.seed,v.sector,v.room,v.role,v.weapon,v.rendererQuality])
 const layout=rows=>rows.map(v=>[v.plan,v.tiles])
 for(const [,rows] of sessions.slice(1))assert.deepEqual(signature(sessions[0][1]),signature(rows))
 assert.deepEqual(layout(sessions[0][1]),layout(sessions[2][1]))
 console.table(sessions.map(([name,rows])=>{
  const frames=sum(rows,v=>v.n),ms=sum(rows,v=>v.wallMs),simulated=sum(rows,v=>v.gameMs)
  return {name,simulated,ratio:round(100*simulated/ms),scenes:rows.length,different:rows.filter((q,i)=>q.plan!==sessions[0][1][i].plan).length,frames,ms,average:round(1000*frames/ms),worstP95:Math.max(...rows.map(q=>q.rafMs[2])),
   peak:Math.max(...rows.map(q=>q.rafMs[4])),over25:sum(rows,v=>v.over25),over50:sum(rows,v=>v.over50)}
 }))
}
for(const name of ['landing-try','landing']){
 const land=read(name)
 if(!land.length)continue
 const modes=Object.groupBy(land,r=>r.mode)
 console.table(Object.entries(modes).map(([mode,list])=>({name,mode,n:list.length,
  first:median(list,'first'),second:median(list,'second'),draw:median(list,'draw'),
  mapP50:median(list,'mapMax'),mapMax:max(list,'mapMax'),over25:sum(list,q=>q.over25),unchanged:list.every(v=>v.sync)})))
}
for(const name of ['probe-mobs','probe-sizes','probe-crop','arrival']){
 const rows=read(name)
 if(!rows.length)continue
 console.table(Object.entries(Object.groupBy(rows,q=>q.mode)).map(([mode,list])=>{
  const switchTimes=list.flatMap(q=>q.profileLog.filter(r=>r[1]===mode).map(r=>({ms:r[4]})))
  return {name,mode,n:list.length,first:median(list,'firstCost'),mob:median(list,'mobCost'),
   maxMob:max(list,'mobCost'),over25:sum(list,q=>q.active.over25),over50:sum(list,q=>q.active.over50),
   switchMedian:switchTimes.length?median(switchTimes,'ms'):null,switchMax:switchTimes.length?max(switchTimes,'ms'):null}
 }))
}
for(const key of ['summit','summit-final']){
 const summit=join(dir,key+'.log')
 if(!existsSync(summit))continue
 const lines=readFileSync(summit,'utf8').trim().split(/\r?\n/)
 const scenes=lines.filter(x=>x.startsWith('{')).map(x=>JSON.parse(x))
 assert.ok(lines.at(-1).startsWith('PASS real time expedition'))
 assert.ok(scenes.length&&scenes.every(s=>s.render?.quality===2&&s.render?.dpr===2&&!s.lost))
 const measured=scenes.filter(q=>q.render.n>0)
 const group=list=>{
  const frames=sum(list,x=>x.render.n),ms=sum(list,x=>x.render.ms)
  return {scenes:list.length,frames,seconds:round(ms/1000),fps:round(frames*1000/ms),
   maxP95:Math.max(...list.map(q=>q.render.p95)),max:Math.max(...list.map(q=>q.render.max)),
   over25:sum(list,q=>q.render.over25),over50:sum(list,q=>q.render.over50),
   reduced:list.filter(q=>q.render.buffers.length>1).length,
   lowest:list.filter(q=>q.render.buffers.some(b=>b[1]===2160)).length}
 }
 console.log(key,JSON.stringify(group(measured)))
 console.table(Object.entries(Object.groupBy(measured,s=>s.sector+1)).map(([sector,list])=>({sector,...group(list)})))
 const row=s=>({at:s.at,room:s.room,seconds:round(s.render.ms/1000),
   fps:s.render.fps,p95:s.render.p95,max:s.render.max,late:s.render.over50})
 console.log(key,'five lowest mean rates')
 console.table([...measured].sort((a,b)=>a.render.fps-b.render.fps).slice(0,5).map(row))
 console.table(measured.filter(q=>q.render.over50||q.render.buffers.length>1).map(q=>({at:q.at,room:q.room,
  fps:q.render.fps,max:q.render.max,over50:q.render.over50,widths:q.render.buffers.map(v=>v[1]).join('→')})))
}
for(const tag of ['cadence','cadence-repeat']){
 const data=read(tag)
 if(!data.length)continue
 assert.deepEqual(data.map(v=>v.page),['menu','blank','menu-repeat'])
 assert.ok(data[1].elements===0&&data[1].blank&&data.every(v=>v.visibility==='visible'))
 console.log(tag+' · intervals without a battle')
 console.table(data)
}
const data=read('stress')
if(data.length){
 const a=data.filter(v=>Number.isInteger(v.index))
 const memory=a.filter(v=>v.heapMiB)
 const end=data.at(-1)
 function block(list){
  const frames=sum(list,x=>x.frames)
  return {n:list.length,frames,fps:round(frames*1000/sum(list,x=>x.intervalMs)),
   over25:sum(list,q=>q.over25),over50:sum(list,q=>q.over50),worst:max(list,'worst'),
   maxP95:max(list,'p95'),first:median(list,'first'),slowest:max(list,'first'),
   cpu:avg(list,'cpu'),gpu:list.some(q=>q.gpu==null)?null:avg(list,'gpu'),
   calls:avg(list,'calls'),tri:Math.round(avg(list,'tri'))}
 }
 console.log('stress',JSON.stringify({...block(a),elapsed:end.elapsed,finalGC:end.end===true,
  contextsLost:a.filter(q=>q.lost).length,accumulatedSeconds:round(sum(a,q=>q.time)),
  stopped:a.filter(v=>v.frozen).length,roles:new Set(a.map(v=>v.role)).size,weapons:new Set(a.map(v=>v.weapon)).size,
  kinds:new Set(a.map(v=>v.kind)).size,pairs:new Set(a.map(q=>q.role+'-'+q.weapon)).size}))
 console.log('peak samples',JSON.stringify(Object.fromEntries(['units','bullets','zones','warns','fx','pool','fxPool','cache','geo','tex','programs','active'].map(k=>[k,max(a,k)]))))
 console.table(Object.entries(Object.groupBy(a,r=>r.sector+1)).map(([sector,list])=>({sector,...block(list)})))
 console.table([...memory,end].map(v=>({scene:v.end?'end':v.index+1,t:v.elapsed,before:v.preMiB,after:v.heapMiB,
   external:v.externalMiB,roundTrip:v.gcWaitMs,nodes:v.nodes,events:v.listeners,
   geometries:v.geo,textures:v.tex,programs:v.programs,models:v.pool,visuals:v.fxPool})))
}
