import {js,send,close,shot,wait,go,size} from './chrome.mjs'
const check=(v,k)=>{if(!v)throw Error(k);console.log('PASS',k)}
const act=a=>js(`document.querySelector('[data-a="${a}"]:not(:disabled)').click()`)
const key=async(code,up=false)=>send('Input.dispatchKeyEvent',{type:up?'keyUp':'keyDown',code,key:code.replace('Key','')})
const tap=async c=>{await key(c);await key(c,true)}
const mouse=(type,x,y,button='none',buttons=0)=>send('Input.dispatchMouseEvent',{type,x,y,button,buttons,clickCount:1})
const freeze=async(code,name)=>{
 console.log(name,await js(`(async()=>{
  const {g,stage,go,tick}=qa
  const {encounter}=await import('./src/sim.js'),{start}=await import('./src/run.js')
  const {makeEnemy}=await import('./src/ai.js'),{refresh}=await import('./src/ui.js')
  const {pilot}=await import('./tests/pilot.js')
  const {approach,isolated}=await import('./tests/relocate.js')
  const make=(weapon='scatter',sector=0,kind='boss',role='vanguard',mods=[])=>{
   const r=start('ВЕГА-1',role,weapon)
   r.depth=kind==='boss'?7:0;r.sector=sector;r.mods=mods
   r.node={kind,id:r.depth+'-0',depth:r.depth,task:kind==='boss'?'boss':'clear'}
   const s=g.sim=encounter(r)
   if(kind==='battle')approach(s)
   s.tutorial=false
   return s
  }
  const advance=(s,n,input={})=>{for(let k=0;k<n;k++)tick(s,typeof input==='function'?input(s):input)}
  ${code}
  const o=g.sim
  g.testing=true;go('battle')
  for(let i=0;i<16;i++)stage.draw(o,1/60,g.v.settings)
  refresh(g,stage)
  g.page='frame'
  return [o.t,o.enemies.length,o.warns.length,stage.gl.info.render.calls,o.stats.links,o.kit.loading]
 })()`))
 await shot(name+'.png')
}
try{
 await go('?qa');await size(1600,900)
 await act('settings');await shot('options.png')
 check(await js(`Array.from(document.querySelectorAll('div.settings button,div.settings p,div.settings label')).every(n=>n.getBoundingClientRect().bottom+4<document.querySelector('footer').getBoundingClientRect().top)`),'settings clear of footer')
 await act('flag:numbers');check(await js('!qa.g.v.settings.numbers'),'damage numbers switch')
 await act('flag:numbers');await act('back')
 await act('new');await act('role:sniper');await js('qa.g.c.seed="ВЕГА-1"');await act('start')
 await js(`qa.command('node:'+Array.from(document.querySelectorAll('.node.active button')).find(e=>e.title==='Зачистка').dataset.a.slice(5))`)
 await act('enter');await wait(700)
 const first=await js('[qa.g.sim.p.x,qa.g.sim.p.z]')
 const aligned=async(x,y)=>js(`(()=>{const e=document.getElementById('sight'),r=e.getBoundingClientRect();return !e.hidden&&Math.hypot((r.left+r.right)/2-${x},(r.top+r.bottom)/2-${y})<.6})()`)
 await mouse('mouseMoved',995,410);await wait(89)
 check(await aligned(995,410),'manual crosshair in 16:9')
 await shot('first.png')
 await key('KeyW');await mouse('mouseMoved',1220,460)
 await mouse('mousePressed',1220,460,'left',1);await wait(452);await mouse('mouseReleased',1220,460,'left')
 await key('KeyW',true)
 const after=await js(`(()=>{const {p,shots,kit}=qa.g.sim;return [p.x,p.z,p.a,shots,kit.used,qa.g.sim.weapon.id]})()`)
 console.log('real input',first,after)
 check(Math.hypot(first[0]-after[0],first[1]-after[1])>.35&&after[3]>=1&&after[4]>0,'run and shoot independently')
 check(await aligned(1220,460),'camera lead keeps cursor centered')
 await tap('KeyX')
 // Read both indicators on the same display frame. Two round-trips can skip
 // the window if the host is running several test browsers.
 const timing=await js(`new Promise(resolve=>{
   const begin=performance.now()
   function frame(){
    const progress=qa.g.sim.p.loading
    if(progress>=.444||performance.now()-begin>4000)
     resolve([progress,document.getElementById('sight').classList.contains('align'),qa.g.sim.t])
    else requestAnimationFrame(frame)
   }
   requestAnimationFrame(frame)
 })`)
 await tap('KeyX')
 console.log('reload frame',timing)
 check(timing[1]&&timing[0]>=.42&&timing[0]<=.7,'reticle reload timing')
 await js('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
 check(await js('qa.g.sim.kit.boost&&qa.g.sim.stats.quick===1'),'timed reload using X')
 await tap('Space');await wait(64)
 check(await js('qa.g.sim.p.dashCd>0'),'real keyboard dodge')
 await tap('Escape');await wait(60)
 const paused=await js('qa.g.sim.t')
 await wait(200);check(paused===await js('qa.g.sim.t'),'battle freezes on Escape')
 const resettle=()=>js('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
 const beforeSize=await js('qa.stage.gl.info.render.frame')
 await size(1250,825);await resettle()
 await shot('pause-resize.png')
 const resizeOk=await js(`qa.g.page==='pause'&&qa.stage.gl.info.render.frame>${beforeSize}&&qa.g.sim.t===${paused}`)
 await act('settings')
 const beforeOptions=await js('qa.stage.gl.info.render.frame')
 for(let n=0;n<3;n++)await act('flag:quality')
 await tap('Escape');await resettle()
 await shot('pause-options.png')
 const optionsOk=await js(`qa.g.page==='pause'&&qa.stage.gl.info.render.frame>${beforeOptions}&&qa.g.sim.t===${paused}`)
 console.log('paused scene after resize and settings',resizeOk,optionsOk)
 check(resizeOk&&optionsOk,'paused scene drawn after resize and graphics changes without ticking')
 await size(1600,900);await resettle()
 await tap('Escape');await wait(143)
 check(await js('qa.g.sim.t')>paused,'resume')
 await tap('KeyM');await wait(130);await shot('floor.png')
 // The first locked safe is now behind a bulkhead. Only show its hint on discovery.
 check(await js('qa.g.page==="survey"&&!/реле|сейф/.test(document.querySelector(".navNotes").innerText)'),'map hides unvisited side room')
 check(await js(`(async()=>{
   const s=qa.g.sim, w=s.world, cache=w.sites.find(q=>q.kind==='cache'&&q.locked)
   if(!cache)return false
   const c=w.complex.at(cache), t=w.tileAt(cache.x,cache.z)
   const {largeMap}=await import('./src/navigator.js')
   const cv=c.visited,tv=t.visited
   try{
    t.visited=c.visited=true
    return largeMap(s).includes('реле')
   }finally{c.visited=cv;t.visited=tv}
 })()`),'map hints for discovered locked side room')
 await tap('KeyM');await tap('KeyJ');await wait(120);await act('kit:log');await wait(110);await shot('shift.png')
 check(await js('!!document.querySelector(".trackLog .live")'),'expedition archive tracks current sector')
 await tap('KeyJ')
 for(const [w,h] of [[1212,900],[2180,950],[960,540]]){
   await size(w,h);await wait(85)
   const x=w-75,y=h-103
   await mouse('mouseMoved',x,y);await wait(107)
   check(await aligned(x,y),'pixel alignment '+w+' x '+h)
 }
 // Finish the pending resize first. Otherwise its event can clear a frozen frame.
 await size(1600,900);await resettle()
 await freeze(`const s=make();advance(s,86)`,'intro')
 check(await js('!document.querySelector("#intro").hidden&&qa.stage.gl.info.render.calls>30&&qa.g.sim.enemies[0]?.boss'),'boss visible during introduction')
 await freeze(`const s=make('rifle',0,'boss','sniper');advance(s,67);const b=s.enemies[0];b.cd=1.79;advance(s,117,{aim:b});s.kit.used=14;tick(s,{reload:true});advance(s,27,{aim:b})`,'beam')
 await js('qa.g.v.settings.reload="KeyY"')
 await freeze(`const s=make('rifle',0,'boss','sniper');advance(s,146);const b=s.enemies[0];b.cd=3;s.kit.used=7;tick(s,{reload:true});advance(s,32,{aim:b})`,'reload')
 check(await js('document.getElementById("sight").classList.contains("align")&&document.getElementById("recharge").textContent==="Y"'),'rebound reload at crosshair')
 await freeze(`const s=make('arc',1,'battle','conduit',['coil']);const p=s.p
 // One projectile on an open line of fire, with no background wave in this fixture.
 Object.assign(p,{x:0,z:7});isolated(s);advance(s,90)
 const e=makeEnemy('mortar',p.x,p.z-3.1)
 Object.assign(e,{age:1,cd:5,hp:740,max:740});s.enemies.push(e);p.shield=6;p.wait=3
 tick(s,{aim:e,skill:true});advance(s,9,{aim:e})
 s.bullet(e,0,6,6);advance(s,5,{aim:e,fire:true})`,'lens')
 check(await js('qa.g.sim.lens.charges===2&&qa.g.sim.stats.absorbed===1'),'lens visible after single interception')
 await freeze(`const s=make('disc');advance(s,200);const b=s.enemies[0];Object.assign(b,{phase:2,age:3,hp:b.max*.54,wind:0,cd:0,cycle:0});s.warns=[];advance(s,35);tick(s,{alt:true});advance(s,8)`,'presses')
 await freeze(`const s=make('scatter');advance(s,65);s.t=3;const b=s.enemies[0];b.cd=0;advance(s,52);tick(s,{dash:true,z:-1});advance(s,16);tick(s,{aim:b,fire:true});advance(s,6,{aim:b})`,'counter')
 await freeze(`const s=make('plasma',2,'battle','engineer',['frost','shatter','link']);advance(s,235,pilot)`,'crit')
 await freeze(`const s=make('rail',3,'battle','titan');advance(s,140);const e=makeEnemy('mortar',s.p.x+2,s.p.z-2,1,true);e.variant=3;e.age=1;e.cd=0;s.enemies.push(e);advance(s,58);s.hurt(e,59,'circle')`,'hurt')
 await freeze(`const s=make('disc',4);advance(s,65);s.t=3;const e=s.enemies[0];e.hp=1;tick(s,{fire:true,aim:e});advance(s,39)`,'finish')
 await freeze(`const s=make('bio',1);advance(s,65);s.t=3;const b=s.enemies[0];b.cycle=2;b.cd=0;advance(s,47)`,'fan')
 for(const w of ['scatter','plasma','disc']){
  await js(`qa.g.sim=null;qa.g.c.role='sniper';qa.g.c.weapon='${w}';qa.go('lab')`)
  await wait(400);await shot(w+'.png')
 }
} finally{await close()}
