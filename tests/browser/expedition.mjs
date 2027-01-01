import {js,send,close,shot,wait,go,size,relaunch} from './chrome.mjs'
import {writeFileSync} from 'node:fs'
const seen=new Set(),log=[],archive=process.argv.includes('--archive')
const cold=process.argv.includes('--cold')
async function restorePage(where){
 const slot="localStorage.getItem('voidwake.rift.3d.v9')"
 const original=cold&&await js(slot)
 if(cold){await relaunch();await size(1600,900)}
 await go('?qa')
 if(cold){
  if(!original||await js(slot)!==original)throw Error('Profile mismatch after full Chrome restart at '+where)
  console.log('PASS new Chrome process, same saved profile at '+where)
 }
}
const press=async a=>js(`(()=>{let b=document.querySelector('[data-a="${a}"]:not(:disabled)');if(!b)throw Error('button ${a} inactive or missing '+qa.g.page);b.click();return qa.g.page})()`)
// Version 5 asks which reserve item to dismantle before accepting overflow.
// The original 40-step behaviour is retained for all other screens.
async function act(a){
 const page=await press(a)
 if(page!=='cargoChoice')return page
 const offer=await js(`document.querySelector('[data-a^="tradeIn:"]:not(:disabled)').dataset.a`)
 console.log('reserve decision',offer)
 return press(offer)
}
const check=async (n,force=false)=>{
 if(force||!seen.has(n)){seen.add(n);await wait(300);await shot('./final-'+n+'.png')}
}
const pilot=async()=>js(`(async()=>{const {pilot}=await import('./tests/pilot.js')
 const {g,tick}=qa,s=g.sim
 let frames=0,n=0,visited=false
 while(!s.done&&n<60*230){
  if(${archive}&&!visited&&s.world&&s.run.depth===0&&(s.complete||s.peaceful)){
   const w=s.world,p=s.p,step=()=>new Promise(r=>requestAnimationFrame(r))
   const hold=f=>{for(let k=0;k<f;k++)tick(s,{})}
   const use=async q=>{
     const d=()=>Math.hypot(q.x-p.x,q.z-p.z)
     for(let k=0;d()>1.24&&k<3100;k++)tick(s,s.toward(p,q))
     hold(42)
     if(d()>1.66)throw Error('unreachable '+q.kind+' '+s.sector+' / '+d())
     tick(s,{tapUse:true});hold(75)
     if(!q.used&&q.kind!=='lift')throw Error('inactive '+q.kind)
     await step()
   }
   for(const kind of ['relay','cache']){
    const q=w.sites.find(a=>a.kind===kind)
    if(q&&!q.used)await use(q)
   }
   await use(w.echo)
   if(s.discovery.secrets<2)throw Error('lost signal '+s.sector)
   await use(w.express)
   visited=true
  }
  tick(s,pilot(s));n++
  if(n%360===0){frames++;await new Promise(r=>requestAnimationFrame(r))}
 }
 if(!s.done)throw Error('Timeout: '+s.kind+'/'+s.task+' '+JSON.stringify([s.p.x,s.p.z,s.door,s.complete,s.items,s.enemies.map(e=>[e.type,e.hp,e.x,e.z])]))
 qa.transition()
 return [g.page,s.kind,s.task,s.kills,Math.round(s.p.hp),Math.round(s.t),s.perfect,s.received|0,qa.stage.gl.info.memory.geometries]
})()`)
try{
 await size(1600,900);await go('?qa')
 await act('new');await check('select')
 await js(`let f=document.querySelector('#seed');f.value='ЛАБ-1';f.dispatchEvent(new Event('input',{bubbles:true}))`)
 await act('start');await check('route')
 for(let j=0;j<40;j++){
   let [opt,depth,sector]=await js(`[Array.from(document.querySelectorAll('.node.active button')).map(b=>[b.dataset.a,b.title]),qa.g.r.depth,qa.g.r.sector]`)
   let pick=opt.find(b=>b[1]==='Обменник')||opt.find(b=>['Сигнал','Разлом','Архив','Тайник'].includes(b[1]))||opt[0]
   await act(pick[0])
   if(j===3||j===19)await check('middle'+j)
   if(await js(`!!document.querySelector('[data-a="repair"]:not(:disabled)')`))await act('repair')
   await act('enter')
   await js(`new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`)
   if(j===0||sector>0&&depth===0||depth===7){await wait(depth===7?2730:1250);await check((depth===7?'chief':'area')+sector)}
   const a=await pilot()
   log.push([j+1,...a]);console.log(log.at(-1).join(' '))
   const result=a[0]
   if(result==='report')break
   if(result==='core'){await check('core')
     const before=await js('JSON.stringify(qa.g.r)')
     await restorePage('core')
     if(await act('resume')!=='core'||before!==await js('JSON.stringify(qa.g.r)'))throw Error('Epilogue state lost')
     console.log('epilogue reload identical')
     if(archive){
      if(!await js('!document.querySelector(\'[data-a="end:3"]\').disabled'))throw Error('archive gate')
      await act('end:3')
     }else await act('end:0')
     break}
   await check(result)
   if(result==='shop'){
    for(const action of ['service','buy:0'])if(await js(`!!document.querySelector('[data-a="${action}"]:not(:disabled)')`))await act(action)
    await act('next')
   }else if(result==='event'||result==='repair')await act(await js(`document.querySelector('[data-a^="answer:"]:not(:disabled)').dataset.a`))
   else if(result==='reward')await act(await js("document.querySelector('.card')?.dataset.a||'take'"))
   else if(result==='failed')await act('next')
   if(j===0){
    const old=await js('JSON.stringify(qa.g.r)')
    await restorePage('map')
    if(!await js('!!qa.g.v.run'))throw Error('save not restored')
    await act('resume')
    if(old!==await js('JSON.stringify(qa.g.r)'))throw Error('Map state differs on resume')
    console.log('reload identical',true)
   }
   if(j===20){await act('journal');await check('gear');await act('back')}
 }
 await check('result')
 console.log(await js('[qa.g.page,qa.g.result]'))
 if(!await js('qa.g.page==="report"&&qa.g.result.win&&qa.g.result.cleared===40&&qa.g.result.bosses===5'))throw Error('result incomplete')
 const original=await js('JSON.stringify(qa.g.result)')
 await act('recTab:combat');await check('analysis')
 await act('recTab:gear');await check('modlist')
 await act('recTab:path');await check('decisions')
 if(archive){
   await restorePage('archive')
   if(await js('JSON.stringify(qa.g.v.history[0])')!==original||!await js('qa.g.v.history[0].echoes.length===5&&qa.g.v.history[0].ending===3'))throw Error('missing ending')
   await act('history');await check('history');await act('inspect:0');await check('log')
   await act('back');await act('back');await act('codex');await act('tab:3')
   for(let j=0;j<5;j++){
    await act('tape:'+j);await check('signal'+j)
    if(!await js('qa.stage.gallery.id==='+j))throw Error('gallery '+j)
   }
   console.log('archive ending 5/5, codex and full report verified after reload')
 }else{
   await act('retry')
   await act('enter')
   console.log('restart',await js('[qa.g.page,qa.g.r.cleared,qa.g.r.bosses]'))
   console.log('loss',await js(`(async()=>{const s=qa.g.sim,{loseFight}=await import('./tests/firstContact7.js');loseFight(s);qa.transition();return [s.done,s.source,qa.g.page]})()`))
   await check('loss')
   if(!await js('qa.g.page==="report"&&!qa.g.result.win&&qa.g.result.harm.length>0'))throw Error('missing death')
   await restorePage('loss')
   if(await js('JSON.stringify(qa.g.v.history[1])')!==original||!await js('qa.g.v.total===2&&qa.g.v.wins===1&&qa.g.v.history.length===2'))throw Error('lost progress')
   await act('history');await check('history');await act('inspect:1');await check('log')
   console.log('won, lost, restarted and verified two saved reports after reload')
 }
} finally{writeFileSync('./full.json',JSON.stringify(log));await close()}
