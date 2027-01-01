// Local, muted Chrome fixture. One view of the orbital background and two
// representative room captures. Other sectors exercise the same actual shader.
import assert from 'node:assert/strict'
import {size,js,shot,go,close} from './chrome.mjs'
import {evaluate,page,at} from './actions5.mjs'
import {setupControlled} from './controlled.mjs'
try{
 await size(1440,810,1)
 await go('?qa')
 await page('home')
 await at('performance.getEntriesByType("resource").some(r=>r.name.endsWith("/assets/plates/alloys9.png"))')
 await shot('orbit9.png')
 const menu=await js('({...qa.stage.gl.info.render})')
 console.log('ORBIT',JSON.stringify(menu))
 assert.ok(menu.calls<40&&menu.triangles>24000)
 await evaluate(setupControlled)
 const shots=[]
 for(let sector=0;sector<5;sector++){
  const result=await evaluate(async i=>{
   const seed=['ВЕГА-1','НАБЛЮДЕНИЕ-34','НАБЛЮДЕНИЕ-94','НАБЛЮДЕНИЕ-17','НАБЛЮДЕНИЕ-32'][i]
   await take.startRoom({seed,sector:i,kind:'battle',quality:1,role:'sniper',weapon:'rifle',node:{id:'0-0',kind:'battle',depth:0,task:'clear'}})
   const {stage}=qa,s=take.s
   for(let j=0;j<24;j++)qa.tick(s,{})
   await take.settle(3)
   const bad=stage.gl.info.programs.filter(p=>p.diagnostics&&!p.diagnostics.runnable)
   const linked=new Set(),tiles=[]
   stage.root.traverse(m=>{
    const v=m.material?.userData?.uPanel9?.value
    if(!v||linked.has(v))return
    linked.add(v)
    tiles.push(2*v.x+8*v.y)
   })
   const ctx=stage.gl.getContext()
   return {sector:i,lost:ctx.isContextLost(),error:ctx.getError(),bad:bad.length,tiles:[...new Set(tiles)],...stage.gl.info.render}
  },sector)
  console.log('DECK',JSON.stringify(result))
  assert.ok(!result.lost&&!result.bad&&!result.error&&result.tiles.includes(sector)&&result.tiles.includes(5))
  if([0,3].includes(sector))await shot('interior9-'+sector+'.png')
  shots.push(result)
 }
 assert.equal(shots.length,5)
 console.log('PASS five sectors, gates, shared materials, GL')
}finally{await close()}
