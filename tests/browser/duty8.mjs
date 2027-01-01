import {go,close,size,js,shot,wait} from './chrome.mjs'
import {click,evaluate,page,shape,at} from './actions5.mjs'
import assert from 'node:assert/strict'

// Use the ordinary interface for configuration, checkpoint recovery and
// payment. Only the eight reloads and the 40 route stops are fixtures.
async function status(value,part,name){
 await wait(675)
 const q=await evaluate(()=>{
  const t=document.querySelector('#toast'),b=t.getBoundingClientRect()
  const overlap=[...document.querySelectorAll('button,h1,header,.readings,.destination')].some(e=>{
   const r=e.getBoundingClientRect()
   return Math.min(r.right,b.right)>Math.max(r.left,b.left)&&Math.min(r.bottom,b.bottom)>Math.max(r.top,b.top)
  })
  return {message:t.innerText,shown:t.classList.contains('dutyToast8'),role:t.getAttribute('role'),overlap,
   clipped:t.scrollWidth>t.clientWidth+1||t.scrollHeight>t.clientHeight+1||b.left<0||b.right>innerWidth,
   volatile:document.querySelector('#game').hasAttribute('data-volatile'),motion:getComputedStyle(t).animationName}
 })
 console.log('NOTICE',name,q)
 assert.ok(q.shown&&!q.overlap&&!q.clipped&&!q.volatile&&q.role==='status')
 assert.ok(q.message.includes('+'+value+' кредитов')&&q.message.toLowerCase().includes(part.toLowerCase()))
 await shot(name+'.png')
 return q
}
const resume=async target=>{
 await go('?qa');await click('resume');await page(target)
 assert.ok(!await js('document.querySelector("#toast").classList.contains("visible")'))
}
try{
 await size(1440,810);await go('?qa');await click('new')
 await click('role:sniper');await click('brief');await click('btab:duty')
 assert.equal(await js("document.querySelectorAll('.dutyTile8').length"),6)
 assert.equal(await js("document.querySelectorAll('.dutyTile8 .dutyReward8 svg').length"),12)
 assert.match(await js("document.querySelector('.dutyTile8:disabled').innerText"),/Нужна первая победа/i)
 await click('duty:tuner')
 await shot('duty8.png')
 await shape('cards','.briefTiles,button,h1,h2,.dutyGoal8,.dutyReward8,.dutyLine8,.dutyType8,.briefSide')
 await size(1152,720,2);await wait(350)
 await shape('cards small','.briefTiles,button,h1,h2,.dutyGoal8,.dutyReward8,.dutyLine8,.dutyType8,.briefSide')
 assert.ok(await evaluate(()=>[...document.querySelectorAll('.dutyTile8')].every(e=>e.lastElementChild.getBoundingClientRect().bottom+3<e.getBoundingClientRect().bottom)))
 await click('back');await page('new');await click('start');await page('map')
 await click('ledger');assert.match(await js("document.querySelector('.logIntro').innerText"),/0 \/ 8/)
 await click('back')
 const initial=await evaluate(async()=>{
  const {enter,options}=await import('./src/run.js')
  const {encounter}=await import('./src/sim.js')
  const r=qa.g.r
  enter(r,options(r).find(n=>n.kind==='battle').id)
  const s=qa.g.sim=encounter(r)
  s.stats.quick=8;s.done='reward';qa.transition()
  return [r.credits,r.prize,qa.g.v.data,r.dutyPaid8]
 })
 await page('reward')
 assert.deepEqual(initial,[120+initial[1],initial[1],0,50])
 assert.equal((await status(50,'Чистая частота','paid8')).motion,'dutyLine8')
 assert.ok(await evaluate(()=>{
  const toast=document.querySelector('#toast').getBoundingClientRect()
  return [...document.querySelectorAll('.lootCard')].every(e=>e.getBoundingClientRect().bottom<toast.top)&&toast.bottom<document.querySelector('footer').getBoundingClientRect().top
 }))
 await resume('reward')
 assert.equal(await js('qa.g.r.credits'),initial[0])
 await click('take');await page('map')
 assert.equal(await js('qa.g.r.credits'),initial[0]+40)
 await click('ledger');await page('ledger')
 assert.match(await js("document.querySelector('.logIntro').innerText"),/8 \/ 8/)
 assert.match(await js("document.querySelector('.logIntro').innerText"),/Начислено/i)
 await shot('ledger8.png')
 await click('back')
 assert.equal(await js('qa.g.r.credits'),initial[0]+40)
 await evaluate(()=>{
  qa.g.v.run=null;qa.g.v.wins=qa.g.v.total=1
  qa.go('home')
 })
 await wait(550);await click('new');await page('new');await click('brief');await click('btab:duty');await click('duty:abyss')
 await at('qa.g.c.brief==="rules"')
 await click('back');await click('start');await page('map')
 await evaluate(async()=>{
  const {enter,advance,options}=await import('./src/run.js')
  const r=qa.g.r
  while(r.stage!=='victory'&&r.cleared<40){
   enter(r,options(r).find(n=>!n.closed).id)
   if(r.node.kind==='boss')r.bosses++
   advance(r)
  }
  qa.go('core')
 })
 await wait(350);await click('end:0');await page('report')
 assert.equal(await js('qa.g.v.dutyNext8'),35)
 await status(35,'следующий обычный старт','reserved8')
 await go('?qa');await click('new')
 await shape('pending','button,h1,.hangarBay header')
 assert.match(await js("document.querySelector('[data-a=brief]').innerText"),/35 кр. на старт/i)
 await js('qa.g.v.settings.reduce=true')
 await click('start');await page('map')
 assert.equal((await status(35,'Стартовая выплата','start8')).motion,'none')
 await resume('map')
 assert.deepEqual(await js('[qa.g.r.credits,qa.g.r.dutyStart8,qa.g.v.dutyNext8??0]'),[105,35,0])
 console.log('PASS',initial,'six cards, locked goal, journal, payment, reload, ordinary start, reduced motion')
}finally{await close()}
