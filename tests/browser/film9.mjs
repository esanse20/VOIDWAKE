// Attach to the release engine via the standard, isolated Chrome launcher.
// Capture the browser compositor, including the game's HUD and menu buttons.
import {go,close,send,size,js,wait} from './chrome.mjs'
import {evaluate} from './actions5.mjs'
import {setupControlled} from './controlled.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const base=fileURLToPath(new URL('../../',import.meta.url)),encoder=process.env.REEL9||base+'../../work/dark/reel'
// With REFRESH9, simulate every script but encode only the changed shots.
const refreshOnly=process.env.REFRESH9?.split(',')
const dest=process.env.FILM9_DIR||base+'guide/demos9'
async function install(){
 const {demonstration,loadout,menus}=await import('./tests/demonstrator9.js')
 const {g,go,command,stage}=qa,{refresh}=await import('./src/ui.js')
 const {options,enter,advance}=await import('./src/run.js')
 const {canRisk}=await import('./src/salvage.js')
 const {fresh}=await import('./src/save.js')
 const label=document.createElement('span')
 label.style='position:fixed;left:50%;bottom:16px;z-index:100000;pointer-events:none;transform:translateX(-50%);padding:7px 15px;background:#041320f8;color:#affff0;font:600 19px var(--ui);border-left:3px solid #61ffdd;white-space:nowrap;letter-spacing:.3px'
 document.body.append(label)
 const style=document.createElement('style');style.textContent='.tape9{outline:4px solid #ffda7c!important;outline-offset:-5px;filter:brightness(1.38)}#toast{display:none!important}'
 document.head.append(style)
 const set=text=>{label.hidden=!text;label.textContent=text}
 const settle=async()=>{
  await document.fonts.ready
  await Promise.all([...document.images].filter(x=>x.offsetWidth).map(x=>x.decode().catch(()=>{})))
  for(const a of document.getAnimations())if(Number.isFinite(a.effect?.getTiming().iterations))a.finish()
 }
 let demo,id,actions,i,before,r,done,selection,results
 const get=k=>[...document.querySelectorAll('button[data-a]')].find(x=>x.offsetWidth&&!x.disabled&&(k.endsWith(':')?x.dataset.a.startsWith(k):x.dataset.a===k))
 const state=()=>[r.hp,r.credits,r.parts,r.research,r.mods.length,g.v.data]
 function differences(){
  const titles=['здоровья','кр.','дет.','данных','модуль','данных']
  return state().map((n,i)=>n===before[i]?'':(n>before[i]?'+':'')+(n-before[i])+' '+titles[i]).filter(Boolean).join('     ')
 }
 const pairs={
  repair:['answer:0','Лечение в лазарете'],service:['service','Ремонт за кредиты'],shop:['buy:0','Купить артефакт'],
  signal:['answer:','Ответить на сигнал'],ruin:['answer:','Принять решение'],anomaly:['answer:','Принять условия'],
  order:['provision:aid','Заказать полевой ремонт'],money:['provision:report','Передать данные в ангар'],
  tune:['provision:tune','Настроить оружие'],recycle:['recycle:','Разобрать запасной модуль'],
  reward:['take:','Установить модуль'],gear:['swap:','Установить модуль из резерва'],
  contract:['duty:tuner','Выбрать контракт'],risk:['risk','Увеличить риск'],develop:['learn:','Открыть узел'],
  forge:['order:','Собрать модуль']
 }
 const begin=async k=>{
  id=k;demo=null;i=0;done=false;selection='';set('');results=[]
  go('home');g.testing=true;g.muted=true;g.v=fresh();g.v.settings.tutorial=false
  Object.assign(g.c,{stock:'stock',node:'',risk:false,contract:'',kitTab:'on',swap:'',lessonNode:'hull',order:''})
  if(menus.includes(id)){
   r=g.v.run=loadout(0)
   if(['contract','develop'].includes(id)){
    g.v.run=null;g.v.data=20
    if(id==='contract'){command('new');command('role:sniper');command('brief');command('btab:duty')}
    else command('academy')
   }else if(id==='reward'){
    enter(r,options(r)[0].id)
    Object.assign(r,{stage:'reward',last:{kills:14,seconds:48,perfect:2},prize:76,offers:['sweep','wake','gun-scatter']})
    go('reward')
   }else if(id==='risk'){
    for(let n=0;n<6&&!options(r).some(canRisk);n++){enter(r,options(r)[0].id);advance(r)}
    go('map');command('node:'+options(r).find(canRisk).id)
   }else if(id==='gear'){go('map');command('journal');command('kit:spare');command('swapSelect:coil')}
   else if(id==='forge'){
    r=g.v.run=demonstration('shop').r;r.visited=true
    go('shop');command('forge')
    for(const node of document.querySelectorAll('[data-a^="plan:"]')){
     command(node.dataset.a)
     if(get('order:'))break
    }
   }else{
    if(id==='money')r.credits=550;go('map');command('supplies')
    if(id==='recycle')command('stock:reserve')
   }
  }else{
   demo=demonstration(id);r=g.v.run=demo.r;g.sim=demo.s
   go('battle');stage.draw(demo.s,.016,g.v.settings);refresh(g,stage)
  }
  before=state()
  await settle()
 }
 async function frame(n){
  if(demo&&g.page==='battle'){
   const s=demo.s
   while(i<(n+1)*4){demo.frame(i);i++}
   stage.draw(s,4/60,g.v.settings);refresh(g,stage)
   if(s.done==='terminal'&&demo.panel){
    g.sim=null;stage.clear();r.visited=true;go(r.stage);await settle()
   }else{
    let key=''
    if(n>=8&&n<28){
     if(id.startsWith('skill-'))key='Q    '+s.role.skill
     else if(id==='escort')key=n<15?'Дождитесь стыковки':'E    Передать щит · −6 с'
     else if(id==='defend')key='E    Восстановить генератор'
     else if(id==='res')key='R    Резонанс'
     else if(id==='link')key='Огонь   +   Наст'
     else if(id==='hatch')key='Идите к створкам'
     else if(id==='lock')key='Сначала отразите волны'
     else if(['destroy','precision','hunt'].includes(id))key='Огонь'
     else if(['survive','boss'].includes(id))key='Пробел    Рывок'
     else key='E    '+ProtocolLessons.cards[id][0]
    }
    set(key)
   }
  }
  if(g.page!=='battle'&&pairs[id]){
   const [key,title]=pairs[id],when=demo?39:28
   if(n<when){
    const button=get(key)
    if(!button)throw Error(id+' missing '+key+' on '+g.page+' '+[...document.querySelectorAll('button:not(:disabled)')].map(b=>b.dataset.a).join(' ').slice(0,320))
    if(n===when-14||!selection){
     selection=button.dataset.a
     button.scrollIntoView({block:'nearest',behavior:'instant'})
    }
    if(n>=when-14){button.classList.add('tape9');set(title)}
   }else if(!done){
    command(selection);done=true;await settle()
    results.push([selection,before,state()])
    set(differences()||({contract:'Контракт принят',gear:'Состав сборки изменён',risk:'Опасный маршрут',reward:'Модуль установлен'}[id]||'Выбор сделан'))
   }
  }
  return {page:g.page,results,expected:!!pairs[id],check:demo?.result(),lost:stage.gl.getContext().isContextLost()}
 }
 window.movie9={begin,frame}
 return Object.keys(ProtocolLessons.cards)
}
try{
 await size(960,540);await go('?qa');await evaluate(setupControlled)
 const keys=await evaluate(install),chosen=process.env.MOVIES9?.split(',')||keys
 const failures=[];mkdirSync(dest,{recursive:true})
 for(const id of chosen){
  const check=!!process.env.REHEARSE9||!!refreshOnly&&!refreshOnly.includes(id)
  assert.ok(keys.includes(id))
  try{
   await evaluate(k=>movie9.begin(k),id)
   const count=['repair','service','shop','signal','ruin','anomaly'].includes(id)?66:48
   const dir=process.cwd()+'/'+id;mkdirSync(dir,{recursive:true})
   let outcome
   for(let j=0;j<count;j++){
    if(check&&![0,20,25,27,28,37,38,39,count-1].includes(j))continue
    outcome=await evaluate(i=>movie9.frame(i),j)
    if(outcome.lost)throw Error('context lost')
    if(check)continue
    const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:92,fromSurface:true})
    writeFileSync(dir+'/'+String(j).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'))
   }
   if(outcome.expected&&outcome.results.length!==1)throw Error('Missing button action '+id)
   if(outcome.check&&!outcome.check.ok)throw Error('incomplete '+JSON.stringify(outcome))
   if(!check)execFileSync(encoder,[dir,String(count),dest+'/'+id+'.mp4'],{stdio:['ignore','pipe','pipe']})
   console.log('REC',id,JSON.stringify(outcome))
  }catch(e){failures.push(id);console.log('FAIL',id,e.message.slice(0,450))}
 }
 assert.deepEqual(failures,[])
}finally{await close()}
