import {go,shot,js,send,size,wait,close} from './chrome.mjs'
import assert from 'node:assert/strict'
const act=id=>js(`document.querySelector('[data-a="${id}"]').click()`)
try{
 await go('?qa');await size(1600,900)
 await act('codex');await act('tab:3')
 await shot('dormant.png')
 assert.equal(await js('qa.stage.gallery.id'),-1)
 await js(`(async()=>{const {echoTag,fragments}=await import('./data/transmissions.js');qa.g.v.codex=fragments.map((q,i)=>echoTag(i))})()`)
 for(let n=0;n<5;n++){
  await act('tape:'+n);await shot('projection'+n+'.png')
  assert.equal(await js('qa.stage.gallery.id'),n)
  console.log(n,await js('[qa.stage.gl.info.render.triangles,qa.stage.gl.info.memory.geometries,qa.stage.gallery.models.size]'))
 }
 const recheck=await js(`(async()=>{
  const {g,stage,command}=qa,info=stage.gl.info,mem=()=>[stage.gallery.models.size,info.memory.geometries,info.memory.textures,info.programs.length]
  const before=mem(),errors=[]
  for(let n=0;n<60;n++){
   command('tape:'+n%5)
   await new Promise(r=>requestAnimationFrame(r))
   const footer=document.querySelector('footer').getBoundingClientRect()
   for(const node of document.querySelectorAll('.playback,.channels,button,h1,h2,.recordLabel'))if(node.scrollHeight>node.clientHeight+6||node.scrollWidth>node.clientWidth+4||node.getBoundingClientRect().bottom>=footer.top)errors.push([n,node.className])
  }
  return {before,after:mem(),errors:errors.slice(0,5),lost:stage.gl.getContext().isContextLost()}
 })()`)
 console.log(recheck)
 assert.deepEqual(recheck.after,recheck.before)
 assert.ok(!recheck.errors.length&&!recheck.lost)
 await act('back')
 assert.equal(await js('qa.g.page'),'home')
}finally{await close()}
