import {js,send,close,shot,wait,go,size} from './chrome.mjs'
const check=(x,k)=>{if(!x)throw Error(k);console.log('PASS',k)}
const act=async a=>js(`(()=>{const b=document.querySelector('[data-a="${a}"]:not(:disabled)');if(!b)throw Error('Missing ${a} on '+qa.g.page);b.click();return qa.g.page})()`)
const snap=async key=>{await wait(126);await shot(key+'.png')}
const round=()=>js(`(async()=>{
 const {pilot}=await import('./tests/pilot.js')
 const s=qa.g.sim
 for(let k=0;k<60*200&&!s.done;k++)qa.tick(s,pilot(s))
 qa.transition()
 return [s.done,qa.g.page,s.received,s.kills]
})()`)
const digit=async i=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code:'Digit'+i,key:String(i)})}
try{
 await go('?qa');await size(1600,900)
 await act('hangar');await act('merits');await snap('merits')
 await act('back');await act('gun');await snap('armory')
 check(await js('document.querySelectorAll(".armEntry:not([disabled])").length===3'),'three starting weapons on new profile')
 await act('chooseGun:rifle');await act('new')
 await js('qa.g.c.seed="ВЕГА-1"')
 await act('start')
 const first=await js(`Array.from(document.querySelectorAll('.node.active button')).find(e=>e.title==='Зачистка').dataset.a`)
 await act(first);await act('risk');await snap('risk')
 check(await js('qa.g.c.risk&&document.querySelector(".riskPlan")!==null'),'risk switch')
 await act('enter');check(await js('qa.g.r.risk'),'eligible room')
 await go('?qa');await act('resume')
 check(await js('qa.g.r.risk'),'risk level persisted')
 const result=await round()
 check(result[1]==='reward','completed risk challenge')
 const saved=await js('JSON.stringify(qa.g.r)')
 await snap('reward')
 await go('?qa');await act('resume');check(saved===await js('JSON.stringify(qa.g.r)'),'reward identical')
 const old=await js('qa.g.r.offers')
 check(old[1].startsWith('gun-'),'starting weapon option')
 await digit(2)
 check(await js('qa.g.r.weapon')===old[1].slice(4),'keyboard pickup changes equipment')
 await act('journal');await act('equip:rifle')
 check(await js('qa.g.r.weapon==="rifle"'),'old weapon retained')
 await act('back')
 // Create a full, valid loadout, then swap through the same controls a player uses.
 await js(`(async()=>{
  const {stash}=await import('./src/salvage.js')
  const r=qa.g.r
  for(const id of ['coil','anchor','phase','needle','scope','twin','pulse','mirror','lava','fire','fang','claw','link','shatter','wake','frost','void'])stash(r,id)
  qa.render()
 })()`)
 await act('journal');await snap('kit')
 await act('kit:links');await snap('links')
 await act('kit:spare');await act('swapSelect:frost');await snap('reserve')
 await act('swap:anchor');await wait(90)
 check(await js('qa.g.r.cargo.includes("anchor")&&qa.g.r.mods.includes("frost")&&!qa.g.r.mods.includes("anchor")'),'exchanged active module')
 await go('?qa');await act('resume')
 check(await js('qa.g.r.cargo.includes("anchor")&&qa.g.r.mods.length===12'),'exchange after page reload')
 await js(`(async()=>{
   const before=await (await fetch('./tests/fixtures/profile-2.1.json')).text()
   localStorage.setItem('voidwake.rift.3d.v9',before)
 })()`)
 await go('?qa')
 check(await js('!qa.g.v.run&&qa.g.v.settings.keys.skill==="KeyX"&&qa.g.v.roles.includes("cryo")'),'2.1 profile and settings migrated without changing the old route')
 await act('settings');await act('flag:numbers')
 check(await js('JSON.parse(localStorage.getItem("voidwake.rift.3d.v9.before-v5")).run.mods.length===25'),'v2 backup retained with original 25 modules')
 await act('back');await snap('legacy')
 await act('hangar');await act('lab');await act('gun');await snap('armory-all')
 check(await js('document.querySelectorAll(".armEntry:not(:disabled)").length===11'),'entire test armory available')
 await act('chooseGun:disc');await act('start')
 check(await js('qa.g.sim.weapon.id==="disc"'),'lab weapon battle starts')
 await js('qa.go("home")')
 const stats=await js(`(async()=>{
  const {g,render}=qa
  const {roles,weapons,modules}=await import('./data/gear.js'),{events}=await import('./data/events.js')
  const {start}=await import('./src/run.js'),{html}=await import('./src/ui.js')
  const problems=[],root=document.querySelector('main')
  let cases=0
  g.v.run=start('ЛАБ-12');const r=g.r
  r.prize=164;r.last={kills:15,seconds:73,perfect:6,risk:true};r.hp-=26
  r.mods=['coil','phase','pulse','lava','drone','pierce','fang','scope','shatter','spore'].filter(m=>modules.some(d=>d.id===m))
  function inspect(tag){
    root.innerHTML=html(g);cases++
    const footer=root.querySelector('footer')?.getBoundingClientRect().top??10000
    for(const node of root.querySelectorAll('.card,.answer,.armEntry,header h1,.riskSwitch,.flightPlan,.shopWeapon,.slot')){
     const q=node.getBoundingClientRect()
     if(q.bottom>footer||node.scrollHeight>node.clientHeight+3||node.scrollWidth>node.clientWidth+4)problems.push([tag,node.className,node.innerText.slice(0,42),q.bottom-footer,node.scrollHeight-node.clientHeight])
     if(node.classList.contains('card')){
      const end=node.querySelector('.lootDetail')||node.querySelector('p')
      const gap=node.querySelector('small').getBoundingClientRect().top-end.getBoundingClientRect().bottom
      if(gap<2)problems.push([tag,node.querySelector('h3').innerText,'gap',gap])
     }
    }
  }
  g.page='reward';r.node={kind:'elite'}
  const ids=[...modules.map(m=>m.id),...weapons.map(w=>'gun-'+w.id),'pact-haste','pact-voltage','tools','funds','energy','care']
  for(let i=0;i<ids.length;i+=3){r.offers=ids.slice(i,i+3);inspect('card '+i)}
  for(const role of roles){r.role=role.id;r.offers=['tech'];inspect(role.id)}
  g.page='event';r.stage='event';r.find='capacitor';r.gunFind='rail'
  for(const e of events){r.node={kind:e.kind};r.event=e.id;inspect(e.id)}
  g.page='repair';r.stage='repair';r.node={kind:'repair'}
  for(const role of roles)for(const deficit of [0,7,52]){
   r.role=role.id;r.hp=role.hp-deficit;r.rule=4;inspect('clinic '+role.id+' '+deficit)
   const sale=root.querySelector('[data-a="answer:0"]').innerText
   if(!sale.includes(deficit?'+'+deficit+' здоровья':'+102 кр.'))problems.push(['payout',sale])
  }
  g.page='armory';inspect('armory')
  g.v.run=null;g.page='home';render()
  return {cases,problems:problems.slice(0,16)}
 })()`)
 console.log('layouts',JSON.stringify(stats))
 check(!stats.problems.length,'reward and event text, badges, cards and footer')
 await js(`(()=>{
   const k='voidwake.rift.3d.v9'
   localStorage.setItem(k+'.previous',localStorage.getItem(k+'.before-v5'))
   localStorage.removeItem(k+'.before-v5');localStorage.removeItem(k)
 })()`)
 await go('?qa');await act('settings')
 await act('flag:numbers');await act('flag:numbers')
 await go('?qa')
 check(await js(`(async()=>{
   const before=await (await fetch('./tests/fixtures/profile-2.1.json')).text()
   return !qa.g.v.run&&JSON.parse(before).run.mods.length===25&&JSON.parse(before).run.stage==='reward'&&
    localStorage.getItem('voidwake.rift.3d.v9.before-v5')===before&&
    JSON.parse(localStorage.getItem('voidwake.rift.3d.v9.previous')).version===5
 })()`),'only remaining 2.1 backup retained verbatim after two writes and reload')
}finally{await close()}
