import {js,send,close,go} from './chrome.mjs'
try{
 await go('?qa')
 for(let j=0;j<20;j++){
 const sample=await js(`(async()=>{
  const {g,stage,command}=qa;command('new');g.c.seed='ВЕГА-1';command('start');document.querySelector('.node.active [title=Зачистка]').click();command('enter')
  const s=g.sim,frame=()=>new Promise(r=>requestAnimationFrame(r))
  await frame()
  for(let k=0;k<200;k++)qa.tick(s,{})
  if(s.harm?.length||s.done)throw Error('Unexpected spawn damage at entrance')
  const {approachFight}=await import('./tests/firstContact7.js')
  approachFight(s)
  await frame();await frame()
  for(let k=0;k<9000&&!s.done;k++)qa.tick(s,{})
  if(s.done!=='death')throw Error('missing death')
  qa.transition()
  if(g.page!=='report')throw Error('missing report')
  command('home')
  await frame()
  const i=stage.gl.info
  return [g.v.history.length,i.memory.geometries,i.memory.textures,i.programs.length]
 })()`)
 await send('HeapProfiler.collectGarbage')
 const mem=await send('Runtime.getHeapUsage')
 console.log(j+1,...sample,(mem.usedSize/1048576).toFixed(2))
 }
}finally{await close()}
