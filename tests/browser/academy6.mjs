// Functional and layout checks. Test currency is supplied only for exhaustive
// option coverage. The separate flight below uses a clean, zero-data profile.
import assert from 'node:assert/strict'
import {go,js,send,size,relaunch,close} from './chrome.mjs'
import {click,evaluate,page,tap,capture,shape} from './actions5.mjs'
import {nodes} from '../../data/academy.js'
import {fresh,key} from '../../src/save.js'
const slot=()=>evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const profile=async v=>{
 await evaluate((k,x)=>localStorage.setItem(k,JSON.stringify(x)),key,v)
 await go('?qa')
}
async function layout(){
 await shape('development','button,.trainPanel,h1,.trainNotes,.trainAction,.trainDesk,.trainLabel')
 const broken=await evaluate(()=>{
  const rect=s=>document.querySelector(s).getBoundingClientRect()
  const main=rect('footer'),panel=rect('.trainDesk'),notes=rect('.trainNotes')
  const bad=[]
  if(main.top-panel.bottom<3||notes.bottom>main.top||rect('.trainAction').bottom>notes.top-4)bad.push([document.querySelector('h2').textContent,main.top-panel.bottom,main.top-notes.bottom,notes.top-rect('.trainAction').bottom])
  return bad
 })
 if(broken.length)await capture('layout-error')
 assert.deepEqual(broken,[])
}
try{
 await size(1440,810);await go('?qa')
 assert.equal(await slot(),null)
 await click('academy');await capture('academy-fresh');await layout()
 await click('course:responder');await click('course:sealant')
 assert.equal(await js('document.querySelector("h2").textContent'),'Герметик')
 await click('course:hull')
 assert.equal(await evaluate(()=>document.querySelector('[data-a="learn:hull"]')?.disabled),true)
 const amount=nodes.reduce((n,x)=>n+x.cost,0)
 await profile({...fresh(),data:amount})
 await click('academy')
 for(const n of nodes){
  await click('course:'+n.id,16);await layout()
  await click('learn:'+n.id,16);await layout()
  if(n.id==='current')await capture('academy-half')
 }
 assert.equal((await slot()).data,0)
 await click('course:deep');await click('assign:deep')
 await click('course:parts');await click('assign:parts')
 const full=await slot()
 assert.deepEqual(full.training,{owned:nodes.map(n=>n.id),mode:'parts'})
 await capture('academy')
 await click('refund');await page('refund');await capture('refund')
 await click('back');assert.deepEqual(await slot(),full)
 await relaunch();await size(1280,720);await go('?qa')
 assert.deepEqual(await slot(),full)
 await click('academy');await click('course:parts');await layout()
 await click('assign:');assert.equal((await slot()).training.mode,'')
 await click('refund');await click('refundAll')
 assert.deepEqual((await slot()).training,{owned:[],mode:''})
 assert.equal((await slot()).data,amount)
 console.log('PASS profile menu, 25 real purchases, details, modes, restart, refund and cancellation')
 // Simulate storage failure only in this isolated tab. No partial spend.
 await evaluate(()=>{
  window.nativeSet=Storage.prototype.setItem
  Storage.prototype.setItem=()=>{throw new DOMException('Test quota','QuotaExceededError')}
 })
 await click('course:hull');await click('learn:hull')
 assert.equal((await slot()).data,amount)
 assert.equal(await js('qa.g.v.data'),amount)
 await js('Storage.prototype.setItem=nativeSet;delete window.nativeSet')
 await click('learn:hull')
 assert.equal((await slot()).data,amount-1)
 console.log('PASS rejected write, retry charged exactly once')
 if(!process.argv.includes('--layout')){
  await profile(fresh())
  await click('new');await click('_#seed')
  await send('Input.insertText',{text:'ВЕГА-1'});await click('start')
  const first=await js(`document.querySelector('.node.active button[title="Зачистка"]').dataset.a`)
  await click(first);await click('risk');await click('enter');await page('battle')
  const done=await evaluate(async()=>{
   const {deliberate}=await import('./tests/choices.js')
   const s=qa.g.sim
   for(let i=0;i<60*230&&!s.done;i++)qa.tick(s,deliberate(s))
   qa.transition()
   return qa.g.page
  })
  assert.equal(done,'reward')
  await click('take');await page('map');await click('enter');await page('battle')
  await tap('Escape','Escape');await click('abort');await click('retire')
  await page('report');await capture('profile-awards')
  const firstFile=await slot(),earned=firstFile.history[0].gain
  assert.ok(earned>=3)
  assert.equal(firstFile.data,earned)
  await click('academy');await click('course:hull');await click('learn:hull');await click('back')
  await page('report');await click('home')
  await click('history');await click('inspect:0');await click('back');await click('back')
  const data=earned-1
  assert.equal((await slot()).data,data)
  await click('new');await click('start')
  const next=await slot()
  assert.equal(next.run.hp,133)
  assert.deepEqual(next.run.training,['hull'])
  assert.equal(next.run.voyage,2)
  await relaunch();await go('?qa')
  await click('academy');await capture('active-profile')
  assert.equal(await js('!!document.querySelector("[data-a^=learn]")'),false)
  await click('back')
  await click('resume');await page('map')
  assert.deepEqual(await slot(),next)
  console.log('PASS new profile, risk victory, retirement, data, report, archive, return to deck and restart')
 }
 assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0)
}finally{await close()}
