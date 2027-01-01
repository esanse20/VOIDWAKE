import {js,send,close,shot,wait,go,size} from './chrome.mjs'
const check=(x,k)=>{if(!x)throw Error(k);console.log('PASS',k)}
const act=async a=>js(`(()=>{const b=document.querySelector('[data-a="${a}"]:not(:disabled)');if(!b)throw Error('Missing ${a} on '+qa.g.page);b.click();return qa.g.page})()`)
const snap=async key=>shot(key+'.png')
try{
 await go('?qa');await size(1600,900)
 await act('history');await snap('empty');await act('back')
 await act('new');await act('daily');const seed=await js('qa.g.c.seed');await act('start');await act('enter')
 check(await js(`(async()=>{const {loseFight}=await import('./tests/firstContact7.js');loseFight(qa.g.sim);qa.transition();return qa.g.page==='report'&&qa.g.result.harm.length>0&&qa.g.result.harm.at(-1).hp>0})()`),'death registered')
 const original=await js('JSON.stringify(qa.g.result)')
 await snap('death');await act('recTab:path');await snap('decisions');await act('recTab:combat');await snap('poor')
 await act('retry')
 check(await js('qa.g.r.daily&&qa.g.r.seed')===seed,'daily retry preserves rules and seed')
 await go('?qa')
 check(await js('JSON.stringify(qa.g.v.history[0])')===original,'records unchanged after reload')
 await act('history');await act('inspect:0');check(await js('qa.g.page==="archive"&&!!document.querySelector(".wounds")'),'open saved report')
 await act('back');await act('back')
 // Layout fixture stresses old short reports, longest names, a completely full ship and mixed records.
 const result=await js(`(async()=>{
  const {g,render}=qa,{modules,weapons,roles}=await import('./data/gear.js'),{feats}=await import('./data/perks.js'),{parse}=await import('./src/save.js')
  const h=g.v.history[0],x=structuredClone(h)
  Object.assign(x,{win:true,ending:2,seed:'ДЛИННЫЙ-КОД-0123456789-<b>ДЕТАЛИ</b>',source:'',milestones:feats.map(a=>a.id),cargo:modules.slice(12).map(m=>m.id),mods:modules.slice(0,12).map(m=>m.id),medals:[1,3,7,9],weapon:'scatter',role:'engineer',time:1905,cleared:40,bosses:5,risk:23,gain:82,secrets:9,sector:4,kills:565,damage:160058,difficulty:10})
  Object.assign(x.stats,{links:{fuse:25,glass:200,lock:38},quick:306,sources:{direct:145100,chain:5134,blast:7103,field:612,overload:800,skill:724,thermal:427,burn:158},charge:{Уклонение:1108,'Сброс':408,'Серия':355,'Задача':140,'Удар':345}})
  // The large 4.0 fixture exercises uncapped reserve and predates the new log.
  for(const k of ['training','receipt7','contour','mode','progress','fulfilled','protocols','specialty','evolutions','honing','accounts','credits','contract','dutyGain','endState'])delete x[k]
  const old=structuredClone(x)
  for(const k of ['stats','startGun','milestones','harm','risk','cargo','tech','pact'])delete old[k]
  old.seed='СТАРАЯ ВЕРСИЯ';old.role='vanguard';old.weapon='rifle';old.daily=false
  g.v.history=[x,old,...Array.from({length:58},(_,i)=>({...h,role:roles[i%6].id,weapon:weapons[i%11].id}))]
  g.v.total=60;g.v.wins=2;g.v.run.voyage=61
  parse(JSON.stringify(g.v))
  return true
 })()`)
 check(result,'hybrid history legacy and new entries')
 await act('history');await snap('history')
 const filter=async (key,value)=>{
  await js(`(()=>{const q=document.querySelector('[data-query="${key}"]');q.value="${value}";q.dispatchEvent(new Event('change',{bubbles:true}))})()`)
  return js('[...document.querySelectorAll(".entry [data-a^=inspect]")].map(b=>b.dataset.a)')
 }
 await filter('logRole','vanguard');await filter('logLevel','10')
 check((await filter('logResult','win')).join()==='inspect:1','intersection of role, result and difficulty retains original index')
 await snap('selected');await act('inspect:1');await act('back')
 check(await js('document.querySelectorAll(".entry").length===1'),'filter restored after archive')
 check((await filter('logResult','lost')).length===0,'deliberate empty intersection')
 await snap('empty-query');await act('resetLog')
 check(await js('document.querySelectorAll(".entry").length===60'),'reset restores sixty records')
 await act('inspect:0')
 await snap('full');await act('recTab:combat');await snap('details')
 await act('recTab:gear');await snap('kit')
 const layouts=await js(`(async()=>{
  const {g,render}=qa,{html}=await import('./src/ui.js'),root=document.querySelector('main'),over=[]
  await document.fonts.ready
  for(let i=0;i<3;i++)for(const tab of ['summary','combat','gear','path','profile']){
   g.c.logIndex=i;g.c.recTab=tab
   root.innerHTML=html(g)
   const area=root.querySelector('.readoutBody')
   if(area.getBoundingClientRect().bottom>=root.querySelector('footer').getBoundingClientRect().top)over.push('footer')
   for(const a of root.querySelectorAll('button,h1,header,.readings,.readings>article,.measure,.outfit p,.wounds,.recLine,.recStrip,.lastLog,.entry'))if(a.scrollHeight>a.clientHeight+4||a.scrollWidth>a.clientWidth+4)over.push([i,tab,a.className,a.innerText.slice(0,24),a.scrollWidth,a.clientWidth,a.scrollHeight,a.clientHeight])
   for(const a of root.querySelectorAll('.lastLog>*')){
    if(a.scrollHeight>a.clientHeight+1||a.clientHeight+1<parseFloat(getComputedStyle(a).lineHeight))over.push('clipped '+a.nodeName)
   }
   if(root.querySelector('.lastLog b b'))over.push('seed html')
  }
  g.c.logIndex=0;g.c.recTab='summary';render()
  return over
 })()`)
 console.log('layouts',layouts.slice(0,10));check(!layouts.length,'no overflow or HTML in archive layout matrix')
 await act('back');await act('inspect:1')
 check(await js('document.querySelector(\'[data-a="recTab:combat"]\').disabled'),'no invented stats on legacy record')
 await act('again:1')
 check(await js('qa.g.c.weapon==="rifle"&&qa.g.c.seed==="СТАРАЯ ВЕРСИЯ"'),'fallback to stored weapon')
 await act('start')
 check(await js('qa.g.page==="overwrite"&&qa.g.v.run.daily'),'replay asks to replace run')
 await act('back')
 // Display the exact, oversubscribed contract from a real 7.0 flight.
 // The temporary profile's last entry is only replaced in memory.
 await go('?qa')
 check(await js(`(async()=>{
  const {report:d}=await (await fetch('./tests/results/7.0/raw/signals7.json')).json()
  if(d.contract!=='bridge'||d.progress!==5||!d.fulfilled)return false
  qa.g.v.history[0]=d
  return true
 })()`),'five verified signals for a contract requiring two')
 await act('history');await act('inspect:0')
 for(const [w,h,dpr]of [[960,600,1],[1470,840,2]]){
  await size(w,h,dpr)
  await act('recTab:summary')
  const labels=await js(`(async()=>{
   await document.fonts.ready
   const root=document.querySelector('.routes7')
   const last=root.lastElementChild
   return [last.querySelector('span').textContent,last.querySelector('strong').textContent,last.querySelector('em').textContent,
     [...last.children,last].some(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)]
  })()`)
  check(labels.join('|')==='Контракт|След смены|5 · цель 2|false','contract total and goal fit '+w)
  await snap('targets'+w)
  await act('recTab:path')
  check(await js('document.querySelector(".causal").textContent.includes("След смены · 5 · цель 2")'),'same goal in decisions '+w)
 }
}finally{await close()}
