import {go,close,size,send,js} from './chrome.mjs'
import {evaluate,page,click,at} from './actions5.mjs'
import assert from 'node:assert/strict'
async function sample(scene,n){
 const {stage,g}=qa
 const frame=()=>new Promise(r=>requestAnimationFrame(r))
 const read=[],state=()=>g.sim?.t||0
 let t=await frame(),start=state()
 for(let i=0;i<n;i++){
  const now=await frame()
  read.push(now-t);t=now
 }
 const gl=stage.gl
 return {scene,read,simulationDelta:state()-start,visible:document.visibilityState,lost:gl.getContext().isContextLost(),calls:gl.info.render.calls,triangles:gl.info.render.triangles,buffer:[gl.domElement.width,gl.domElement.height]}
}
try{
 await size(1470,840,2);await go('?qa');await page('home')
 const home=await evaluate(sample,'menu',235)
 console.log('PANEL',JSON.stringify(home))
 assert.ok(!home.lost&&home.visible==='visible')
 await js('qa.manualCards=false')
 await click('new');await click('role:sniper');await click('_#seed')
 await send('Input.insertText',{text:'ВЕГА-1'})
 await click('start');await page('map');await click('_.node.active button[title="Зачистка"]')
 await evaluate(()=>{
  const times=window.lessonFrames=[]
  const log=t=>{
   times.push(t)
   if(!document.querySelector('#lesson8[open]'))requestAnimationFrame(log)
   else requestAnimationFrame(t=>times.push(t))
  }
  requestAnimationFrame(log)
 })
 await click('enter');await page('battle')
 await at('!!document.querySelector("#lesson8[open]")')
 const card=await evaluate(sample,'card',150)
 assert.equal(card.simulationDelta,0)
 console.log('PANEL',JSON.stringify(card))
 console.log('PANEL',JSON.stringify({scene:'open',read:await js('lessonFrames.slice(1).map((t,i)=>t-lessonFrames[i])')}))
 await click('_[data-learn="ok"]');await at('qa.g.sim.t>.5')
 console.log('PASS menu, first animation, pause and return')
}finally{await close()}
