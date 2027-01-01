// Take a genuine 8.0 map checkpoint into 9.0. Chrome saves and downloads
// only into the disposable directory created by chrome.mjs.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readdirSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'

const release=fileURLToPath(new URL('../../',import.meta.url))
const original=resolve(process.argv[2]||process.env.VOIDWAKE_TEST_8||join(release,'../VOIDWAKE-3D-8.0'))
const servers=[]
let chrome
async function serve(cwd){
 const server=spawn('/usr/bin/python3',['-B','server.py','--quiet'],{
  cwd,env:{...process.env,VOIDWAKE3D_PORT:'0'},stdio:['ignore','pipe','inherit']
 })
 servers.push(server)
 const rl=createInterface({input:server.stdout})
 const [line]=await Promise.race([once(rl,'line'),once(server,'exit').then(()=>[''])])
 rl.close()
 const port=line.match(/^VOIDWAKE http:\/\/127\.0\.0\.1:(\d+)\/$/)?.[1]
 assert.ok(port,'isolated port for '+cwd)
 return port
}

try{
 const before=await serve(original),after=await serve(release)
 assert.notEqual(before,after)
 process.env.VOIDWAKE3D_LOCAL_ONLY='1'
 process.env.VOIDWAKE3D_PORT=before
 chrome=await import('./chrome.mjs')
 const {go,js,send,size,wait,relaunch}=chrome
 const {click,page}=await import('./actions5.mjs')
 const slots=()=>js('({...localStorage})')
 const oldKey='voidwake.rift.3d.v8',key='voidwake.rift.3d.v9'
 async function visit(port,edition){
  if(process.env.VOIDWAKE3D_PORT!==port){
   await send('Page.navigate',{url:'about:blank'});await wait(190)
   process.env.VOIDWAKE3D_PORT=port
   await relaunch()
  }
  await size(1280,720);await go('?qa')
  assert.equal(await js('location.port'),port)
  assert.equal(await js('document.querySelector("[name=application-version]").content'),edition+'.0')
 }
 async function start(seed){
  await click('new');await click('role:sniper');await click('_#seed')
  await send('Input.insertText',{text:seed});await click('start')
 }
 await visit(before,8)
 assert.deepEqual(await slots(),{})
 await start('ВЕГА-1');await page('map')
 await go('?qa');await click('settings')
 const dir=mkdtempSync(resolve('export8-'))
 await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir})
 await click('export')
 let name
 for(let n=0;n<80&&!name;n++){
  name=readdirSync(dir).find(f=>f.endsWith('.json'));if(!name)await wait(65)
 }
 assert.ok(name,'profile download')
 const path=join(dir,name),raw=readFileSync(path,'utf8'),profile=JSON.parse(raw)
 const old=await slots()
 assert.deepEqual(JSON.parse(old[oldKey]),profile)
 assert.equal(profile.run.edition,8)
 assert.equal(profile.run.seed,'ВЕГА-1')
 assert.equal(profile.run.stage,'map')
 assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0)

 await visit(after,9)
 const empty=await slots()
 assert.deepEqual(empty,{})
 await click('settings')
 async function preview(){
  const {root}=await send('DOM.getDocument')
  const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#file'})
  assert.ok(nodeId)
  await send('DOM.setFileInputFiles',{nodeId,files:[path]})
  await page('replace')
  const text=await js('document.querySelector(".modal p").innerText')
  assert.match(text,/Есть активный рейс/)
  assert.match(text,/планировки 8\.0/)
  assert.doesNotMatch(text,/не переносится/)
 }
 await preview();await click('back');await page('settings')
 assert.deepEqual(await slots(),empty)
 assert.equal(await js('qa.g.v.run'),null)
 await preview();await click('install');await page('home')
 const copied=await slots()
 assert.deepEqual(JSON.parse(copied[key]),profile)
 assert.equal(copied[oldKey],undefined)
 await relaunch();await visit(after,9)
 assert.deepEqual(await js('qa.g.v'),profile)
 await click('resume');await page('map')
 assert.deepEqual(await js('qa.g.r'),profile.run)
 await click('_.node.active button[title="Зачистка"]');await click('enter');await page('battle')
 assert.deepEqual(await js('[qa.g.sim.run.edition,qa.g.sim.run.seed,qa.g.sim.run.role]'),[8,profile.run.seed,profile.run.role])
 const continued=JSON.parse((await slots())[key]).run
 assert.deepEqual([continued.edition,continued.stage,continued.seed],[8,'battle',profile.run.seed])
 console.log('PASS 8.0 → 9.0 export, cancel, import, profile equality after restart and first room of the same expedition')

 await go('?qa');await start('ЭХО-9');await page('overwrite');await click('force');await page('map')
 const fresh=JSON.parse((await slots())[key]).run
 assert.deepEqual([fresh.edition,fresh.stage,fresh.seed],[9,'map','ЭХО-9'])
 assert.equal(await js('qa.g.r.edition'),9)
 assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0)
 await visit(before,8)
 assert.deepEqual(await slots(),old)
 assert.equal(readFileSync(path,'utf8'),raw)
 console.log('PASS new edition 9 expedition, source checkpoint and export unchanged')
}finally{
 try{if(chrome)await chrome.close()}finally{
  for(const p of servers)if(p.exitCode===null&&p.signalCode===null){
   const closed=once(p,'exit');p.kill('SIGTERM');await closed
  }
 }
}
