// Local-only visual fixtures. No player profiles or external images.
// Capture the Chrome compositor output as WebP, including the actual WebGL canvas.
import {go,close,size,send,wait,js,shot} from './chrome.mjs'
import {at,evaluate,page,click,tap} from './actions5.mjs'
import {setupControlled} from './controlled.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const width=1600,height=900
const list=[]
const fixture=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'))
const action=async(...steps)=>evaluate(steps=>{for(const k of steps)qa.command(k)},steps)
const show=async(name,fields={})=>evaluate((name,fields)=>{Object.assign(qa.g.c,fields);qa.go(name)},name,fields)
const save=async(group,id,title,screen=id,meta={})=>{
 await page(screen)
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:3,y:7,buttons:0})
 await wait(id==='payout'?1150:screen==='home'?760:screen==='reward'?625:['hangar','new','codex','lab','paints','scout'].includes(screen)?540:270)
 const result=await evaluate(async()=>{
   await document.fonts.ready
   await Promise.all([...document.images].filter(el=>el.offsetWidth&&el.loading!=='lazy').map(el=>el.decode().catch(()=>{})))
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   const root=document.querySelector('main')
   const clipped=[...root.querySelectorAll('button,h1,h2,footer,.card')].filter(o=>o.clientWidth>0&&
    (o.scrollWidth>o.clientWidth+4||o.scrollHeight>o.clientHeight+6)&&getComputedStyle(o).overflow!=='visible')
    .map(o=>[o.dataset.a||o.className,o.innerText.slice(0,30),o.scrollWidth-o.clientWidth,o.scrollHeight-o.clientHeight])
   return {page:qa.g.page,content:root.innerText.trim().length,clipped,size:[innerWidth,innerHeight],
    missing:[...document.images].filter(i=>i.offsetWidth&&i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src')),
    lost:qa.stage.gl.getContext().isContextLost(),lesson:!!document.querySelector('#lesson8[open]')}
 })
 assert.equal(result.page,screen,id)
 assert.deepEqual(result.size,[width,height])
 assert.ok(!result.lost&&result.lesson===(id==="lesson")&&result.content>8,id+' '+JSON.stringify(result))
 assert.deepEqual(result.missing,[],id)
 const {data}=await send('Page.captureScreenshot',{format:'webp',quality:90,fromSurface:true})
 const buffer=Buffer.from(data,'base64')
 assert.ok(buffer.length>10000&&buffer.toString('ascii',8,12)==='WEBP')
 const file=id+'.webp'
 writeFileSync(file,buffer)
 list.push({file,title,group,screen,...meta,bytes:buffer.length,clipped:result.clipped})
 console.log('SCREEN',list.length,id,buffer.length,JSON.stringify(result.clipped))
 writeFileSync('screens8.json',JSON.stringify({width,height,list},null,1))
}
const dialogs='Диалоги'
async function profile(){
 const menu='Меню и ангар',gear='Подготовка',info='Справочник'
 await save(menu,'home','Главное меню')
 await evaluate(()=>{
   const {v}=qa.g
   v.data=4;v.medals=[0];v.lessons8={seen:['beacon'],waiting:[]};qa.render()
 })
 await at('document.querySelectorAll("button[data-notice]").length===4')
 await save(menu,'notice','Новые открытия и доступные улучшения','home')
 await action('hangar','role:diver')
 await save(menu,'locked','Открытие костюма','hangar')
 await evaluate(async()=>{
   const {roles}=await import('./data/gear.js'),{echoTag}=await import('./data/transmissions.js')
   const {g}=qa
   Object.assign(g.v,{total:2,wins:1,data:18,roles:roles.map(q=>q.id),feats:['bold','tempo'],medals:[0,1,3],training:{owned:['hull','guides','grant','pilot','sealant'],mode:'sealant'}})
   g.v.codex.push(echoTag(0),echoTag(2))
   qa.command('role:ghost')
   g.c.pose=1;qa.render()
 })
 await save(menu,'hangar','Ангар · Призрак в движении')
 await action('paints','paint:tempo')
 await save(menu,'paints','Покрытия скафандра')
 await show('hangar')
 await action('research')
 await save(menu,'research','Чертежи модулей')
 await action('back','merits')
 await save(menu,'merits','Оружейные допуски')
 await action('back','lab','role:engineer','labItems','mod:wing','mod:frost','mod:drone','mod:plate')
 await save(menu,'lab-items','Модули полигона','labItems')
 await action('back')
 await save(menu,'lab','Полигон · Инженер')
 await action('home','academy','course:vent')
 await save(menu,'academy','Дерево постоянного развития')
 await action('refund')
 await save(dialogs,'refund','Возврат данных')
 await action('home','settings')
 await save(menu,'settings','Настройки и управление')
 await action('resetLessons')
 await save(dialogs,'reset-lessons','Повтор уроков','resetLessons')
 await action('back','reset')
 await save(dialogs,'reset','Сброс прогресса')
 await action('back')
 await evaluate(async()=>{
   const {fresh}=await import('./src/save.js'),{start}=await import('./src/run.js')
   const v=fresh()
   v.run=start('ПЕРЕХОД','sniper','rifle')
   v.run.edition=7
   const dt=new DataTransfer(),field=document.querySelector('#file')
   dt.items.add(new File([JSON.stringify(v)],'QA.json',{type:'application/json'}))
   field.files=dt.files
   field.dispatchEvent(new Event('change',{bubbles:true}))
 })
 await save(dialogs,'replace','Перенос активного рейса 7.0')
 await action('back','home','new','role:sniper')
 await save(gear,'new','Подготовка · Стрелок')
 await action('gun')
 await save(gear,'armory','Оружейная')
 await action('back','brief','style:plot')
 await save(gear,'brief','Выбор стиля')
 await action('btab:duty','duty:tuner')
 await save(gear,'contract','Контракт и две награды','brief')
 await action('btab:rules','rule:shift')
 await save(gear,'rules','Протоколы бездны','brief')
 await action('btab:book')
 await save(gear,'book','Открытия экспедиции','brief')
 await action('home','scout','region:2')
 await save(info,'scout','Свободная разведка')
 await evaluate(()=>{qa.g.explored=[31,29,34,32,28].map((count,sector)=>({sector,count,seen:count-1-sector,secret:sector%2?3:2,records:2}));qa.go('walkEnd')})
 await save(info,'walk-end','Итоги разведки','walkEnd')
 await action('home','practice','lesson:link','mate:latch')
 await save(info,'practice','Практика · Сборка')
 await show('debrief',{lesson:'link',solved:{link:{t:17.2,attempts:2}}})
 await save(info,'debrief','Итоги урока')
 await action('home','codex','mob:9')
 await save(info,'codex','Кодекс · Обитатели')
 for(const [i,id,title] of [[1,'collection','Каталог артефактов'],[2,'medals','Знаки отличия'],[3,'records','Записи смены']]){
   await action('tab:'+i)
   await save(info,id,title,'codex')
 }
 await action('home','fieldbook')
 await at('document.querySelector("#fieldbook iframe")?.contentDocument?.querySelector("#nav button")')
 await wait(240)
 await save(info,'fieldbook','Справочник пилота','home')
 await js('document.getElementById("fieldbook").close()')
}
async function outfitting(){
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
 await save(deck,'resume','Продолжение рейса и новые записи','home')
 await action('new','start')
 await save(dialogs,'overwrite','Замена активного рейса')
 await show('map')
 await action('abort')
 await save(dialogs,'abort','Досрочное завершение')
 await action('back')
 await save(deck,'map','Карта экспедиции')
 await action('ledger')
 await save(deck,'ledger','Состояние станции')
 await action('leaf:route')
 await save(deck,'track','Путь по станции','ledger')
 await action('leaf:notes')
 await save(deck,'notes','Принятые решения','ledger')
 await action('back','journal','kit:on')
 await save(deck,'journal','Сборка · На костюме')
 for(const [id,title]of [['spare','Сборка · Запасные модули'],['links','Сборка · Связи'],['log','Журнал находок']]){
  await action('kit:'+id)
  await save(deck,'kit-'+id,title,'journal')
 }
 await action('back','supplies')
 await save(shop,'supply','Терминал снабжения')
 await action('stock:reserve')
 await save(shop,'recycle','Разбор резерва','supply')
 await js('stop8("shop")')
 await save(shop,'shop','Обменник')
 await action('forge','plan:glass')
 await save(shop,'forge','Заказ модуля')
 for(const [k,id,title] of [['repair','repair','Лазарет'],['signal','signal','Событие · Сигнал'],['anomaly','anomaly','Событие · Разлом'],['cache','cache','Событие · Тайник'],['ruin','ruin','Событие · Архив']]){
  await js('stop8("'+k+'")')
  await save(shop,id,title,k==='repair'?'repair':'event')
 }
 await evaluate(()=>{
  const r=qa.g.r
  Object.assign(r,{stage:'reward',node:{...r.node,kind:'battle',task:'clear'},last:{kills:14,seconds:48,perfect:2},prize:76,offers:['sweep','wake','gun-scatter']})
  qa.go('reward')
 })
 await save(shop,'reward','Выбор награды')
 await action('distribution')
 await save(shop,'distribution','Правила выдачи')
 await evaluate(async()=>{
  const {modules}=await import('./data/gear.js')
  const {capacity}=await import('./src/salvage.js')
  const r=qa.g.r,n=capacity(r)
  const ids=modules.map(q=>q.id).filter(k=>k!=='sweep'&&k!=='wake')
  r.mods=ids.slice(0,n);r.cargo=ids.slice(n,n+6)
  qa.go('reward');qa.command('take:sweep')
 })
 await save(shop,'cargo','Замена в заполненном резерве','cargoChoice')
 await show('failed')
 await save(dialogs,'failed','Провал задания')
}
async function results(){
 const outcome='Итоги'
 await evaluate(async()=>{
  const {fresh}=await import('./src/save.js')
  const {loseFight}=await import('./tests/firstContact7.js')
  qa.g.v=fresh();qa.g.v.settings.tutorial=false
  qa.go('home');qa.command('new');qa.command('role:sniper')
  qa.g.c.seed='ВЕГА-1';qa.command('start')
  const node=document.querySelector('.node.active button[title="Зачистка"]')
  qa.command(node.dataset.a);qa.command('enter')
  loseFight(qa.g.sim);qa.transition()
 })
 await save(outcome,'loss','Потеря сигнала','report')
 await action('recTab:path')
 await save(outcome,'last','Последние секунды боя','report')
 await evaluate(async (data,history)=>{
  const {parse}=await import('./src/save.js')
  const {g}=qa
  g.v=parse(JSON.stringify(data))
  g.v.history=history
  g.result=history[0]
  qa.go('report')
 },fixture('fixtures/core.json'),['signals7','graduate7'].map(k=>fixture('results/7.0/raw/'+k+'.json').report))
 await save(outcome,'win','Победа · Сводка','report',{ending:true})
 for(const [id,title]of [['combat','Показатели боя'],['gear','Снаряжение к финалу'],['path','Решения за рейс'],['profile','Открытия и данные']]){
  await action('recTab:'+id)
  await save(outcome,'rec-'+id,title,'report',{ending:true})
 }
 await action('home','history')
 await save(outcome,'history','История экспедиций')
 await action('inspect:0')
 await save(outcome,'archive','Архив завершённого рейса','archive',{ending:true})
 await show('core')
 await save(outcome,'core','Сердце разлома','core',{ending:true})
}
async function payout(){
 // The game handles the lesson, settlement and credit notification.
 // Only the room score and objective flags come from this QA fixture.
 await go('?qa')
 await evaluate(async()=>{
   const {fresh}=await import('./src/save.js')
   const {g,command}=qa
   g.v=fresh();g.muted=true
   qa.go('home')
   for(const a of ['new','role:sniper','brief','btab:duty','duty:tuner','back'])command(a)
   g.c.seed='ВЕГА-1'
   command('start')
   command(document.querySelector('.node.active button[title="Зачистка"]').dataset.a)
   command('enter');qa.manualCards=false
 })
 await at('document.querySelector("#lesson8[open]")')
 const card=await js('document.querySelector("#lesson8").dataset.lesson')
 await wait(550)
 await save('Справочник','lesson','Обучение · Первая встреча','battle',{card})
 await js('qa.manualCards=true')
 await click('_[data-learn="ok"]')
 await evaluate(()=>{
   const s=qa.g.sim
   s.stats.quick=8
   Object.assign(s,{done:'reward',complete:true,accuracy:82,kills:9,t:69})
   qa.transition()
 })
 await at('document.querySelector(".dutyToast8.visible")')
 assert.equal(await js('qa.g.v.run.dutyPaid8'),50)
 await save('Награды и обмен','payout','Выплата за контракт · 50 кредитов','reward')
}
async function combat(){
 const zone='В бою'
 await go('?qa')
 await evaluate(setupControlled)
 const stages=[
  {id:'reactor',title:'Реактор · Трап второго яруса',seed:'НАБЛЮДЕНИЕ-32',sector:4,x:-10,z:5.6,frames:148,role:'cryo',weapon:'disc'},
  {id:'cargo-deck',title:'Грузовой док · Укрытия',seed:'НАБЛЮДЕНИЕ-17',sector:3,x:-2,z:3,frames:147,role:'sniper',weapon:'rifle'},
  {id:'nest',title:'Заражённый блок · Гнездо',seed:'НАБЛЮДЕНИЕ-94',sector:2,x:0,z:3.8,frames:140,role:'diver',weapon:'scatter'},
  {id:'shaft',title:'Охлаждение · Обход шахты',seed:'НАБЛЮДЕНИЕ-34',sector:1,x:0,z:5,frames:138,role:'ghost',weapon:'twins'},
  {id:'crowd',title:'Засада · 12 противников',seed:'ПИК-2',sector:4,x:0,z:4,frames:162,role:'titan',weapon:'hammer',infected:true},
  {id:'guardian',title:'Страж · Мать туманности',seed:'boss',sector:1,x:0,z:3,frames:200,role:'sniper',weapon:'rifle',kind:'boss'}
 ]
 for(const spec of stages){
  const stats=await evaluate(async p=>{
   const {localize}=await import('./src/compartments.js'),{observe}=await import('./src/discovery.js')
   await take.startRoom({kind:'battle',quality:2,...p,...(p.infected?{kind:'elite',node:{id:'4-0',kind:'elite',depth:4,task:'clear'}}:{})})
   const s=take.s
   Object.assign(s.p,{x:p.x,z:p.z});s.move(s.p,0,0);s.resetCamera=true;localize(s)
   if(s.world)observe(s)
   take.paint()
   for(let j=0;j<p.frames&&!s.done;j++){
    const aim={x:p.id==='reactor'?-4:0,z:p.id==='reactor'?5:-5}
    qa.tick(s,{aim,fire:p.id==='cargo-deck'&&j>p.frames-9})
    if(j%15===0||j>p.frames-19)take.paint()
   }
   await take.settle(3)
   const alive=s.enemies.filter(e=>e.hp>0&&!e.death)
   const inView=alive.filter(e=>{
    const {x,z}=e,b=qa.stage.screen(x,z,.67)
    return b.x>0&&b.x<1&&b.y>0&&b.y<1
   })
   return {cell:s.world?.complex.current.title||'Камера стража',plan:s.world?.expansion.name,
     alive:alive.length,projected:inView.length,seed:p.seed,frames:p.frames}
  },spec)
  console.log('FLOOR',spec.id,JSON.stringify(stats))
  assert.ok(stats.alive&&stats.projected)
  if(spec.infected)assert.equal(stats.alive,12)
  await save(zone,spec.id,spec.title,'battle',stats)
  if(spec.id==='nest'){
    await evaluate(()=>qa.go('pause',true));await save(zone,'pause','Пауза')
    await action('back')
  }
 }
 await evaluate(async()=>{
   await take.startRoom({seed:'ВЕГА-1',kind:'battle',sector:0,role:'sniper',weapon:'rifle',quality:2,node:{kind:'battle',id:'0-0',depth:0,task:'clear'}})
   const s=take.s
   qa.tick(s,{tapUse:true,use:true})
   for(let n=0;n<100;n++)qa.tick(s,{})
   if(!s.world.scanned)throw Error('Scanner unavailable')
   await take.settle(4)
   qa.go('survey',true)
 })
 await save(zone,'survey','Схема палуб после сканирования')
 await js('document.querySelector("[data-sheet=legend]").click()')
 await save(zone,'legend','Знаки на карте','survey')
 await js('document.querySelector("[data-sheet=log]").click()')
 await save(zone,'chart-log','Записи отсека','survey')
}
async function gallery(){
 const path='protocol8/screens/index.html'
 for(const local of [false,true]){
  await size(1440,840)
  if(local){
   const res=await send('Page.navigate',{url:new URL('../../'+path,import.meta.url).href})
   assert.ok(!res.errorText)
   await at("location.protocol==='file:'&&document.readyState==='complete'")
  }else await go(path)
  const check=await evaluate(async()=>{
   await document.fonts.ready
   const frames=[...document.querySelectorAll('.frame img')]
   for(const im of frames){
    im.loading='eager'
    await im.decode()
    if(im.naturalWidth!==1600||im.naturalHeight!==900)throw Error('Missing capture '+im.src)
   }
   const endings=[...document.querySelectorAll('.frame[data-ending]')]
   return {total:frames.length,groups:document.querySelectorAll('section').length,
    finale:endings.length,hidden:endings.every(b=>!b.offsetWidth)}
  })
  assert.ok(check.total>=76&&check.groups===8&&check.finale>0&&check.hidden,JSON.stringify(check))
  if(!local)await shot('overview.png')
  for(const w of [1280,920,768,390,320,1440]){
   await size(w,820)
   const fit=await evaluate(async()=>{
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const checks=[...document.querySelectorAll('nav,button,header,footer,.tag,h1,h2')]
    const cuts=checks.filter(b=>b.offsetWidth&&b.scrollWidth>b.clientWidth+1)
    return [document.documentElement.scrollWidth,cuts.map(b=>b.innerText)]
   })
   assert.deepEqual(fit,[w,[]])
  }
  await click('_nav button[data-group="group2"]')
  const visible='[...document.querySelectorAll(".frame")].filter(b=>b.offsetWidth)'
  assert.ok(await js(visible+'.length>=10&&'+visible+'.every(b=>b.closest("section").id==="group2")'))
  await click('_#group2 .frame')
  await at('document.querySelector("dialog").open')
  const src='document.querySelector("#shot").src'
  assert.ok((await js(src)).endsWith('reactor.webp'))
  await tap('ArrowRight','ArrowRight')
  assert.ok((await js(src)).endsWith('cargo-deck.webp'))
  await click('_#zoom')
  assert.ok(await js('document.querySelector("#panel").scrollWidth>innerWidth'))
  await click('_#prev')
  assert.ok((await js(src)).endsWith('reactor.webp')&&await js('!document.querySelector(".wide")'))
  await tap('Escape','Escape')
  await at('!document.querySelector("dialog").open')
  await click('_nav button[data-group=""]')
  await click('_#reveal')
  assert.equal(await js(visible+'.length'),check.total)
  await size(390,790)
  await click('_.frame[data-ending]')
  await at('document.querySelector("dialog").open')
  assert.ok(await js('document.querySelector("dialog").scrollWidth<=innerWidth'))
  await click('_#exit')
  console.log('PASS',local?'file':'HTTP',check,'gallery widths, arrows, zoom, spoilers')
 }
}
async function capture(){
 await size(width,height)
 await go('?qa')
 await js('qa.g.muted=true;qa.render()')
 await payout()
 await go('?qa')
 await evaluate(async()=>{qa.g.v=(await import('./src/save.js')).fresh();qa.g.muted=true;qa.go('home')})
 await profile()
 await outfitting()
 await results()
 await combat()
 assert.equal(new Set(list.map(x=>x.file)).size,list.length)
 console.log('PASS',list.length,'screens in muted Chrome')
}
try{
 if(process.argv.includes('--verify'))await gallery()
 else await capture()
}finally{await close()}
