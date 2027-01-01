import {go,js,send,shot,size,close,wait} from './chrome.mjs'
import assert from 'node:assert/strict'
try{
 await size(1600,900);await go('?qa')
 await js(`(async()=>{
  const {start}=await import('./src/run.js'),{encounter}=await import('./src/sim.js'),{pair}=await import('./src/plating.js')
  const {stage:v,g}=qa
  window.loadScene=(i,open)=>{
    const r=start('ПОЛЯРИС-'+i);r.sector=i;r.depth=3;r.node={kind:'elite',id:'3-2',task:'clear',depth:3};r.stage='battle'
    if(open)r.openSeams=true
    const s=g.sim=encounter(r)
    s.t=2.8
    qa.go('battle');g.page='frozen'
    window.redraw=()=>{
     for(let k=0;k<6;k++)v.draw(s,.02,g.v.settings)
     const gl=v.gl.getContext()
     if(!open&&(!s.world.complex||!v.root.background.isColor))throw Error('Missing sealed deck')
     return [...[...open?[v.root.background]:[],...pair(i)].map(t=>[t.image.width,t.version,t.image.height]),gl.getError(),v.gl.info.memory.textures]
    }
    return redraw()
  }
 })()`)
 for(let i=0;i<5;i++){
  await js('loadScene('+i+',false)')
  await wait(440)
  const sealed=await js('redraw()')
  assert.equal(sealed.length,5)
  assert.ok(sealed.slice(0,3).every(t=>t[0]===1024&&t[2]===1024))
  assert.equal(sealed.at(-2),0)
  await shot('sealed'+i+'.png')
  console.log('load',i,JSON.stringify(await js('loadScene('+i+',true)')))
  await wait(440)
  const r=await js('redraw()')
  console.log('loaded',i,JSON.stringify(r))
  await shot('orbit'+i+'.png')
  assert.ok(r[0][0]>1000)
  assert.ok(r.slice(1,-2).every(t=>t[0]===1024))
  assert.equal(r.at(-2),0)
 }
}finally{await close()}
