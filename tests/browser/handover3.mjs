// Historical 3-to-4 gate run from the 5.0 directory. Swap only disposable test servers on the
// same ephemeral port. The Chrome profile is unique to this script.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {resolve,join} from 'node:path'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
const current=resolve(process.argv[3]||fileURLToPath(new URL('../../../VOIDWAKE-3D-4.0/',import.meta.url)))
const base=resolve(process.argv[2]||join(current,'../VOIDWAKE-3D'))
const files={'3.0':base,'4.0':current}
for(const [v,dir]of Object.entries(files)){
 assert.ok(readFileSync(join(dir,'index.html'),'utf8').includes('name="application-version" content="'+v+'"'),'Missing '+v)
}
const older=readFileSync(join(current,'tests/fixtures/profile-2.1.json'),'utf8')
let chrome,server,port=0
async function shut(){
 if(!server)return
 if(server.exitCode===null&&server.signalCode===null){
  const done=once(server,'exit')
  server.kill('SIGTERM');await done
 }
 server=null
}
async function start(v){
 await shut()
 const child=server=spawn('/usr/bin/python3',['server.py','--quiet'],{cwd:files[v],env:{...process.env,VOIDWAKE3D_PORT:String(port)},stdio:['ignore','pipe','inherit']})
 const rl=createInterface({input:child.stdout})
 const [line]=await Promise.race([once(rl,'line'),once(child,'exit').then(()=>[''])])
 rl.close()
 const found=/^VOIDWAKE http:\/\/127\.0\.0\.1:(\d+)\/$/.exec(line)
 assert.ok(found,'Failed to start isolated server '+v)
 if(!port)port=Number(found[1])
 assert.equal(Number(found[1]),port)
 process.env.VOIDWAKE3D_PORT=String(port)
 process.env.VOIDWAKE3D_LOCAL_ONLY='1'
}
const slots=()=>chrome.js(`['voidwake.rift.3d','voidwake.rift.3d.previous','voidwake.rift.3d.before-v3'].map(k=>localStorage.getItem(k))`)
const checkVersion=async v=>{
 await chrome.go('?qa')
 assert.equal(await chrome.js(`document.querySelector('[name="application-version"]').content`),v)
 assert.equal(await chrome.js(`fetch('./src/view.js').then(r=>r.text())`),readFileSync(join(files[v],'src/view.js'),'utf8'))
 assert.equal(await chrome.js('location.port'),String(port))
}
async function swap(v){
 const old=await slots()
 assert.ok(old[0])
 const nav=await chrome.send('Page.navigate',{url:'about:blank'})
 assert.ok(!nav.errorText)
 await chrome.wait(150)
 await start(v)
 await checkVersion(v)
 assert.deepEqual(await slots(),old)
 const disk=JSON.parse(old[0])
 assert.deepEqual(await chrome.js('qa.g.v.run'),disk.run)
 assert.deepEqual(await chrome.js('qa.g.v.settings'),disk.settings)
 console.log(JSON.stringify({version:v,save:disk.version,stage:disk.run.stage,seed:disk.run.seed,backup:!!old[1],sameOrigin:true,unchanged:true}))
}
async function act(button){
 return chrome.js(`(()=>{
 const b=[...document.querySelectorAll('button[data-a]:not(:disabled)')].find(e=>e.dataset.a===${JSON.stringify(button)})
 if(!b)throw Error('Missing button '+${JSON.stringify(button)}+' / '+qa.g.page)
 b.click()
 return qa.g.page
 })()`)
}
try{
 await start('3.0')
 chrome=await import('./chrome.mjs')
 await checkVersion('3.0')
 assert.deepEqual(await slots(),[null,null,null])
 assert.equal(await act('new'),'new')
 await chrome.js("(()=>{const f=document.querySelector('#seed'); f.value='ЛАБ-1'; f.dispatchEvent(new Event('input',{bubbles:true}))})()")
 assert.equal(await act('start'),'map')
 await act(await chrome.js(`(document.querySelector('.node.active button[title="Зачистка"]')||document.querySelector('.node.active button')).dataset.a`))
 assert.equal(await act('enter'),'battle')
 await chrome.wait(240)
 await swap('4.0')
 assert.equal(await act('resume'),'battle')
 await chrome.wait(270)
 assert.equal(await chrome.js('qa.g.sim.run.seed'),'ЛАБ-1')
 const reward=await chrome.js(`(async()=>{
  const {pilot}=await import('./tests/pilot.js')
  const s=qa.g.sim
  for(let n=0;n<12000&&!s.done;n++)qa.tick(s,pilot(s))
  if(!s.done)throw Error('No outcome')
  qa.transition()
  return qa.g.page
 })()`)
 assert.equal(reward,'reward')
 const options=await chrome.js('qa.g.v.run')
 await swap('3.0')
 assert.equal(await act('resume'),'reward')
 assert.deepEqual(await chrome.js('qa.g.r'),options)
 assert.equal(await act(await chrome.js("document.querySelector('.card')?.dataset.a||'take'")),'map')
 await swap('4.0')
 assert.equal(await act('resume'),'map')
 assert.equal(await chrome.js('qa.g.r.cleared'),1)
 // Replace only the isolated test profile with the shipped 2.1 fixture.
 await chrome.js(`localStorage.setItem('voidwake.rift.3d',${JSON.stringify(older)})`)
 await checkVersion('4.0')
 assert.equal(await chrome.js('qa.g.v.version'),3)
 assert.equal(await act('resume'),'reward')
 assert.equal(await chrome.js('qa.g.r.seed'),JSON.parse(older).run.seed)
 assert.equal(await act(await chrome.js("document.querySelector('.card')?.dataset.a||'take'")),'map')
 const migrated=await slots()
 assert.equal(migrated[2],older)
 assert.equal(JSON.parse(migrated[0]).version,3)
 await checkVersion('4.0')
 assert.equal(await act('resume'),'map')
 assert.equal(await chrome.js('qa.g.r.cleared'),1)
 console.log(JSON.stringify({source:'2.1',before:2,after:3,legacyCopy:true,continued:true}))
 console.log('PASS 3.0 battle to 4.0, reward back to 3.0, map in 4.0 and legacy 2.1 reload')
}finally{
 try{if(chrome)await chrome.close()}finally{await shut()}
}
