// Reuse the shipped fieldbook fixtures without producing a gallery.
import {go,close,size,send,wait,js,shot} from './chrome.mjs'
import {at,evaluate,page,click} from './actions5.mjs'
import assert from 'node:assert/strict'
const action=async(...steps)=>evaluate(steps=>{for(const k of steps)qa.command(k)},steps)
const issues=[]
async function audit(id){
 await page(id)
 await wait(120)
 const stats=await evaluate(async()=>{
  await document.fonts.ready
  for(const a of document.getAnimations())if(Number.isFinite(a.effect?.getTiming().iterations))a.finish()
  const fails=[],buttons=[...document.querySelectorAll('main button')].filter(o=>o.offsetWidth)
  const counted=new Set()
  for(const el of document.querySelectorAll('main button,main p,main h2,main h3,main label,main footer,main small,main .card')){
   if(!el.offsetWidth)continue
   const r=el.getBoundingClientRect(),c=getComputedStyle(el),tag=el.dataset.a||el.className||el.tagName
   if(counted.has(tag))continue
   const over=el.scrollWidth>el.clientWidth+4||el.scrollHeight>el.clientHeight+4&&c.overflowY==='hidden'
   const off=r.left<-1||r.top<-1||r.bottom>innerHeight+1||r.right>innerWidth+1
   const bad=el.tagName==='BUTTON'&&!el.disabled&&c.cursor==='none'
   if((over||off||bad)&&!el.closest('.scroller,.scroll,[data-scroll]')){
    counted.add(tag);fails.push([tag,el.textContent.trim().slice(0,21),over?'clip':'',off?'bounds':'',bad?'cursor':'',Math.round(r.bottom-innerHeight),el.scrollWidth-el.clientWidth])
   }
  }
  return {buttons:buttons.length,invalid:/undefined|NaN|Infinity|\[object/.test(document.querySelector('main').innerText),fails}
 })
 if(stats.fails.length||stats.invalid)issues.push([id,stats])
 console.log('CHECK',id,stats.buttons,stats.invalid,JSON.stringify(stats.fails.slice(0,4)))
 if(process.env.CHECK_UI_SHOTS?.split(',').includes(id))await shot(id+'.png')
 assert.ok(!stats.invalid&&stats.fails.every(f=>!f[4]))
}
try{
 await size(1470,746,2);await go('?qa')
 await audit('home')
 await action('hangar');await audit('hangar')
 await action('home','new','role:sniper');await audit('new')
 await action('brief','btab:duty');await audit('brief')
 await action('home','settings');await audit('settings')
 await action('home','academy');await audit('academy')
 const deck='Экспедиция',shop='Награды и обмен'
 await evaluate(async()=>{
  const {start,enter,options,advance}=await import('./src/run.js')
  const {adjust}=await import('./src/contour.js')
  const gear=r=>Object.assign(r,{credits:386,parts:9,hp:72,mods:['rapid','focus','wing','plate','drone','frost'],inventory:['rifle','disc'],cargo:['claw','coil','mine']})
  const run=i=>start('ГАЛЕРЕЯ-'+i,'sniper','rifle',0,{contract:'tuner'})
  const {g,go}=qa,r=run(0)
  for(let i=0;i<4;i++){enter(r,options(r).at(-1).id);advance(r)}
  gear(r)
  adjust(r,'Резервная линия',{grid:1})
  adjust(r,'Команда спасателей',{shelter:1})
  r.log.push(['Обменник','Быстрый затвор'],['Найден модуль','Маховое перо'])
  g.v.run=r
  g.v.lessons8={seen:['beacon','res','contract'],waiting:[]}
  g.v.medals.push(6)
  window.stop8=type=>{
   for(let i=0;i<80;i++){
    const a=run(i)
    for(let j=0;j<7;j++){
     const n=options(a).find(q=>q.kind===type)
     if(n){
      gear(a);enter(a,n.id);a.visited=true
      g.v.run=a;go(a.stage);return
     }
     enter(a,options(a).at(-1).id);advance(a)
    }
   }
   throw Error('No destination '+type)
  }
  go('home')
 })
 await at('document.querySelectorAll("button[data-notice]").length>=2')

 await action('resume');await audit('map')
 await action('ledger');await audit('ledger')
 await action('back','journal','kit:on');await audit('journal')
 await action('back','supplies');await audit('supply')
 await js('stop8("shop")');await audit('shop')
 await action('forge','plan:glass');await audit('forge')
 const recipes=await evaluate(()=>{
  const rows=[...document.querySelectorAll('.workPlans .forgeRow')]
  return [rows.length,rows.filter(b=>[b,...b.querySelectorAll('strong,span')].some(x=>x.scrollWidth>x.clientWidth+2)).map(b=>b.innerText)]
 })
 console.log('Forge',JSON.stringify(recipes))
 assert.deepEqual(recipes,[28,[]])
 await click('_.workPlans button:last-child')
 assert.ok(await js("document.querySelector('.workPlans').scrollTop>100&&document.querySelector('.workPlans button:last-child').classList.contains('pick')"))
 await js('stop8("signal")');await audit('event')
 await evaluate(()=>{
  const r=qa.g.r
Object.assign(r,{stage:'reward',node:{...r.node,kind:'battle',task:'clear'},last:{kills:14,seconds:48,perfect:2},prize:76,offers:['sweep','wake','gun-scatter']})
  qa.go('reward')
 })

 await audit('reward')
 console.log('Screens with flags',issues.map(o=>o[0]).join(','))
}finally{await close()}
