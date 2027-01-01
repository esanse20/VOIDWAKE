import {collectFrameCosts} from './frame-cost.js'
import {js,send,close,wait,go,size} from './chrome.mjs';
import {writeFileSync,appendFileSync} from 'node:fs';
const path='./perf-default.txt',round=n=>Math.round(n*100)/100;
function record(o){const row=JSON.stringify(o);console.log(row);appendFileSync(path,row+'\n')}
const cases={
 first:{seed:'FPS-0',sector:0},
 garden:{seed:'FPS-82',sector:2},
 forge:{seed:'FPS-2',sector:3},
}
try{
 await go('?qa')
 const flags=process.argv.slice(2),dpr=flags.includes('--retina')?2:1,probe=flags.includes('--probe')
 await size(1440,810,dpr)
 const info=await js(`(()=>{
   const c=qa.stage.gl.getContext(),e=c.getExtension('WEBGL_debug_renderer_info')
   return {chrome:navigator.userAgent,dpr:devicePixelRatio,webgl:c.getParameter(c.VERSION),
    renderer:c.getParameter(e.UNMASKED_RENDERER_WEBGL),
    visibility:document.visibilityState,qualityDefault:qa.g.v.settings.quality}
 })()`)
 record({time:new Date().toISOString(),...info})
 if(flags.includes('--budget'))await js('('+collectFrameCosts.toString()+')()')
 const runs=flags.filter(x=>!x.startsWith('--'))
 if(!runs.length)runs.push('first:1440','first:2560','garden:1440','garden:2560','forge:1440','forge:2560')
 for(const spec of runs){
   const [key,W,Q='2',duration='7000',H,limit]=spec.split(':')
   const w=+W,h=H?+H:Math.round(w*9/16),def={...cases[key],quality:+Q,ms:+duration,fixedWidth:+limit||0,classic:flags.includes('--classic'),paired:flags.includes('--paired'),augmented:flags.includes('--augmented'),probe}
   await size(w,h,dpr)
   await wait(150)
   const result=await js(`(async()=>{
    const {g,stage,command}=qa, {seed,sector,quality,ms,fixedWidth,classic,paired,augmented,probe}=${JSON.stringify(def)};
    command('home')
    Object.assign(g.v.settings,{quality,auto:true,hold:true,particles:2})
    stage.resize(quality)
    if(fixedWidth){
      if(stage.resolution)stage.resolution.locked=true
      stage.gl.setPixelRatio(Math.min(stage.gl.getPixelRatio(),fixedWidth/innerWidth))
    }
    if(!g.v.roles.includes('engineer'))g.v.roles.push('engineer')
    command('new')
    Object.assign(g.c,{seed,role:sector?'engineer':'vanguard',weapon:sector?'rifle':'blade'})
    command('force')
    if(classic)g.v.run.classicDecks=true
    if(sector){
      const r=g.v.run
      r.sector=sector;r.mods=['wing','halo','drone','plate','twin','battery','mine','lava','prism','guard'];r.charge=100
      qa.render()
    }
    const {enter}=await import('./src/run.js')
    if(augmented){
     const r=g.v.run
     if(!r.contour)throw Error('Requires 5.0')
     r.protocols=['hounds','shift']
     r.specialty=sector?'skiff':'runner'
     r.mods=['wing','halo','drone','plate','twin','battery','mine','lava','prism','guard','dawn','dusk']
     r.charge=100
    }
    const start=performance.now()
    command('node:0-0')
    // Both endpoints board the same node. This one pass removes only
    // the 5.0 formations and mutations, never the active expedition rig.
    if(paired){
     const r=g.v.run
     enter(r,'0-0',false)
     if(!r.node)throw Error('Missing comparable node')
     delete r.node.formation;delete r.node.mutation
     command('resume')
    }else command('enter')
    if(g.page!=='battle')throw Error('Missing battle: '+g.page)
    const s=g.sim,k=g.v.settings.keys,shotAtStart=s.shots
    if(s.role.id!==(sector?'engineer':'vanguard')||s.weapon.id!==(sector?'rifle':'blade')||s.sector!==sector)throw Error('Incorrect equipment')
    const match={paired,augmented,task:s.task,mods:s.run.mods,level:s.level,spawns:s.spawns.map(v=>[v.type,v.x,v.z,v.time]),mutation:s.run.node.mutation||'',formation:s.run.node.formation||'',specialty:s.run.specialty||''}
    const input=(key,held)=>document.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code:k[key],bubbles:true}))
    const emit=key=>{input(key,true);input(key,false)}
    const dirs=['up','right','down','left']
    let prev=null,first=0,firstNpc=0,last,prevTs,started=0,t0=0,frames=[],startup=[]
    const gaps=[],long=[],observers=[],buffers=[]
    if(probe){
      for(const type of ['longtask','long-animation-frame']){
       if(!PerformanceObserver.supportedEntryTypes.includes(type))continue
       const obs=new PerformanceObserver(entries=>long.push(...entries.getEntries()))
       obs.observe({type});observers.push(obs)
      }
    }
    let framesAtStart=0,tap=0
    const press=dir=>{if(dir!==prev){if(prev)input(prev,false);if(dir)input(dir,true);prev=dir}}
    return await new Promise(resolve=>{
      const next=ts=>{
        const wall=performance.now(),elapsed=wall-start
        if(!first)first=elapsed
        if(!firstNpc&&s.enemies.length)firstNpc=elapsed
        const elapsedGame=s.t
        press(dirs[Math.floor(elapsedGame/.65)%4])
        if(elapsedGame>=1.55+tap*1.04){
          emit(['res','alt','dash','skill','alt','dash'][tap++%6])
        }
        const gl=stage.gl,r=gl.info.render
        const w=stage.renderWidth??gl.domElement.width,h=stage.renderHeight??gl.domElement.height
        if(buffers.at(-1)?.[1]!==w)buffers.push([Math.round(elapsed),w,h])
        if(prevTs!=null){
          const sample=[ts-prevTs,wall-last,r.calls,r.triangles,s.enemies.length,s.effects.length,s.bullets.length]
          if(!started)startup.push(sample);else frames.push(sample)
          if(probe&&started&&sample[0]>25)gaps.push({
           elapsedMs:Math.round(wall-started),frameMs:+sample[0].toFixed(2),wallMs:+sample[1].toFixed(2),
           gameTime:+s.t.toFixed(2),calls:r.calls,tri:r.triangles,effects:s.effects.length
          })
        }
        last=wall;prevTs=ts
        if(!started&&((firstNpc&&wall-start-firstNpc>=350)||elapsed>6500)){
          started=wall;t0=s.t;framesAtStart=r.frame;window.frameCosts?.begin()
        }
        if((!started||wall-started<ms)&&g.page==='battle')return requestAnimationFrame(next)
        press(null)
        const arr=a=>a.map(v=>Math.round(v*100)/100)
        const quant=(a,q)=>a[Math.max(0,Math.ceil(q*a.length)-1)]
        const summary=(rows,k)=>{
          const a=rows.map(f=>f[k]).sort((a,b)=>a-b)
          return arr([a.reduce((x,y)=>x+y,0)/a.length,quant(a,.5),quant(a,.95),quant(a,.99),a.at(-1)])
        }
        const fps=1000*frames.length/(wall-started)
        const [avg,p50,p95,p99,worst]=summary(frames,0)
        for(const obs of observers){long.push(...obs.takeRecords());obs.disconnect()}
        const observations=probe?{deciMs:frames.map(f=>Math.round(f[0]*10)),gaps,reported:long.filter(e=>e.startTime>=started).map(e=>({
          kind:e.entryType,elapsedMs:Math.round(e.startTime-started),duration:Math.round(e.duration),block:e.blockingDuration
        }))}:{}
        resolve({
          ...observations,match,buffers,fixedWidth,...window.frameCosts?.end(),dpr:devicePixelRatio,sector:s.sector,room:s.kind,seed,classic,plan:s.world?.id,tiles:s.world?.tiles.length,layout:s.layout,canvas:[w,h],backing:[gl.domElement.width,gl.domElement.height],
          rendererQuality:stage.quality,particles:g.v.settings.particles,role:s.role.id,weapon:s.weapon.id,
          page:g.page,startupMs:arr([first,firstNpc,started-start]),startupFrameMs:summary(startup,0),
          n:frames.length,draws:r.frame-framesAtStart,wallMs:Math.round(wall-started),gameMs:Math.round(1000*(s.t-t0)),
          fps:arr([fps,1000/p95,1000/worst]),rafMs:[avg,p50,p95,p99,worst],wallFrameMs:summary(frames,1),
          calls:summary(frames,2),triangles:summary(frames,3),enemies:summary(frames,4),effects:summary(frames,5),bullets:summary(frames,6),
          over25:frames.filter(f=>f[0]>25).length,over50:frames.filter(f=>f[0]>50).length,
          shots:s.shots-shotAtStart,kills:s.kills,hp:s.p.hp,seen:[...s.seen]
        })
        command('home')
      }
      requestAnimationFrame(next)
    })
   })()`)
   if(flags.includes('--budget')&&!result.jsMs?.n)throw Error('Missing frame costs')
   if(result.n<30||result.page!=='battle'||!Number.isFinite(result.fps[0])||!result.shots)throw Error('Incomplete FPS window '+JSON.stringify(result))
   record({key,w,h,...result})
 }
}finally{await close()}
