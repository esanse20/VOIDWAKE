import {tmpdir} from 'node:os'
import {spawn} from 'node:child_process'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
const out=mkdtempSync(resolve(tmpdir(),'voidwake-qa-'))
process.chdir(out)
console.log('QA',out)
const profile=mkdtempSync(resolve('./chrome-'))
// Opt-in benchmark variant. This file is created only inside the empty
// per-test directory above. Never read or edit the owner's Chrome profile.
if(process.env.VOIDWAKE_QA_SAVER_OFF==='1'){
 writeFileSync(resolve(profile,'Local State'),JSON.stringify({performance_tuning:{battery_saver_mode:{state:0}}}),{flag:'wx'})
 console.log('Temporary profile, battery_saver_mode.state = 0')
}
const loopbackOnly=process.env.VOIDWAKE3D_LOCAL_ONLY==='1'
let id=0,buf='',socket={},sessionId,errors=[],permitted=0,blocked=0
let proc
function startChrome(){
 proc=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--enable-automation','--mute-audio','--user-data-dir='+profile,'--disable-background-networking','--no-default-browser-check','--no-first-run','--disable-sync','--disable-extensions','--remote-debugging-pipe','about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe']})
 proc.stderr.on('data',d=>{if(/FATAL/.test(d))console.log(d.toString())})
 proc.stdio[4].setEncoding('utf8')
 proc.stdio[4].on('data',d=>{buf+=d;let end
 while((end=buf.indexOf('\0'))>=0){
  const m=JSON.parse(buf.slice(0,end));buf=buf.slice(end+1)
  if(m.id)socket[m.id](m)
  if(loopbackOnly&&m.method==='Fetch.requestPaused'){
    const {requestId,request}=m.params
    const url=new URL(request.url)
    const local=url.origin==='http://127.0.0.1:'+(process.env.VOIDWAKE3D_PORT||8790)
    if(local||url.protocol==='data:'||url.protocol==='blob:'||url.protocol==='about:'||url.protocol==='file:'){
     permitted++
     send('Fetch.continueRequest',{requestId},m.sessionId)
    }else{
     blocked++;errors.push('Non-local resource')
     send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'},m.sessionId)
    }
  }
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error'){
    const issue=m.params.args.map(a=>String(a.value??a.description)).join(' ').slice(0,1720)
    errors.push(issue);console.log('Console error',issue)
  }
  if(m.method==='Runtime.exceptionThrown'||m.method==='Log.entryAdded'&&m.params.entry.level==='error'){errors.push(m.params);console.log(JSON.stringify(m.params).slice(0,850))}
 }})
}
export function send(method,params={},route=sessionId){return new Promise(ok=>{socket[++id]=m=>{delete socket[m.id];ok(m.result||m.error)};proc.stdio[3].write(JSON.stringify({id,method,params,sessionId:route})+'\0')})}
// A second zero-gain stage *after* the game's output in isolated QA
// tabs. Internal meters and audio tests still see the original signal.
// Never change the game mix, macOS volume or a normal Chrome profile.
export async function quietTab(route=sessionId){
 const result=await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
   const gates=new WeakMap(),connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(node,...args){
    if(node!==this.context.destination||!(this.context instanceof AudioContext))return connect.call(this,node,...args)
    let sink=gates.get(this.context)
    if(!sink){
     sink=this.context.createGain()
     sink.gain.value=0
     connect.call(sink,node)
     gates.set(this.context,sink)
    }
    connect.call(this,sink,...args)
    return node
   }
   Object.defineProperty(window,'testOutputGain',{value:c=>gates.get(c)?.gain.value})
 })()`},route)
 if(!result.identifier)throw Error('Missing silent QA output')
 // Earlier fixed-input tests run with automatic lessons off. The new
 // contact scenarios and ordinary player URLs use the shipped defaults.
 if(!/\/(matter9|cards8|first8|player8|notice8)\.mjs$/.test(process.argv[1]))await send('Page.addScriptToEvaluateOnNewDocument',{source:"addEventListener('load',()=>{if(window.qa)qa.manualCards=true},{once:true})"},route)
 if(loopbackOnly){
  const res=await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]},route)
  if(res.code)throw Error('Cannot restrict page requests to local files')
 }
}
export const wait=n=>new Promise(r=>setTimeout(r,n))
export const size=(width=1440,height=810,deviceScaleFactor=1)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor,mobile:false})
export async function js(expression,route=sessionId){let r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},route);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result?.value}
export async function shot(file){await wait(300);const r=await send('Page.captureScreenshot',{format:'png'});writeFileSync(file,Buffer.from(r.data,'base64'))}
export async function go(path=''){
 const url='http://127.0.0.1:'+(process.env.VOIDWAKE3D_PORT||8790)+'/'+path
 const old=await js('performance.timeOrigin')
 const req=await send('Page.navigate',{url})
 if(req.errorText)throw Error('Navigation '+url+': '+req.errorText)
 // The dynamic developer import can finish after the document load event.
 // Also distinguish a reload of the same URL from the last document.
 const ready=`performance.timeOrigin!==${old}&&location.href===${JSON.stringify(new URL(url).href)}&&document.readyState==='complete'&&
  (!new URLSearchParams(location.search).has('qa')||!!window.qa)&&document.fonts.status==='loaded'`
 const deadline=Date.now()+20000
 await wait(680)
 while(Date.now()<deadline){
  if(await js(ready))return
  await wait(60)
 }
 throw Error('Timed out waiting for '+url+' '+await js('JSON.stringify([location.href,document.readyState,!!window.qa,document.fonts.status])'))
}
// On macOS Chrome helpers may inherit a debugging pipe. Release our ends
// once the browser we launched exits, even when its final reply was lost.
async function stopChrome(){
 if(proc.exitCode===null&&proc.signalCode===null){
  const done=new Promise(resolve=>proc.once('exit',resolve))
  const timer=setTimeout(()=>proc.kill('SIGTERM'),5000)
  send('Browser.close')
  await done
  clearTimeout(timer)
 }
 for(const channel of proc.stdio.slice(2))channel?.destroy()
}
export async function close(){
 await stopChrome()
 // Only the fresh browser directory from this process. Leave PNGs and logs beside it.
 try{rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
 catch(err){console.warn('Chrome test profile retained',err.code)}
 if(loopbackOnly){
  console.log('Local requests',JSON.stringify({permitted,blocked}))
  if(!permitted)errors.push('Page request check did not run')
 }
 if(errors.length)process.exitCode=1
}
async function connect(){
 startChrome()
 await openIsolatedTarget()
 await size();await go()
}
// A genuine new Chrome process reusing just this test's temporary profile.
// No caller can supply a directory, and every new session verifies mute.
export async function relaunch(){
 const previous=proc.pid
 await stopChrome()
 if(proc.exitCode!==0)throw Error('Chrome did not close normally')
 buf='';socket={};sessionId=undefined
 await connect()
 if(proc.pid===previous)throw Error('Chrome process was not replaced')
}
try{await connect()}catch(err){await close();throw err}

async function openIsolatedTarget(){
 const {targetId}=await send('Target.createTarget',{url:'about:blank'})
 sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId
 const args=await send('Browser.getBrowserCommandLine')
 if(!args.arguments?.includes('--mute-audio'))throw Error('Cannot confirm muted Chrome launch')
 await send('Runtime.enable');await send('Page.enable');await send('Log.enable')
 await quietTab()
 return targetId
}
// Keep the process alive when closing a battle. The successor is always
// another muted about:blank target in this process's disposable profile.
export async function replaceTestTab(){
 const prior=(await send('Target.getTargetInfo')).targetInfo.targetId
 // Attach through the browser, not as a child of the target being closed.
 sessionId=undefined
 const next=await openIsolatedTarget()
 if(!next||prior===next||!(await send('Target.closeTarget',{targetId:prior})).success)throw Error('Target did not close')
 for(let j=0;j<40;j++){
  const {targetInfos}=await send('Target.getTargets')
  if(targetInfos.every(t=>t.targetId!==prior))return
  await wait(50)
 }
 throw Error('Closed tab still active')
}
