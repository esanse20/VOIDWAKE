// Installed after load in an isolated tab. Never submit draws, advance a
// clock or dispatch controls. Timestamp each real stage.draw and the browser
// callbacks around it. CPU denotes JS + dispatch, not GPU completion.
export function installTrace(){
 performance.setResourceTimingBufferSize(8192)
 const {stage,g,bus}=qa,gl=stage.gl,C=gl.getContext()
 const before=stage.draw,started=performance.now(),families=new Set(),styles=new Set()
 const metadata=()=>({version:document.querySelector('[name=application-version]')?.content,userAgent:navigator.userAgent,
  gpu:C.getParameter(C.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||C.RENDERER),
  viewport:[innerWidth,innerHeight,devicePixelRatio],quality:stage.quality,buffer:[C.drawingBufferWidth,C.drawingBufferHeight],
  shadows:stage.shadows,particles:g.v.settings.particles,externalResources:performance.getEntriesByType('resource').filter(e=>e.name.startsWith('http')&&new URL(e.name).origin!==location.origin).length})
 const round=n=>+n.toFixed(3)
 const mem=()=>({geo:gl.info.memory.geometries,tex:gl.info.memory.textures,programs:gl.info.programs?.length||0,
   actors:stage.actorPool.size,bodies:[...stage.actorPool.values()].reduce((v,z)=>v+z.length,0),
   pool:stage.fx.length,cache:stage.env?.cache?.size||0,active:stage.root?.children.filter(x=>x.visible).length||0})
 const newRows=()=>({intervals:[],all:[],cpu:[],events:[],slow:[],tasks:[],visits:[],samples:[],losses:[],
   peaks:{units:0,rounds:0,fx:0,warnings:0},calls:0,triangles:0,drawn:0,sim:0})
 let log=newRows(),previous=0,stamp=0,last=null,room=null,cell,serial=0,live=true,label='title'
 const since=()=>round(performance.now()-started)
 const coords=()=>({ms:since(),room:serial,at:(g.r?.cleared??-1)+1,scene:label,t:round(g.sim?.t||0),page:g.page})
 const loss=e=>log.losses.push({...coords(),event:e.type})
 stage.canvas.addEventListener('webglcontextlost',loss)
 stage.canvas.addEventListener('webglcontextrestored',loss)
 const observer=new PerformanceObserver(list=>{for(const t of list.getEntries())log.tasks.push({start:round(t.startTime-started),ms:round(t.duration)})})
 if(PerformanceObserver.supportedEntryTypes.includes('longtask'))observer.observe({type:'longtask'})
 const major=new WeakSet(),moving=new WeakSet(),active=new WeakSet()
 function mark(q){
   const h=q.world?.complex,c=h?.current,events=[]
   if(room!==q){
    room=q;cell=null;serial++
    label=q.sector+'/'+q.kind+'/'+(q.task||'-')
    events.push('entry')
   }
   if(c&&c!==cell){
    events.push(!cell?'first':active.has(c)?'repeat':'cross')
    cell=c;active.add(c)
   }
   if(c)for(const d of c.ports){
    if(d.q<=0){moving.delete(d);continue}
    if(moving.has(d))continue
    moving.add(d)
    const type=[2,4,5].includes(d.kind)?'heavy':'door'
    if(d===watch)events.push(major.has(d)?'target-reopen':'target-open')
    events.push((major.has(d)?'revisit-':'')+type+'-'+d.kind);major.add(d)
   }
   for(const e of q.enemies)if(!e.death&&!families.has(e.type)){events.push('enemy-'+e.type);families.add(e.type)}
   for(const f of q.effects)if(!styles.has(f.kind)){events.push('fx-'+f.kind);styles.add(f.kind)}
   return events
 }
 let render,lastSize=-1,previousRoom,watch
 stage.draw=function(s,dt,a){
  if(g.page!=='battle')return before.call(this,s,dt,a)
  const events=mark(s)
  const t=performance.now(),result=before.call(this,s,dt,a)
  const cost=performance.now()-t,v=log.peaks
  const size=stage.env?.cache?.size||0
  if(s===previousRoom&&size>lastSize)events.push('prepared')
  lastSize=size;previousRoom=s
  const p={serial,cost,events,visiting:cell?.id||'',task:g.page}
  if(events.length){
    const row={...coords(),tags:events,cpu:round(cost),cell:p.visiting,...mem()}
    log.events.push(row)
    if(events.includes('entry')||events.includes('repeat')||events.includes('cross'))log.visits.push([row.ms,row.room,p.visiting,row.geo,row.tex,row.programs,row.cache,events.includes('repeat')])
    p.row=row
  }
  v.units=Math.max(v.units,s.enemies.length);v.rounds=Math.max(v.rounds,s.bullets.length)
  v.fx=Math.max(v.fx,s.effects.length);v.warnings=Math.max(v.warnings,s.warns.length)
  log.calls+=gl.info.render.calls;log.triangles+=gl.info.render.triangles;log.drawn++
  log.cpu.push(Math.round(cost*1000));log.sim=round(s.t)
  render=p
  return result
 }
 let count=0,lastEvent=null
 function sampleFrame7(t){
  if(!live)return
  const delta=t-previous,screen=g.page
  if(previous&&delta>0){
   const usec=Math.round(delta*1000)
   log.all.push(usec)
   if(render&&last&&last.serial===render.serial&&screen==='battle')log.intervals.push(usec)
   if(render?.row)render.row.before=round(delta)
   if(last?.row)last.row.after=round(delta)
   if(delta>25||render?.cost>25){
     log.slow.push({...coords(),duration:round(delta),game:!!(render&&last?.serial===render.serial),previous:stamp,
      cpu:round(render?.cost||0),cpuBefore:round(last?.cost||0),around:lastEvent?.tags||[],distance:lastEvent?round(since()-lastEvent.ms):-1,
      tags:render?.events||[]})
   }
  }
  if(render?.row)lastEvent=render.row
  if(count++%180===0)log.samples.push({...coords(),...mem(),hidden:document.hidden,lost:gl.getContext().isContextLost()})
  previous=t;last=render;render=null;stamp=screen
  requestAnimationFrame(sampleFrame7)
 }
 requestAnimationFrame(sampleFrame7)
 window.trace7={
  watch(door){watch=door},
  take(final=false){
   const out=log
   log=newRows()
   if(final){
    observer.disconnect();live=false;stage.draw=before
    stage.canvas.removeEventListener('webglcontextlost',loss)
    stage.canvas.removeEventListener('webglcontextrestored',loss)
   }
   return {elapsed:since(),location:coords(),silent:bus.ctx?window.testOutputGain(bus.ctx)===0:null,resources:mem(),...out}
  },
  summary:()=>({...metadata(),families:[...families],fx:[...styles],elapsed:since(),...mem()})
 }
 return metadata()
}
