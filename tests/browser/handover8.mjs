// Earned history fixture → upgrade on the actual 7.0 origin. Use real UI
// purchases, download/save file pickers, separate ports and process restarts.
// No generated data points, ranks or wins. Fight pilot only ticks the engine.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {nodes} from '../../data/academy.js'
import {transfer} from './transport7.mjs'
const starter=fileURLToPath(new URL('../fixtures/pilot5.json',import.meta.url))
const fixture=JSON.parse(readFileSync(starter,'utf8'))
const main='voidwake.rift.3d.v9',oldKey='voidwake.rift.3d.v7'
await transfer(7,async({before,after,go,js,send,wait,click,page,tap,capture,at,slots,files,visit,exportSlot,select,fight})=>{
 const all=async()=>JSON.parse(await slots())
 const state=()=>js('qa.g.v')
 const load=async path=>{
   await click('settings');await select(path);await page('replace')
   await click('install');await page('home')
 }
 const fingerprint=()=>js(`(()=>{
  const s=qa.g.sim,h=s.world.complex
  return {seed:s.run.seed,id:s.world.id,rooms:h.rooms.map(q=>[q.id,q.style,q.k,q.title]),
   portals:h.doors.map(q=>[q.x,q.z,q.kind,q.a.id,q.b.id]),cover:s.obstacles.map(q=>[q.x,q.z,q.r]),hp:s.p.hp,shield:s.p.shieldMax}
 })()`)
 await visit(before)
 assert.deepEqual(await all(),{})
 await load(starter)
 assert.equal((await state()).history.length,fixture.history.length)
 await click('academy')
 for(const n of nodes){await click('course:'+n.id,20);await click('learn:'+n.id,20)}
 await click('course:parts');await click('assign:parts');await click('back')
 await page('home')
 await click('new')
 for(const role of ['marrow','diver','beacon']){
  await click('role:'+role);await click('unlock')
 }
 const full=await state()
 assert.deepEqual(full.training,{owned:nodes.map(n=>n.id),mode:'parts'})
 assert.equal(full.roles.length,10)
 assert.equal(full.data,fixture.data-nodes.reduce((sum,n)=>sum+n.cost,0)-15)
 assert.deepEqual(full.history,fixture.history)
 await exportSlot('home','home',5)
 await go('?qa');await click('new');await click('role:sniper')
 await click('_#seed');await send('Input.insertText',{text:'ЛАБ-2'});await click('start')
 await page('map');await exportSlot('map','map',5)
 await go('?qa');await click('resume')
 await click('_.node.active button[title="Зачистка"]');await click('enter');await page('battle')
 const shape=await fingerprint()
 await exportSlot('battle','battle',5)
 await go('?qa');await click('resume');await page('battle')
 assert.equal(await fight(),'reward')
 await exportSlot('reward','reward',5)
 const old=await all()
 assert.ok(old[oldKey]&&!old[main])
 console.log('PASS earned fixture on 7.0, ten pilots, all 25 nodes and four exports',JSON.stringify({entries:full.total,data:full.data,feats:full.feats.length,codex:full.codex.length,roles:full.roles.length,medals:full.medals.length}))
 await visit(after,true)
 assert.deepEqual(await all(),{})
 for(const {profile,path,raw} of files.slice()){
  const stage=profile.run?.stage??'home',current=await all()
  await click('settings');await select(path);await page('replace')
  const description=await js('document.querySelector(".modal p").innerText')
  assert.match(description,/Узлы · 25/)
  assert.equal(description.includes('Есть активный рейс'),stage!=='home')
  assert.equal(description.includes('не переносится'),false)
  assert.equal(description.includes('планировки 7.0'),stage!=='home')
  if(stage==='battle'){
   await capture('preview7')
   const dir=resolve('before-replacing');mkdirSync(dir)
   await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir})
   const prior=await state()
   await click('export')
   let file
   for(let i=0;i<60&&!file;i++){
    file=readdirSync(dir).find(n=>n.endsWith('.json'));if(!file)await wait(65)
   }
   assert.ok(file);assert.deepEqual(JSON.parse(readFileSync(resolve(dir,file),'utf8')),prior)
   assert.deepEqual(await all(),current)
   await page('replace')
  }
  await click('back')
  assert.deepEqual(await all(),current)
  await select(path);await page('replace');await click('install')
  await page('home')
  const copied=await all()
  assert.equal(readFileSync(path,'utf8'),raw)
  assert.deepEqual(JSON.parse(copied[main]),profile)
  assert.equal(copied[oldKey],undefined)
  await visit(after,true)
  assert.deepEqual(await state(),profile)
  if(stage!=='home'){
   await click('resume');await page(stage)
   assert.equal(await js('qa.g.r.edition'),7)
   if(stage==='battle'){
    assert.deepEqual(await fingerprint(),shape)
    assert.equal(await fight(),'reward')
    assert.ok(await js('qa.g.v.run.offers.length>0'))
   }
   if(stage==='reward'){
    await click('_[data-a^="take:"]');await page('map')
    assert.equal((await state()).run.cleared,1)
   }
  }
  console.log('PASS 7.0 → 8.0',stage,'cancel, full profile, cold restart and continuation')
  await go('?qa')
 }

 // Take the transferred checkpoint all the way to the core. Then run a
 // brand-new 8.0 campaign with the same permanent training and controls.
 async function complete(old,previous){
  const entered=await state(),rows=[]
  const start=entered.run.cleared
  assert.ok(entered.run.training.length&&entered.training.owned.length===25)
  assert.equal(entered.run.edition===8,!old)
  await js('import("./tests/boarding5.js").then(m=>{window.officer=m;return true})')
  await js('window.route7={ordinal:1,branches:Array(5).fill("safe"),ending:0};true')
  for(let steps=0;steps<500;steps++){
   const [view,at,volatile]=await js('[qa.g.page,qa.g.r?.cleared,document.getElementById("game").hasAttribute("data-volatile")]')
   assert.equal(volatile,false)
   if(view==='report')break
   if(view==='battle'){
    const row=await js('officer.play(route7)')
    rows.push(row)
    if(!(row.n%8)||row.done==='death')console.log('progress',old?'7→8':'8',JSON.stringify(row))
    continue
   }
   const list=await js('officer.choose(qa.g,route7)')
   for(const action of list)await click(action,30)
   if(view==='map'&&list[0].startsWith('node:')){
    await click('enter',45);await page('battle')
    assert.equal(await js('qa.g.r.cleared'),at)
   }
  }
  await page('report')
  const done=await state(),r=done.history[0]
  assert.equal(done.total,previous+1)
  assert.deepEqual(done.history.slice(1),entered.history)
  assert.equal(r.seed,entered.run.seed)
  assert.ok(r.win&&r.cleared===40&&r.bosses===5)
  assert.equal(rows.length,40-start)
  await capture(old?'transferred':'developed')
  await visit(after,true)
  assert.deepEqual(await state(),done)
  console.log('PASS',old?'continuation 7→8':'fresh 8',rows.length,'rooms to ending',r.ending,'data',r.gain,'profile',done.data,'history',done.history.length)
 }
 await click('resume');await page('map')
 await complete(true,full.total)
 await click('new');await click('role:sniper')
 await click('_#seed');await send('Input.insertText',{text:'ПОЛЮС-19'});await click('start')
 await page('map');await complete(false,full.total+1)
 const final=await state()
 await exportSlot('home','export7',5)
 const last=files.at(-1)
 assert.deepEqual(last.profile,final)
 await go('?qa');await load(files[0].path)
 assert.deepEqual(await state(),full)
 await load(last.path)
 await visit(after,true)
 assert.deepEqual(await state(),final)
 await click('settings')
 const disk=await all()
 for(const [j,obj]of [
  {...final,training:{owned:['deep'],mode:'deep'}},
  {...final,history:[{...final.history[0],receipt7:{before:-13}}]},
  {...last.profile,run:{...files[2].profile.run,edition:9}},
  {...files[1].profile,run:{...files[1].profile.run,cleared:38}}
 ].entries()){
   const file=resolve('broken-'+j+'.json')
   writeFileSync(file,JSON.stringify(obj))
   await select(file);await wait(300)
   assert.equal(await js('qa.g.page'),'settings','bad save '+j)
   assert.deepEqual(await all(),disk)
 }
 await visit(before,true)
 assert.deepEqual(await all(),old)
 await click('resume');await page('reward')
 assert.deepEqual(await state(),files[3].profile)
 assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0)
 console.log('PASS new export, re-import, four corrupt files rejected, original 7.0 checkpoint still playable')
})
