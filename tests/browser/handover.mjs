// Real JSON downloads from 5.0 and file selections in 8.0. No user ports,
// settings, storage, downloads or profiles are read. Only disposable servers.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {transfer} from './transport7.mjs'
await transfer(5,async({before,after,go,js,send,size,wait,relaunch,click,evaluate,page,tap,capture,at,slots,files,visit,exportSlot,select,fight})=>{
 await visit(before)
 assert.equal(await slots(),'{}')
 await click('settings');await click('flag:reduce');await click('back')
 await click('new');await click('_#seed')
 await send('Input.insertText',{text:'ЛАБ-1'});await click('start')
 await exportSlot('map')
 await go('?qa');await click('resume')
 const node=await js('document.querySelector(\'.node.active button[title="Зачистка"]\').dataset.a')
 await click(node);await click('enter');await page('battle')
 await exportSlot('battle')
 await go('?qa');await click('resume')
 assert.equal(await fight(),'reward')
 await exportSlot('reward')
 const old=JSON.parse(await slots())
 await visit(after,true);assert.equal(await slots(),'{}')
 const main='voidwake.rift.3d.v9'
 for(const [j,{path,raw,profile}] of files.entries()){
  await click('settings')
  const disk=JSON.parse(await slots())
  await select(path);await page('replace')
  assert.match(await js('document.querySelector(".modal p").innerText'),/Незаконченный рейс останется в исходной версии/)
  if(!j)await capture('confirm')
  await click('back')
  assert.deepEqual(JSON.parse(await slots()),disk)
  await select(path);await page('replace');await click('install')
  await page('home')
  const saved=JSON.parse(await slots())
  assert.equal(saved[main+'.before-v5'],files[0].raw)
  assert.equal(readFileSync(path,'utf8'),raw)
  const expected={...profile,version:5,training:{owned:[],mode:''},run:null,
   roles:[...new Set([...profile.roles,'cryo'])],weapons:[...new Set([...profile.weapons,'disc'])]}
  assert.deepEqual(JSON.parse(saved[main]),expected)
  await visit(after,true)
  assert.deepEqual(await js('qa.g.v'),expected)
  assert.equal(await js('!!document.querySelector("[data-a=resume]")'),false)
  const stage=profile.run.stage
  await capture('carried-'+stage)
  console.log('PASS 5.0 → 8.0',stage,'file, warning, cancel, install, fresh process and exact progress')
  await go('?qa')
 }
 await click('settings')
 const baseline=JSON.parse(await slots())
 const torn=await evaluate(async()=>{
  const {start,enter,options,advance}=await import('./src/run.js')
  const {fresh,parse}=await import('./src/save.js')
  const v=fresh(),r=v.run=start('ПОЛЮС-19')
  for(let n=0;n<3;n++){enter(r,options(r)[0].id);advance(r)}
  r.contour.track.splice(1,1)
  const raw=JSON.stringify(v)
  parse(raw) // each field alone is still the expected type
  return raw
 })
 for(const [i,raw]of ['{',JSON.stringify({version:5}),JSON.stringify({...files[0].profile,run:{...files[0].profile.run,path:['7-0']}}),torn].entries()){
  const file=resolve('bad'+i+'.json')
  writeFileSync(file,raw);await select(file);await wait(230)
  await at('document.querySelector("#toast").innerText.includes("повреждены")')
  assert.deepEqual(JSON.parse(await slots()),baseline)
  await page('settings')
 }
 // A slow file must not reopen an obsolete confirmation after leaving settings.
 await js(`window.nativeRead=File.prototype.text
 File.prototype.text=function(){const file=this;return new Promise(ok=>window.releaseRead=()=>ok(nativeRead.call(file)))}
 true`)
 await select(files[0].path)
 await at('!!window.releaseRead')
 await click('back');await page('home')
 await js('File.prototype.text=nativeRead;releaseRead();delete window.nativeRead;delete window.releaseRead')
 await wait(250);await page('home')
 assert.deepEqual(JSON.parse(await slots()),baseline)
 console.log('PASS torn station log and delayed file read after closing settings leave all slots intact')
 await click('new');await click('start');await page('map')
 assert.equal(await js('!!qa.g.v.run.contour'),true)
 assert.equal(await js('qa.g.v.settings.reduce'),true)
 await visit(before,true);assert.deepEqual(JSON.parse(await slots()),old)
 await click('resume');await page('reward')
 assert.deepEqual(await js('qa.g.v.run'),files[2].profile.run)
 assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0)
 console.log('PASS corrupt files, route upgrade, original 5.0 profile intact, distinct loopback ports')
})
