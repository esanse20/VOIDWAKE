import {js,send,close,shot,wait,go,size} from './chrome.mjs'
let q=async sel=>{await js('document.querySelector(\'[data-a="'+sel+'"]\').click()');await wait(65)}
const snap=async n=>{await wait(300);await shot('./cur-'+n+'.png')}
try{
 await size(1600,900);await go('?qa')
 await snap('menu')
 await q('new');await snap('new')
 const layouts=await js(`(async()=>{
  await document.fonts.ready
  const {g,render}=qa, {roles,weapons,modules}=await import('./data/gear.js'),{html}=await import('./src/ui.js'),{start}=await import('./src/run.js')
  const over=[],rolesBad=[],root=document.querySelector('main'),z=innerWidth/1440
  let cases=0
  function check(name){
   cases++;root.innerHTML=html(g)
   for(const node of root.querySelectorAll('button,h1,h2,.roleInfo,header,.keys,.slot,.card,p')){
     if(node.scrollWidth>node.clientWidth+4||node.scrollHeight>node.clientHeight+6)over.push([name,node.className,node.innerText.slice(0,40)])
   }
   const detail=document.querySelector('.roleInfo')
   if(detail&&detail.getBoundingClientRect().bottom+2>document.querySelector('footer').getBoundingClientRect().top)rolesBad.push(name)
  }
  for(const a of roles)for(const w of weapons){g.c.role=a.id;g.c.weapon=w.id;check(g.c.role+'/'+w.id)}
  g.c.role='vanguard';g.c.weapon='blade'
  g.page='codex'
  for(let i=0;i<21;i++){g.c.mob=i;check('beast'+i)}
  g.c.mob=0
  const r=g.v.run=start('X');r.last={kills:7,seconds:10};r.prize=110;r.mods=['wing','edge','plate'];g.page='reward'
  for(let i=0;i<modules.length;i++){r.offers=[modules[i].id];check(modules[i].id)}
  g.v.run=null;g.page='new';render()
  return {cases,over:over.slice(0,16),rolesBad}
 })()`)
 console.log('layouts',layouts)
 if(layouts.over.length||layouts.rolesBad.length)throw Error('Layout overflow')
 await q('role:engineer');await snap('locked')
 await q('home').catch(async()=>await q('back'))
 await q('codex');await q('mob:9');await snap('monster');await q('mob:18');await snap('monster2')
 await q('tab:1');await snap('collection');await q('back')
 await q('hangar');await q('lab');await q('role:engineer');await q('labItems')
 for(let m of ['wing','drone','plate','halo','battery','prism','twin','mine','frost','prism','coil','link'])await q('mod:'+m)
 await q('back');await snap('lab')
 await q('back')
 await size(1280,720);await q('new')
 await js(`qa.g.c.seed='ВЕГА-1'`);await q('start')
 const first=await js('document.querySelector(".node.active button").dataset.a')
 const second=await js('document.querySelectorAll(".node.active button")[1].dataset.a')
 await q(second)
 console.log('route selection',first,second,await js('document.querySelector(".node.chosen button").dataset.a'))
 await snap('alternate')
 await js(`qa.command('node:'+Array.from(document.querySelectorAll('.node.active button')).find(e=>e.title==='Зачистка').dataset.a.slice(5))`)
 await q('enter')
 await wait(1750);await snap('combat')
 const push=()=>js(`(async()=>{
  const {pilot}=await import('./tests/pilot.js')
  const s=qa.g.sim
  for(let n=0;n<55&&!s.done;n++)qa.tick(s,pilot(s))
  return [s.here?.zone,s.p.hp,s.enemies.length]
 })()`)
 for(let n=0;n<4;n++){console.log('fight',n,await push());await shot('fight'+n+'.png')}
 await size(2280,980);await snap('wide')
 const projection=await js(`(()=>{const v=qa.stage;return [[2,3],[-1,-1],[4,-2]].map(([x,z])=>{const p=v.screen(x,z);const a=v.aim(p.x,p.y);return Math.hypot(a.x-x,a.z-z)})})()`)
 console.log('project/reproject',projection)
 if(projection.some(value=>!Number.isFinite(value)||value>1e-4))throw Error('Deck projection mismatch')
 await q('pause').catch(()=>js("qa.go('pause',true)"))
 await snap('pause');await q('settings');await snap('options')
}finally{await close()}
