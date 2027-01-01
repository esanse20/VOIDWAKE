import {register} from './registration.mjs'
import {go,js,shot,close,wait,size} from './chrome.mjs'
import assert from 'node:assert/strict'
const rooms=process.argv.slice(2)
try{
 await go('?qa');await size(1600,900)
 await js(`(async()=>{
  const {start}=await import('./src/run.js')
  const {encounter}=await import('./src/sim.js')
  const {observe}=await import('./src/discovery.js')
  const {refresh}=await import('./src/ui.js')
  const {g,stage}=qa
  await document.fonts.ready
  window.choose=(i,kind,focus)=>{
    const task=kind==='boss'?'boss':kind==='battle'||kind==='elite'?'clear':undefined
    const r=start('ПОЛЯРИС-'+i,'vanguard','blade')
    r.node={kind,id:'3-2',depth:3,task};r.stage='battle';r.sector=i;r.depth=3
    if(focus==='scout')r.roam=true
    const s=encounter(r,()=>{})
    g.sim=s;g.testing=false // Display the expedition HUD, including provisional salvage.
    const w=s.world,p=s.p
    s.t=2.8
    if(w){
     if(focus==='echo')w.deploy()
     const target=['door','scout'].includes(focus)?s.terminal:focus==='support'?w.sites.find(q=>q.kind==='relay')||w.lanes[0]:focus==='echo'?w.echo:focus==='hall'?w.tiles.find(q=>q.style==='hall'&&q.j===1):focus==='slope'?w.tiles.find(q=>q.style==='ramp'&&q.j<0):null
     if(target){p.x=target.x-.19;p.z=target.z+(focus==='door'||focus==='scout'?2.78:1.55)}
     p.a=Math.PI
     if(!w.tileAt(p.x,p.z))throw Error('Missing floor')
     observe(s)
     for(const t of w.tiles)if(!t.hidden)t.seen=true
    }
    qa.go('battle')
    g.page='freeze'
    window.redraw=()=>{
     g.page='battle'
     for(let k=0;k<8;k++)stage.draw(s,.05,g.v.settings)
     refresh(g,stage)
     g.page='freeze'
     return {tiles:w?.tiles.length,plan:w?.id,x:p.x,z:p.z,tex:stage.gl.info.memory.textures,calls:stage.gl.info.render.calls}
    }
    return redraw()
  }
 })()`)
 const specs=rooms.length?rooms:['0:shop:door','1:repair:door','2:anomaly:door','3:cache:door','4:signal:door','0:ruin:door','2:battle:hall','0:battle:hall','1:elite:slope','3:elite:entry','4:elite:echo','1:boss:intro','4:boss:intro']
 for(const spec of specs){
  const [sector,kind,focus]=spec.split(':')
  await js(`choose(${+sector},'${kind}','${focus}')`)
  await wait(180)
  const metrics=await js('redraw()')
  console.log(spec,JSON.stringify(metrics))
  assert.ok(metrics.calls>15)
  await register([sector,kind,focus].join('-'))
  await shot([sector,kind,focus].join('-')+'.png')
 }
}finally{await close()}
