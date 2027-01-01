import {js,send,close,shot,wait,go,size} from './chrome.mjs'
import {writeFileSync,readFileSync,existsSync,readdirSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const check=(x,msg)=>{if(!x)throw Error(msg);console.log('PASS',msg)}
const act=async a=>js(`(()=>{let b=document.querySelector('[data-a="${a}"]:not(:disabled)');if(!b)throw Error('button ${a} inactive or missing '+qa.g.page);b.click();return qa.g.page})()`)
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code.replace('Key','')});await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code.replace('Key','')})}
const round=async()=>js(`(async()=>{const {pilot}=await import('./tests/pilot.js')
 const {g,tick}=qa,s=g.sim
 for(let n=0;!s.done&&!s.vault&&n<21000;n++)tick(s,pilot(s))
 qa.transition()
 return g.page})()`)
try{
 await go('?qa')
 await act('new');await act('daily');await act('start')
 check(await js('qa.g.r.daily&&qa.g.r.seed.length===10'),'daily date')
 await act('enter');await wait(300)
 await key('Escape');check(await js('qa.g.page==="pause"'),'pause')
 await act('settings');await act('bind:dash');await key('ShiftLeft')
 check(await js("qa.g.v.settings.keys.dash==='ShiftLeft'"),'remapping')
 await act('bind:survey');await key('KeyB')
 check(await js('qa.g.v.settings.survey==="KeyB"'),'map binding')
 await act('flag:auto');await act('flag:hold');await act('flag:reduce');await act('flag:quality')
 await act('back');await act('resumeBattle');await key('KeyB')
 check(await js('qa.g.page==="survey"'),'map pause after remap')
 await key('KeyB')
 check(await js('qa.g.page==="battle"'),'map resume after remap')
 await key('ShiftLeft');await wait(80)
 check(await js('qa.g.sim.p.dashCd>0'),'dash rebound')
 await round()
 if(await js('qa.g.page==="reward"'))await act('take')
 await act('back')
 if(await js('qa.g.page!=="home"'))await js("qa.go('home')")
 await act('settings');await act('reset');await act('back')
 check(await js('qa.g.v.run!==null'),'cancel reset')
 const dir=resolve('./files');mkdirSync(dir,{recursive:true})
 await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir})
 await act('export');await wait(450)
 const file=resolve(dir,readdirSync(dir).filter(x=>x.endsWith('.json')).sort().at(-1))
 const data=JSON.parse(readFileSync(file,'utf8'))
 check(data.settings.auto&&!!data.run,'export file')
 await act('reset');await act('wipe')
 check(await js('qa.g.v.run===null'),'confirmed test reset')
 await act('settings')
 const doc=await send('DOM.getDocument')
 const f=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#file'})
 await send('DOM.setFileInputFiles',{nodeId:f.nodeId,files:[file]});await wait(260)
 // Fail the write only in this throwaway tab, leaving the last disk state intact.
 await js(`window.nativeSet=Storage.prototype.setItem
   Storage.prototype.setItem=function(){throw new DOMException('Test quota','QuotaExceededError')}`)
 await act('install')
 check(await js('qa.g.v.run.seed==="'+data.run.seed+'"'),'restore from file')
 check(await js(`document.getElementById('toast').textContent.includes('только в память')&&
   !document.querySelector('.homeFoot .onDisk').getClientRects().length&&
   document.querySelector('.homeFoot .inMemory').getClientRects().length===1&&
   JSON.parse(localStorage.getItem('voidwake.rift.3d.v9')).run===null`),'import with unavailable storage keeps disk and reports memory-only session')
 await act('settings')
 check(await js('!!document.querySelector("footer .inMemory").offsetWidth'),'export reminder in settings')
 await js('Storage.prototype.setItem=nativeSet;delete window.nativeSet')
 await act('flag:auto')
 check(await js('!!document.querySelector("footer .onDisk").offsetWidth&&JSON.parse(localStorage.getItem("voidwake.rift.3d.v9")).run.seed===qa.g.v.run.seed'),'autosave resumes after storage recovery')
 // Write a second time to rotate the in-memory import into the backup.
 await act('flag:numbers')
 await js("localStorage.setItem('voidwake.rift.3d.v9','bad-json')")
 await go('?qa')
 check(await js("qa.g.v.run&&!!qa.g.broken"),'recovery copy')
 await act('hangar');await act('lab');await act('labItems');await act('mod:wing');await act('mod:drone');await act('back');await act('boss')
 await act('start');await wait(2850);console.log(await js('[qa.g.page,qa.g.sim?.t,qa.g.c,qa.g.sim?.enemies.map(e=>e.type),qa.g.sim?.drones.length]'))
 check(await js("qa.g.sim.enemies[0]?.type==='mother'&&qa.g.sim.drones.length===1"),'lab build and boss')
 await key('Escape');await act('retire')
 check(await js('qa.g.page==="lab"&&qa.g.v.run.seed==="'+data.run.seed+'"'),'lab is isolated')
 await js(`(async()=>{const {start,enter,options,advance}=await import('./src/run.js'),{room}=await import('./src/room.js')
 for(let j=0;j<120;j++){
 const r=start('ЗАЛ-'+j)
 const a=options(r).find(n=>n.kind==='battle');enter(r,a.id);advance(r)
 // 6.0 leaves optional portals at depths 0, 3 and 5.
 for(let k=1;k<3;k++){enter(r,options(r)[0].id);advance(r)}
 const b=options(r).find(n=>!n.task);if(!b)continue;enter(r,b.id)
 const loc=room(r)
 if(!loc.secret)continue
 qa.g.testing=false;qa.g.v.run=r;qa.command('resume')
 const s=qa.g.sim
 for(let k=0;k<1450&&!s.vault;k++)qa.tick(s,{...s.toward(s.p,s.secret),use:Math.hypot(s.p.x-s.secret.x,s.p.z-s.secret.z)<1.55})
 if(s.vault){qa.transition();return true}
 }
})()`)
 check(await js("qa.g.sim?.kind==='vault'"),'physical secret entrance')
 check(await js('!document.getElementById("fieldBag").hidden&&getComputedStyle(document.getElementById("skill")).display==="none"'),'safe-area stash replaces combat skills')
 await wait(400);await shot('./vault.png')
 check(await js('!!qa.stage.root.getObjectByName("Капсула архива")?.getObjectByName(qa.g.sim.gift.id)&&document.getElementById("count").textContent.includes("Вскройте капсулу")'),'vault displays the awarded weapon')
 await js(`(()=>{const s=qa.g.sim;for(let i=0;i<110&&s.p.z-s.terminal.z>1.83;i++)qa.tick(s,s.toward(s.p,s.terminal))})()`)
 await wait(200)
 check(await js('document.getElementById("hint").textContent.includes(qa.g.sim.gift.name)'),'capsule prompt names the same weapon')
 await shot('./preview.png')
 await js(`(()=>{const s=qa.g.sim;for(let k=0;k<600&&!s.done;k++)qa.tick(s,{...s.toward(s.p,s.complete?s.door:s.terminal),use:true});qa.transition()})()`)
 check(await js("qa.g.sim?.kind!=='vault'&&qa.g.r.inventory.length===2"),'secret reward and exit')
 await key('Escape');await act('settings');await act('flag:numbers')
 check(await js(`JSON.parse(localStorage.getItem('voidwake.rift.3d.v9')).run.inventory.length===1&&qa.g.v.run.log.length===0&&qa.g.r.inventory.length===2`),'settings cannot bank uncommitted vault loot')
 await act('back');await act('resumeBattle')
 await round()
 check(await js("qa.g.v.run.inventory.length===2&&JSON.parse(localStorage.getItem('voidwake.rift.3d.v9')).run.inventory.length===2"),'loot persisted exactly at room exit')
 check(await js("qa.g.r.secrets===1"),'cache counted once')
 const stash=await js('JSON.stringify(qa.g.v.run)')
 await go('?qa');await act('resume')
 check(await js('JSON.stringify(qa.g.v.run)')===stash,'after reload one committed vault, same weapon, no duplicate')
 console.log('tests complete')
}finally{await close()}
