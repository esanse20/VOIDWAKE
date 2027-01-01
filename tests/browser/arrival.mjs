// First five seconds, including the first attack and first incoming squad.
// Keep linker profiling separate from ordinary frame measurements.
import assert from 'node:assert/strict'
import {js,send,close,go,size} from './chrome.mjs'
const args=process.argv.slice(2),profile=args.includes('--profile'),quality=args.includes('--medium')?1:2
const [count='3',...modes]=args.filter(v=>!v.startsWith('--'))
if(!modes.length)modes.push('live')
try{
 await size(1470,840,2)
 await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true})
 for(let index=0;index<Number(count);index++){
  for(const mode of index%2?modes.slice().reverse():modes){
   await go('?qa')
   await send('Input.dispatchMouseEvent',{type:'mousePressed',x:3,y:3,button:'left',buttons:1,clickCount:1})
   await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:3,y:3,button:'left',buttons:0,clickCount:1})
   const result=await js(`(async()=>{
    const profile=${profile},mode=${JSON.stringify(mode)},quality=${quality},index=${index}
    const {g,stage,command}=qa,renderer=stage.gl,ctx=renderer.getContext()
    const parallel=!!ctx.getExtension('KHR_parallel_shader_compile')
    const stamp=()=>performance.now(),round=x=>+x.toFixed(2),raf=()=>new Promise(r=>requestAnimationFrame(r))
    const play=async ms=>{const end=stamp()+ms;while(stamp()<end)await raf()}
    g.v.run=null
    Object.assign(g.v.settings,{quality,auto:true,hold:true,particles:2})
    stage.resize(quality)
    command('new')
    Object.assign(g.c,{seed:'ЛАБ-3',weapon:'rifle',role:'sniper'})
    await play(650)
    command('start');command('node:0-0')
    await play(1050)
    if(g.page!=='map')throw Error('map')
    const profileLog=[],frames=[],buffers=[]
    const slow=(name,time,t=0)=>{if(time>=1)profileLog.push([round(t),name,round(time)])}
    if(profile){
     for(const name of ['getProgramParameter','getShaderParameter','getUniformLocation','getActiveUniform','getAttribLocation','getActiveAttrib','compileShader','linkProgram','texImage2D','texSubImage2D','drawElements','drawArrays','bufferData']){
      const fn=ctx[name]
      ctx[name]=function(){const a=stamp(),r=fn.apply(this,arguments);slow(name,stamp()-a,g.sim?.t);return r}
     }
     const make=stage.actor
     stage.actor=function(id){
      const a=stamp(),r=make.apply(this,arguments)
      slow(id,stamp()-a,g.sim?.t)
      return r
     }
    }
    const before=stage.draw
    let first=0,enemy=0,firstCost=0,drawMs=0,mobCost=0,firstHit=0
    stage.draw=function(s){
     const a=stamp(),r=before.apply(this,arguments)
     const end=stamp()
     drawMs=end-a
     if(!first){first=end;firstCost=drawMs}
     if(!enemy&&s.enemies.length){enemy=end;mobCost=drawMs}
     if(!firstHit&&s.hits)firstHit=end
     return r
    }
    if(mode==='off')stage.prepareWave=()=>{}
    if(['resize','viewport','fixed'].includes(mode)){
     // Force the same transition instants for each implementation, including
     // the fixed control. Test the switch separately from idle preparation.
     stage.prepareWave=()=>{}
     const reduce=stage.reduceViewport.bind(stage),policy=stage.resolution
     let at=0
     policy.sample=()=>{
      if(at>=2||g.sim.t<[2.65,4][at])return false
      policy.ratio=[2480,2160][at++]/innerWidth
      return true
     }
     stage.reduceViewport=()=>{
      const a=stamp()
      if(mode==='resize')renderer.setPixelRatio(policy.ratio)
      else if(mode==='viewport')reduce()
      profileLog.push([round(g.sim.t),mode,stage.renderWidth,stage.renderHeight,round(stamp()-a)])
     }
    }
    const start=stamp()
    command('enter')
    if(g.page!=='battle')throw Error('battle')
    const s=g.sim,markers=s.spawns.map(v=>v.type)
    let last=0
    do{
     const ts=await raf()
     if(stage.s!==s)continue
     if(buffers.at(-1)?.[1]!==stage.renderWidth)buffers.push([round(s.t),stage.renderWidth,stage.renderHeight])
     if(last)frames.push([round(s.t),round(ts-last),round(drawMs),s.enemies.length,renderer.info.programs.length,s.effects.length])
     last=ts
    }while(s.t<5.2&&g.page==='battle'&&stamp()-start<18000)
    const span=(lo,hi)=>{
     const rows=frames.filter(v=>v[0]>=lo&&v[0]<hi),n=rows.length
     const ms=rows.reduce((v,r)=>v+r[1],0)
     return {n,ms:round(ms),max:Math.max(...rows.map(v=>v[1])),draw:Math.max(...rows.map(v=>v[2])),
      over25:rows.filter(v=>v[1]>25).length,over50:rows.filter(v=>v[1]>50).length}
    }
    return {index,mode,quality,parallel,profile,markers,buffers,plan:s.world.id,sim:round(s.t),
     first:round(first-start),firstCost:round(firstCost),enemy:round(enemy-start),mobCost:round(mobCost),
     firstHit:firstHit?round(firstHit-start):null,shots:s.shots,hits:s.hits,kills:s.kills,hp:s.p.hp,overhead:round(stamp()-start),
     early:span(0,.5),warn:span(.5,1.05),spawn:span(1.05,1.45),action:span(1.45,6),active:span(.5,6),
     long:frames.filter(v=>v[1]>25||v[2]>10),profileLog}
   })()`)
   assert.ok(result.sim>=5.2&&result.enemy>0&&result.shots>0&&result.markers.length)
   if(['resize','viewport','fixed'].includes(mode)){
    assert.deepEqual(result.buffers.map(v=>v[1]),mode==='fixed'?[2880]:[2880,2480,2160])
   }
   console.log(JSON.stringify(result))
  }
 }
}finally{await close()}
