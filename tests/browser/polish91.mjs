import {go,close,size,send,wait,js,shot} from './chrome.mjs'
import {at,evaluate,click} from './actions5.mjs'
import {setupControlled} from './controlled.mjs'
import assert from 'node:assert/strict'

// Sample only sound effects before Chrome's zero-gain sink. No recording.
async function audio(){
 const a=qa.bus,c=a.ctx,delay=t=>new Promise(r=>setTimeout(r,t))
 const {localSound}=await import('./src/audio.js')
 a.set({music:0,ambient:0})
 await delay(630)
 const analyser=c.createAnalyser(),slice=new Float32Array(2048)
 analyser.fftSize=slice.length;a.master.connect(analyser)
 let peak=0,count=0,voices=0,total=0
 const names=['step','monsterStep','rifle','hit','blade','edge9','crit','heavy','warn','hammer','shield','step','armor','hit','latched']
 for(let i=0;i<54;i++){
  const name=names[i%names.length]
  a.play(name,localSound({x:i%2?3:-4,z:2},{x:0,z:0}),name==='hit'?'plate':undefined)
  await delay(28)
  voices=Math.max(voices,a.voices)
  analyser.getFloatTimeDomainData(slice)
  for(const f of slice){peak=Math.max(peak,Math.abs(f));total+=f*f;count++}
 }
 a.master.disconnect(analyser)
 await delay(2400)
 return {peak,rms:Math.sqrt(total/count),voices,end:a.voices,sink:testOutputGain(c),sfx:a.cache.size}
}
async function sword(){
 await take.startRoom({role:'vanguard',weapon:'blade',seed:'ПИК-2',quality:2,kind:'elite',sector:4,infected:true,node:{id:'4-0',kind:'elite',depth:4,task:'clear'}})
 const {localize}=await import('./src/compartments.js'),{observe}=await import('./src/discovery.js')
 const s=take.s,{p}=s
 Object.assign(p,{x:0,z:4});s.move(p,0,0);s.resetCamera=true;localize(s);observe(s);take.paint()
 const arcs=[],seen=new Set()
 let dodge=false,max=0
 for(let j=0;j<390&&!s.done;j++){
  const range=e=>Math.hypot(e.x-p.x,e.z-p.z)
  const near=s.enemies.filter(e=>e.hp>0&&!e.death).sort((a,b)=>range(a)-range(b))[0]
  max=Math.max(max,s.enemies.length)
  const engage=near&&range(near)<3.1
  const heavy=arcs.length>=3,escape=heavy&&arcs.length>=4&&s.edgePause9
  qa.tick(s,{aim:near||{x:0,z:-5},fire:engage&&!heavy,alt:engage&&heavy,dash:escape,x:escape?1:0})
  take.paint()
  for(const fx of s.effects)if(fx.edge&&!seen.has(fx)){
   seen.add(fx);arcs.push([fx.arc,fx.r,!!fx.reverse,!!fx.heavy])
  }
  if(escape&&p.dash>0){dodge=true;break}
 }
 return {arcs,dodge,max,lost:qa.stage.gl.getContext().isContextLost()}
}
async function receiver(){
 await take.startRoom({role:'sniper',weapon:'rifle',sector:1,kind:'battle',quality:1,seed:'ФЕРМА-27'})
 const {p}=take.s,s=take.s
 const tick=i=>{qa.tick(s,i);take.paint()}
 tick({fire:true,aim:{x:0,z:-8}})
 for(let j=0;j<25;j++)tick({})
 tick({reload:true})
 for(let j=0;j<160&&s.kit.loading>s.weapon.reload*.33;j++)tick({})
 const before=1-s.kit.loading/s.weapon.reload
 tick({reload:true})
 const {localize}=await import('./src/compartments.js'),{observe}=await import('./src/discovery.js')
 Object.assign(p,{x:0,z:0});s.move(p,0,0);s.resetCamera=true;localize(s);observe(s);take.paint()
 const traces=[]
 for(const dz of [0,2,-2,4.4]){
  if(s.world.tileAt(p.x-2,p.z-dz)?.cell!==s.world.complex.current)throw Error('lane starts behind wall')
  const n=s.warns.length
  s.warn({},{kind:'line',x:p.x-2,z:p.z-dz,a:Math.PI/2,r:5,width:1.55,dmg:12,delay:1.1})
  traces.push(s.warns[n])
 }
 await take.settle(3)
 const visible=qa.stage.riskPool.filter(m=>m.visible&&traces.includes(m.last)).every(m=>m.geometry.attributes.coverage.array.some(v=>v>.45))
 if(!visible)throw Error('not visible')
 const lines=qa.stage.riskPool.filter(x=>x.visible&&traces.includes(x.last)).map(m=>[m.material.uniforms.contact.value,m.material.uniforms.density.value,m.renderOrder])
 return {before,quick:s.stats.quick,boost:s.kit.boost,lines,failed:qa.stage.gl.info.programs.filter(p=>p.diagnostics&&!p.diagnostics.runnable).length}
}
try{
 await size(1470,746,2);await go('?qa')
 if(!process.argv.includes('--marks')){
 await click('new');await at('qa.bus.ctx?.state==="running"&&!!qa.bus.kit&&!!qa.bus.samples')
 const output=await evaluate(audio);console.log('Audio',JSON.stringify(output))
 assert.ok(output.peak>0&&output.peak<1&&output.rms>0&&output.voices<=28&&output.end===0&&output.sink===0)
 await go('?qa');await evaluate(setupControlled)
 const melee=await evaluate(sword);console.log('Melee',JSON.stringify(melee))
 assert.ok(!melee.lost&&melee.arcs.length>=4&&melee.arcs.at(-1)[3]&&melee.dodge)
 }else await evaluate(setupControlled)
 const line=await evaluate(receiver);console.log('Marks',JSON.stringify(line));await shot('lane.png')
 assert.ok(!line.failed&&line.quick===1&&line.boost)
 assert.ok(line.lines.length===4&&line.lines.reduce((a,b)=>a+b[0],0)===1&&line.lines.every(x=>x[1]<1))

}finally{await close()}
