// The generated checkpoint is a real 40-node pilot run, with all four
// paths open. Never touch another Chrome profile.
import {go,js,send,size,close,wait} from './chrome.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const fixture=readFileSync(new URL('../fixtures/core.json',import.meta.url),'utf8')
try{
 await size(1600,900);await go('?qa')
 const r=await js(`(async()=>{
  const {parse}=await import('./src/save.js')
  const {access}=await import('./data/transmissions.js')
  const original=parse(${JSON.stringify(fixture)})
  const {g,go}=qa
  g.muted=true
  window.loadCore=async n=>{
   g.v=structuredClone(original)
   go('core')
   if(n>=0){
    const button=document.querySelector('[data-a="end:'+n+'"]:enabled')
    if(!button)throw Error('Missing ending '+n)
    button.click()
   }
   await document.fonts.ready
   await Promise.all([...document.images].map(i=>i.decode()))
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   for(const a of document.getAnimations())if(Number.isFinite(a.effect?.getTiming().iterations))a.finish()
   if(n>=0&&document.querySelector('.lastLog')){
    const root=document.querySelector('.lastLog'),box=root.getBoundingClientRect()
    let last=box.top-1
    for(const node of root.children){
     const b=node.getBoundingClientRect()
     const clipped=node.scrollHeight>node.clientHeight+1||node.clientHeight+1<parseFloat(getComputedStyle(node).lineHeight)
     if(clipped||b.top<last-.5||b.bottom>box.bottom+.5)throw Error('Ending '+n+' cropped '+node.tagName)
     last=b.bottom
    }
    if(box.bottom>document.querySelector('.recStrip').getBoundingClientRect().top)throw Error('Heading vs metrics')
   }
   const d=n<0?g.v.run:g.result
   return {page:g.page,seed:d.seed,n,ending:d.ending,cleared:d.cleared,bosses:d.bosses,kills:d.kills,role:d.role,weapon:d.weapon,time:d.time,stats:d.stats,win:d.win,gain:d.gain,records:d.records,rescued:d.rescued,secrets:d.secrets,echoes:d.echoes}
  }
  return access(original.run).map(row=>row[2])
 })()`)
 assert.deepEqual(r,[true,true,true,true])
 for(const n of [-1,0,1,2,3]){
  const state=await js('loadCore('+n+')')
  assert.equal(state.cleared,40)
  if(n>=0)assert.ok(state.win&&state.ending===n&&state.page==='report'&&state.echoes.length===5&&state.bosses===5)
  await wait(340)
  const {data}=await send('Page.captureScreenshot',{format:'png'})
  const name=n===-1?'core':'ending-'+n
  writeFileSync(name+'.png',Buffer.from(data,'base64'))
  console.log(JSON.stringify({name,...state}))
 }
}finally{await close()}
