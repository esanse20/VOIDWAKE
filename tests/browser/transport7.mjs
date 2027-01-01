// Use separate local servers and a disposable Chrome process. No real profile.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {join,resolve} from 'node:path'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
const release=fileURLToPath(new URL('../../',import.meta.url))
export async function transfer(version,work){
const tag=version+'.0'
const sibling=join(release,'../VOIDWAKE-3D-'+tag)
const candidates=[sibling,join(release,'../base/VOIDWAKE-3D-'+tag),join(release,'../../../outputs/VOIDWAKE-3D-'+tag)]
const base=resolve(process.argv[2]||process.env['VOIDWAKE_TEST_'+version]||candidates.find(folder=>existsSync(join(folder,'index.html')))||sibling)
const servers=[]
let chrome
async function serve(cwd,version){
 assert.ok(readFileSync(join(cwd,'index.html'),'utf8').includes('name="application-version" content="'+version+'"'))
 const p=spawn('/usr/bin/python3',['-B','server.py','--quiet'],{cwd,env:{...process.env,VOIDWAKE3D_PORT:'0'},stdio:['ignore','pipe','inherit']})
 servers.push(p)
 const rl=createInterface({input:p.stdout})
 const [line]=await Promise.race([once(rl,'line'),once(p,'exit').then(()=>[''])])
 rl.close()
 const port=line.match(/^VOIDWAKE http:\/\/127\.0\.0\.1:(\d+)\/$/)?.[1]
 assert.ok(port,'isolated port for '+version)
 return port
}
try{
 const before=await serve(base,tag),after=await serve(release,'8.0')
 assert.notEqual(before,after)
 process.env.VOIDWAKE3D_PORT=before;process.env.VOIDWAKE3D_LOCAL_ONLY='1'
 chrome=await import('./chrome.mjs')
 const {go,js,send,size,wait,relaunch}=chrome
 const {click,evaluate,page,tap,capture,at}=await import('./actions5.mjs')
 const slots=()=>js('JSON.stringify({...localStorage})')
 const files=[]
 async function visit(port,cold=false){
  await send('Page.navigate',{url:'about:blank'});await wait(190)
  process.env.VOIDWAKE3D_PORT=port
  if(cold)await relaunch()
  await size(1280,720);await go('?qa')
  assert.equal(await js('location.port'),port)
  assert.equal(await js('document.querySelector("[name=application-version]").content'),port===before?tag:'8.0')
 }
 async function exportSlot(stage,folder=stage,format=version-1){
  await go('?qa');await click('settings')
  const dir=resolve(folder);mkdirSync(dir,{recursive:true})
  await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir})
  await click('export')
  let name
  for(let n=0;n<60&&!name;n++){
   name=readdirSync(dir).find(x=>x.endsWith('.json'));if(!name)await wait(65)
  }
  assert.ok(name,'JSON export')
  const path=join(dir,name),raw=readFileSync(path,'utf8'),profile=JSON.parse(raw)
  assert.equal(profile.run?.stage??'home',stage)
  assert.equal(profile.version,format)
  files.push({path,profile,raw})
 }
 async function select(path){
  const doc=await send('DOM.getDocument')
  const field=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#file'})
  assert.ok(field.nodeId)
  await send('DOM.setFileInputFiles',{nodeId:field.nodeId,files:[path]})
 }
 const fight=()=>evaluate(async()=>{
  const {pilot}=await import('./tests/pilot.js')
  const s=qa.g.sim
  for(let k=0;k<60*200&&!s.done;k++)qa.tick(s,pilot(s))
  if(!s.done)throw Error('fight stalled')
  qa.transition();return qa.g.page
 })
 await work({before,after,go,js,send,size,wait,relaunch,click,evaluate,page,tap,capture,at,slots,files,visit,exportSlot,select,fight})
}finally{
 try{if(chrome)await chrome.close()}finally{
  for(const p of servers)if(p.exitCode===null&&p.signalCode===null){
   const closed=once(p,'exit');p.kill('SIGTERM');await closed
  }
 }
}
}
