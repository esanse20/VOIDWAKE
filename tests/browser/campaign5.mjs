// Fresh, earned profile shared across the six campaigns. Menu, map, store,
// rewards and cabinet actions are real Chrome clicks. Combat and walking
// consume fixed-step control inputs at accelerated speed, no stat edits.
import {go,js,send,size,wait,relaunch,close} from './chrome.mjs'
import {click,evaluate,page,at,capture} from './actions5.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const roster=[
 ['vanguard','runner','route',[],0,'bbbbb',0],
 ['sniper','plot','tuner',['salvage'],1,'ssxbs',0],
 ['engineer','skiff','bridge',['shift'],1,'bxxxs',3],
 ['titan','march','abyss',['hounds','outage'],3,'bbssb',2],
 ['ghost','counter','medic',['outage'],0,'bssbs',1],
 ['conduit','catch','master',['shift','hounds','salvage','outage'],2,'bbsxs',2]
]
const data=[],checks=new Set(),campaigns=process.argv.includes('--short')?roster.slice(0,2):roster
const slot="localStorage.getItem('voidwake.rift.3d.v9')"
const disk=()=>js(slot)
const status=()=>js('[qa.g.page,qa.g.r?.cleared,!!document.querySelector("#game[data-volatile]")]')
const menu=(action,ms=48)=>click(action,ms)
const entry=async()=>{await size(1280,720);await go('?qa');await js('import("./tests/boarding5.js").then(m=>{window.officer=m;return true})')}
async function restart(tag,stage){
 const before=await disk()
 assert.ok(before)
 const v=JSON.parse(before)
 if(stage!=='report')assert.equal(v.run.stage,stage)
 await relaunch();await entry()
 assert.equal(await disk(),before)
 // Compare the entire checkpoint, including the boarding ticket, history,
 // contract, unlocked kits and any reservation for a paid shortcut.
 assert.deepEqual(await js('JSON.parse(JSON.stringify(qa.g.v))'),v)
 if(stage!=='report'){await menu('resume');await page(stage)}
 checks.add(tag);console.log('PASS cold',tag,v.run?.cleared??'report',v.wins,v.data)
}
async function run(spec,j){
 const [role,style,contract,protocols,level,path,ending]=spec
 const first=j===0,seed='РЕЙС-'+(37+j*3)
 const rules={ordinal:j,branches:path.split('').map(k=>({b:'bold',s:'safe',x:'shortcut'})[k]),depot:j===2,fail:j===1,contract,risky:!(j%2),research:true,ending}
 const log={role,style,contract,protocols,level,seed,steps:[],ui:[]}
 data.push(log)
 await page('home')
 await menu('new');await menu('role:'+role)
 if(await js('!!document.querySelector("[data-a=unlock]")'))await menu('unlock')
 await menu('brief');await menu('style:'+style);await menu('btab:rules')
 if(first)assert.equal(await js('document.querySelectorAll(\'[data-a^="rule:"]:enabled\').length'),0)
 else assert.equal(await js('document.querySelectorAll(\'[data-a^="rule:"]:enabled\').length'),4)
 for(const q of protocols)await menu('rule:'+q)
 if(j===5||j===1)await capture('rules-'+role)
 await menu('btab:duty');await menu('duty:'+contract);await menu('back')
 for(let n=0;n<level;n++)await menu('level')
 await menu('_#seed')
 await send('Input.insertText',{text:seed});await menu('start')
 await page('map')
 assert.deepEqual(await js('[qa.g.r.role,qa.g.r.specialty,qa.g.r.contract,qa.g.r.protocols,qa.g.r.seed,qa.g.r.difficulty]'),[role,style,contract,protocols,seed,level])
 if(j===1)await restart('abyss','map')
 let ready=-1
 for(let steps=0;steps<380;steps++){
  const [view,atRoom,bad]=await status()
  assert.ok(!bad,'storage volatile '+view+' '+atRoom)
  if(view==='report')break
  if(view==='battle'){
   if(first&&atRoom===0&&!checks.has('arrival'))await restart('arrival','battle')
   const info=await evaluate(route=>window.officer.play(route),rules)
   log.steps.push(info)
   if(info.trial||info.done==='failed'||!(atRoom%8))console.log('ROOM',role,JSON.stringify(info))
   continue
  }
  if(view==='map'&&first&&atRoom===4&&!checks.has('junction'))await restart('junction','map')
  if(view==='reward'&&first&&!checks.has('reward'))await restart('reward','reward')
  if(view==='failed')await capture('failed-'+role)
  const list=await evaluate(q=>window.officer.choose(qa.g,q),rules)
  const boarding=view==='map'&&list[0].startsWith('node:')
  if(boarding&&atRoom===ready)throw Error('Stalled boarding at '+atRoom)
  log.ui.push([atRoom,view,list])
  for(const action of list)await menu(action)
  if(boarding){
   ready=atRoom
   if((j===0||j===2||j===5)&&await js('!!document.querySelector("[data-a=trial]:enabled")')){
    await menu('trial');log.ui.at(-1)[2].push('trial')
    await capture('trial-'+role+'-'+atRoom)
   }
   if(atRoom%8===4&&j===2)await capture('shortcut-'+atRoom)
   if(atRoom===22&&j===2)await capture('stranger')
   if(rules.risky&&atRoom%8===4&&await js('!!document.querySelector("[data-a=risk]:enabled")')){
    await menu('risk');log.ui.at(-1)[2].push('risk')
    if(atRoom===12&&first)await capture('premium')
   }
   await menu('enter');await page('battle')
  }
 }
 await page('report')
 const result=await js('qa.g.v.history[0]')
 assert.equal(result.seed,seed)
 assert.equal(result.mode,j?'abyss':'normal')
 assert.equal(result.specialty,style)
 assert.equal(result.contract,contract)
 assert.deepEqual(result.protocols,protocols)
 log.result=result
 console.log('RESULT',role,result.win,result.cleared,result.bosses,result.damage,result.source,
 'contract',result.fulfilled,'credits',result.credits,'links',Object.keys(result.stats.links),'developed',Object.keys(result.evolutions),'moves',log.ui.length)
 writeFileSync('campaigns.json',JSON.stringify(data,null,2))
 await menu('recTab:path');await capture('report-'+role)
 assert.equal(await js('document.querySelectorAll(".causal .expeditionReport").length'),3)
 assert.ok(result.win&&result.cleared===40&&result.bosses===5)
 assert.equal(result.contour.track.length,40)
 if(j===2){
  assert.deepEqual(result.echoes,[0,1,2,3,4]);assert.equal(result.ending,3)
  assert.ok(result.contour.found>=1&&result.contour.crossed>=1)
  assert.ok(result.contour.track.some(row=>row.trial==='echo'))
 }
 if(first||j===2||j===5)await restart('after-'+role,'report')
 else await menu('home')
}
try{
 await entry();assert.equal(await disk(),null)
 for(const [j,spec]of campaigns.entries())await run(spec,j)
 const overview=await js('({total:qa.g.v.total,wins:qa.g.v.wins,roles:qa.g.v.roles,catalog:qa.g.v.catalog,records:qa.g.v.history.length})')
 assert.equal(overview.total,campaigns.length);assert.equal(overview.wins,campaigns.length)
 assert.equal(overview.catalog.dives,campaigns.length-1)
 assert.equal(overview.catalog.depths,campaigns.length-1)
 assert.ok(data.some(r=>r.steps.some(x=>x.done==='failed')))
 assert.ok(data.some(r=>r.result.contour.track.some(x=>x.trial==='petals')))
 assert.ok(data.some(r=>r.result.contour.track.some(x=>x.trial==='horizon')))
 if(campaigns.length===6){
  assert.equal(overview.roles.length,7)
  // The fresh profile now contains six earned results. Only the test's
  // own isolated JSON file can seed the independent real-time checks.
  const raw=await disk()
  assert.deepEqual(JSON.parse(raw).history,data.slice().reverse().map(c=>c.result))
  assert.equal(JSON.parse(raw).run,null)
  writeFileSync('pilot5.json',raw)
 }
 await menu('history');await menu('results:abyss')
 assert.equal(await js('document.querySelectorAll(".entry").length'),campaigns.length-1)
 await capture('abyss-log')
 await menu('results:normal');await menu('inspect:'+(campaigns.length-1))
 await menu('recTab:path');await capture('original-route')
 console.log('PASS campaigns',campaigns.length,'cold',Array.from(checks).join(','),'overview',JSON.stringify(overview))
}catch(e){
 await capture('fault')
 console.log('LAST',JSON.stringify(await status()),data.at(-1)?.ui.slice(-2))
 writeFileSync('campaigns.json',JSON.stringify(data,null,2));throw e
}finally{await close()}
