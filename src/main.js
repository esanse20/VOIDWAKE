import {node as trainingNode} from '../data/academy.js'
import {embark,learn,assign,refund,canLearn,readyNodes} from './academy.js'
import {dutyToast8} from './dutyUi8.js'
import {tips} from './keysHelp.js'
import {lastRoom} from './afterflight.js'
import {roster,poses} from '../data/suits.js'
import {fitting,targets,fitStep} from './fitting.js'
import {practiceRun,arrange,rehearse,lessons} from './practice.js'
import {incoming} from './stockUi.js'
import {provision,recycle,reclaim} from './provisions.js'
import {preferences,configure,hasEvolution,toggleDay,leaveDay,readySign} from './briefing.js'
import {chooseBranch} from './systems.js'
import {armTrial} from './contour.js'
import {pin,plan,order,remoteBay,dispatch} from './workshop.js'
import {coatings,coating,wearable} from '../data/coatings.js'
import {displayRecord} from './archives.js'
import {indexDiscoveries} from './receipts7.js'
import {chooseEnding} from '../data/transmissions.js'
import {preheat} from './plating.js'
import {exchange,canRisk} from './salvage.js'
import {permitted,previewArm} from './loadoutUi.js'
import {chartCode,keyText,rebind,reloadCode,pressCode} from './controls.js'
import {trip,arrive} from './scout.js'
import {bank} from './discovery.js'
import {AudioBus,localSound} from './audio.js'
import {Stage,yaw} from './view.js'
import {showcase,prepareCradle} from './showcase.js'
import {html,refresh,labCost,allMobs} from './ui.js'
import {encounter,tick} from './sim.js'
import {read,write,checkSlot,ProfileChanged,fresh,bindings,bak,legacy,key} from './save.js'
import {start,resolve,take,service,reroll,advance,enter,buy,repair,infirmary,options,maxHP,chooseEvent,finish,by} from './run.js'
import {roles,weapons,modules} from '../data/gear.js'
import {bosses} from '../data/beasts.js'
import {research} from '../data/world.js'
const $=q=>document.querySelector(q),root=$('#game'),main=$('main'),toast=$('#toast'),bus=new AudioBus()
import {orbit} from './orbit8.js'
import {acknowledge,sources,dispatchAlerts} from './attention8.js'
import {teach} from './lessons8.js'
const dismissHelp=tips(root,main)
let stage
try{stage=new Stage($('#world'))}catch(err){document.getElementById('wake9')?.remove();main.innerText='Не удалось включить WebGL 2. Проверьте аппаратное ускорение в Chrome.';throw err}
const development=new URLSearchParams(location.search).has('dev')&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)
let bench
function loadProfile(){
 if(development)return {save:fresh()}
 try{
  const seen=localStorage.getItem(key)
  return {...read(localStorage,seen,true),seen}
 }catch{return {seen:null,save:fresh(),temporary:true,warning:'Хранилище браузера отключено. Сохраните прогресс через экспорт в настройках.'}}
}
const storage=loadProfile()
root.toggleAttribute('data-volatile',!!storage.temporary)
const held=new Set(),pending=new Set(),stack=[],c={role:'vanguard',weapon:'blade',seed:'',level:0,daily:false,contract:'',protocols:[],specialty:'',mods:[],turn:0,tab:0,mob:0,boss:bosses[0].id}
const g={page:'home',v:storage.save,sim:null,testing:false,c,muted:false,broken:storage.raw,get pointer(){return mouse},get r(){return this.sim?.run||this.v.run}}
let last=0,lag=0,now=0,mouse,timeout,profile,loaded,scale=1,graphicsLost=false
const displayRestored='Изображение восстановлено. Игра на паузе.'
const notify=(t,ms=2550)=>{toast.textContent=t;toast.className='visible';clearTimeout(timeout);timeout=setTimeout(()=>toast.className='',ms)}
const sound=(id,source,variant)=>{if(!g.muted)bus.play(id,localSound(source,g.sim?.p,yaw),variant)}
function foreignProfile(remind=false){
 const first=!g.conflict
 g.conflict=true
 root.setAttribute('data-volatile','')
 if(first&&['home','settings'].includes(g.page))render()
 if(first||remind)notify('Профиль изменён в другой вкладке. Здесь прогресс остаётся в памяти. Сохраните копию через «Экспорт» и обновите страницу.',9000)
}
if(!development)window.addEventListener('storage',e=>{
 if(e.key!==key&&e.key!==null)return
 const newer=loadProfile()
 if(newer.seen===storage.seen&&!newer.temporary)return
 // A clean title screen can follow the live save. Never replace the run being played.
 if(g.page==='home'&&!root.hasAttribute('data-volatile')&&!g.broken&&!newer.warning){
  storage.seen=newer.seen
  g.v=newer.save
  size();render()
 }else foreignProfile()
})
function store(){
 if(development)return true
 const {v}=g,r=v.run
 if(r)indexDiscoveries(v,r)
 if(g.conflict)return false
 try{
  storage.seen=write(localStorage,v,storage.seen,storage.imported)
  storage.imported=null
  g.conflict=false
  if(root.hasAttribute('data-volatile'))toast.className=''
  root.removeAttribute('data-volatile')
  return true
 }catch(err){
  if(err instanceof ProfileChanged){foreignProfile();return false}
  root.setAttribute('data-volatile','')
  notify('Не удалось записать данные. Сохраните копию через настройки.',5100)
  return false
 }
}
// Resizing a WebGL surface clears its pixels even when the simulation is stopped.
// Draw a single frame on the new surface without advancing input, clocks or AI.
function drawStill(){
 const {page,sim,v}=g
 if(!sim||graphicsLost)return
 if(page==='pause'||page==='abort'||page==='battle'&&bench?.frozen){
  stage.draw(sim,0,v.settings)
  if(page==='battle')refresh(g,stage)
 }
}
function size(){
 scale=Math.min(innerWidth/1440,innerHeight/810)
 document.body.style.setProperty('--scale',scale)
 if(graphicsLost)return
 stage.resize(g.v.settings.quality,g.v.settings)
 drawStill()
}
function mix(){
 const {v,page,sim,r}=g
 bus.set({...v.settings,master:g.muted?0:v.settings.master})
 bus.pause(!!sim&&page!=='battle')
 if(sim)bus.scene(sim.kind==='boss'?'boss':r.roam?'survey':sim.peaceful?'map':r.risk?'breach':'battle',sim.sector)
 else if(page==='home'||page==='history'||page==='archive'||page==='settings'||page==='codex')bus.scene('menu')
 else if(page==='report'||page==='core')bus.scene(g.result?.win||page==='core'?'victory':'menu')
 else if(r&&!['new','hangar','lab','labItems'].includes(page))bus.scene('map',r.sector)
 else bus.scene('hangar')
}
function render(){
 dismissHelp()
 // A room may be reached via Esc, a saved checkpoint or the floor map.
 if(graphicsLost&&g.page==='battle'&&!bench)return go('pause',true)
 const {page,v,sim}=g
 if(page!=='pause'&&toast.textContent===displayRestored)toast.className=''
 if(toast.classList.contains('dutyToast8')&&!document.body.classList.contains(page))toast.className=''
 document.body.className=page+(sim?' inGame':'')+(['new','hangar','lab','paints'].includes(page)||page==='codex'&&!c.tab?' suit':'')+(page==='codex'&&c.tab===3?' memoryHall':'')+(v.settings.reduce?' reduced':'')
 if(sim)sim.mapKey=keyText(chartCode(v.settings))
 root.className=''
 main.innerHTML=html(g);dispatchAlerts(g,main,store);mix()
 if(page==='history'&&c.logScroll&&$('.logList'))$('.logList').scrollTop=c.logScroll
 if(graphicsLost&&page==='pause')main.querySelector('[data-a=resumeBattle]').disabled=true
 if(page==='battle')refresh(g,stage)
 else if(page==='pause'||page==='abort')drawStill()
 else if(page==='home'||page==='new'){
  // Let the menu and input arrive before scheduling any background work.
  // A direct resume otherwise misses all the warm-up on the route screen.
  const sector=page==='home'?v.run?.sector??0:0
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const current=()=>g.page===page&&(page!=='home'||(g.v.run?.sector??0)===sector)
    if(current()&&!graphicsLost){
     if(page==='home'&&!v.run)prepareCradle(stage,c.role,by(roles,c.role).weapon,v.paint||'base',current)
     stage.prepareSector(sector,current)
    }
  }))
 }
 else if(page==='map'||page==='scout'){
  const sector=page==='map'?g.r.sector:g.scoutIndex
  stage.prepareSector(sector,()=>g.page===page&&(page==='map'?g.r.sector:g.scoutIndex)===sector)
 }
}
let downSight
function release(){downSight=null;held.clear();pending.clear();if(g.sim&&!bench?.busy)g.sim.buffer={};lag=0;last=performance.now()}
// A failed write is actionable. A purchase receipt must not overwrite
// that warning while the only current copy is in memory.
function confirmChange(text,cue='reward'){
 if(store()){sound(cue);notify(text)}
 else if(g.conflict)foreignProfile(true)
}
function clearReceipt(){
 if(!root.hasAttribute('data-volatile'))toast.className=''
}
function go(page,push=false){
 if(push)stack.push(g.page);else stack.length=0
 if(g.page==='supply'&&page!=='supply')clearReceipt()
 if(page==='report'||page==='archive')c.recTab='summary'
 if(page==='home'){c.newCargo=null;c.range=false;g.returnTo=null;g.sim=null;g.testing=false;stage.clear()}
 if(page==='map'){c.node='';c.risk=false;g.sim=null}
 if(page==='journal'){clearReceipt();c.kitTab=c.newCargo?'spare':!g.sim&&hasEvolution(g.r)?'links':'on';c.swap=c.newCargo||'';c.newCargo=null}
 if(page==='new'&&!g.returnSuit){
   delete c.dayReturn
   if(!g.v.roles.includes(c.role)){c.role=g.v.roles[0];c.weapon=by(roles,c.role).weapon}
   if(!permitted(g.v,c.weapon))c.weapon=by(roles,c.role).weapon
 }
 if(page==='battle')mouse=null
 g.page=page;g.bind=null;release();render()
}
function back(){
 if(g.bind){g.bind=null;render();return}
 if(g.page==='battle'){go('pause',true);return}
 if(g.page==='core')return
 if(g.page==='debrief')return go('practice')
 if(g.page==='replace'){loaded=null;g.preview=null}
 if(g.page==='failed'){command('next');return}
 if(stack.length){if(g.page==='supply')clearReceipt();g.page=stack.pop();release();render();return}
 if(g.page==='reward'||g.page==='shop'||g.page==='event'||g.page==='repair'){go('home');return}
 go('home')
}
function newRun(){
 const {v}=g
 if(!v.roles.includes(c.role)||!permitted(v,c.weapon)){
   c.role=v.roles[0];c.weapon=by(roles,c.role).weapon
   notify('Выбран доступный костюм и его оружие')
 }
 let r=start(c.seed.trim()||Math.random().toString(36).slice(2,10).toUpperCase(),c.role,c.weapon,c.level,preferences(v,c))
 r.daily=c.daily;r.unlocked=c.daily?[]:[...v.unlocked];embark(v,r);v.run=r;g.testing=false;g.sim=null
 const saved=store();go('map')
 if(saved&&r.dutyStart8)dutyToast8(toast,notify,r,'start')
}
function leaveFitting(){
 const page=g.r.trySuit
 g.testing=false;g.sim=null;stage.clear()
 g.returnSuit=true
 try{go(page)}finally{delete g.returnSuit}
}
function laboratory(){
 const b=by(bosses,c.boss),r=start('ПОЛИГОН',c.role,c.weapon)
 r.node={id:'boss',kind:'boss',task:'boss',depth:7};r.stage='battle';r.sector=b.sector;r.mods=[...c.mods];g.testing=true
 openRoom(r)
}
function openRoom(r){
 // A settings change inside a room must not bank any part of an unfinished visit.
 const checkpoint=r===g.v.run?r:null
 g.sim=encounter(checkpoint?structuredClone(r):r,sound)
 if(checkpoint)g.sim.checkpoint=checkpoint
 if(r.practice)arrange(g.sim)
 if(r.trySuit)targets(g.sim)
 g.sim.paint=coating(g.v.paint).id
 g.sim.tutorial=g.v.total===0&&r.cleared<5&&!g.testing&&!r.roam&&!r.daily
 go('battle')
}
function resume(){
 const r=g.v.run
 if(!r)return go('home')
 if(r.stage==='victory')return go('core')
 if(['event','repair','shop','battle'].includes(r.stage)&&(!r.visited||r.stage==='battle'))return openRoom(r)
 go(r.stage)
}
function end(s,previouslyPaid=g.v.run?.dutyPaid8){
 const r=g.v.run
 indexDiscoveries(g.v,r)
 g.result=finish(g.v,r)
 if(!g.result)return go('home')
 const snapshot=s&&lastRoom(s)
 if(snapshot)g.result.endState=snapshot
 const saved=store();go('report');sound(g.result.win?'finish':'loss')
 if(saved&&!previouslyPaid)dutyToast8(toast,notify,g.result,g.result.dutyNext8?'next':'paid')
}
function transition(){
 const {sim:s,r}=g
 if(s?.run.trySuit){if(s.done)leaveFitting();return}
 if(s?.run.practice){
   const {lesson:l}=s
   if(s.done==='lesson'){
    c.solved??={};c.solved[l.id]={t:s.t,attempts:l.attempts}
    g.testing=false;g.sim=null;stage.clear();sound('reward');go('debrief')
   }
   return
 }
 if(s?.vault){
   s.vault=false;g.returnTo=s
   openRoom({...r,node:{id:'vault',depth:0,kind:'vault'}});return
 }
 if(!s||!s.done)return
 if(s.done==='return'){
   const parent=g.returnTo
   if(s.gift.id&&!parent.run.inventory.includes(s.gift.id))parent.run.inventory.push(s.gift.id)
   parent.run.log.push(['Потайной архив',s.gift.name])
   parent.t+=s.t
   parent.notice=parent.run.roam?'Найден потайной архив':s.gift.id?'В инвентаре • '+s.gift.name:'Архив закрыт • +45 кр. и 1 ед. данных'
   parent.until=parent.t+2.6
   g.sim=parent;g.returnTo=null;go('battle');return
 }
 g.sim=null;stage.clear()
 if(g.testing){
  g.testing=false;go('lab')
  return notify((s.done==='death'?'Поражение':'Победа')+' • '+Math.ceil(s.t)+' с • '+Math.round(s.dealt)+' урона')
 }
 if(s.checkpoint&&s.checkpoint===g.v.run)g.v.run=r
 const previouslyPaid=r.dutyPaid8
 bank(s)
 if(s.done!=='death'&&s.found&&!r.looted){r.looted=true;r.credits+=45;r.research++;r.secrets++}
 if(r.roam){
  if(arrive(s)){g.explored=r.tripStats;return go('walkEnd')}
  openRoom(r);return
 }
 if(s.done==='terminal'){r.visited=true;r.time+=s.t}
 else {resolve(s);if(r.stage==='death')return end(s,previouslyPaid||0)}
 const saved=store()
 if(r.stage==='reward')sound('reward')
 go(r.stage==='victory'?'core':r.stage)
 if(saved&&!previouslyPaid&&r.dutyPaid8)dutyToast8(toast,notify,r,'paid')
}
function exportFile(raw){
 const a=document.createElement('a');a.download='VOIDWAKE-3D-'+Date.now()+'.json';a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function openFieldbook(){
 if(document.querySelector('dialog[open]'))return
 release()
 dismissHelp()
 const guide=document.createElement('dialog'),frame=document.createElement('iframe')
 guide.id='fieldbook';guide.setAttribute('aria-label','Справочник пилота')
 frame.title='Справочник пилота'
 frame.addEventListener('load',()=>frame.contentWindow.postMessage({lessonProfile:true,lessons:g.v.lessons8?.seen||[],unread:sources(g.v).fieldbook.length,settings:g.v.settings},location.origin))
 frame.src='./guide/index.html?embedded'
 const message=e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow)return
  if(e.data==='close-void-guide')guide.close()
  if(e.data==='read-lessons'&&acknowledge(g.v,sources(g.v).fieldbook)){
   store();render()
  }
 }
 guide.addEventListener('close',()=>{
  window.removeEventListener('message',message);guide.remove();release()
 },{once:true})
 window.addEventListener('message',message)
 guide.append(frame);document.body.append(guide)
 guide.showModal();frame.focus()
}
function command(str,retire){
 const [a,id]=str.split(':'),{v,page,r}=g,settings=v.settings
 const lab=page==='lab'
 if(!retire&&r&&!g.sim&&['reward','event','shop','forge'].includes(page)){
  const item=incoming(r,a,id)
  if(item){
   c.pending={str,item:item.id}
   return go('cargoChoice',true)
  }
 }
 switch(a){
 case 'tradeIn':{
  if(page!=='cargoChoice'||!r.cargo.includes(id)||!c.pending)return
  const p=c.pending;c.pending=null
  back()
  if(incoming(r,...p.str.split(':'))?.id===p.item)return command(p.str,id)
  return
 }
 case 'distribution':if(page==='reward'&&r.contour)return go(a,true);return
 case 'supplies':
  if(page==='map'&&r?.contour){c.stock='stock';c.retire='';return go('supply',true)}
  return
 case 'stock':if(page==='supply')c.stock=id;break
 case 'reclaimPick':if(page==='supply')c.retire=id;break
 case 'provision':case 'recycle':case 'reclaim':{
  if(page!=='supply'||g.sim)return
  const before=r.research
  if(({provision,recycle,reclaim})[a](r,id)){
   if(c.node&&!options(r).some(x=>x.id===c.node)){c.node='';c.risk=false}
   const [,what,detail]=r.contour.changes.at(-1)
   const gain=id==='report'&&r.research>before?' · +'+(r.research-before)+' дан.':''
   confirmChange(what+' · '+detail+gain)
  }
  break
 }
 case 'academy':
  if(page!=='home'&&page!=='report')return
  c.lessonNode=canLearn(v)[0]?.id||v.training.mode||readyNodes(v)[0]?.id||'hull'
  return go(a,true)
 case 'course':if(page==='academy'&&trainingNode(id))c.lessonNode=id;break
 case 'refund':if(page==='academy'&&!v.run&&v.training.owned.length)return go('refund',true);return
 case 'learn':case 'assign':case 'refundAll':{
  if(page!==(a==='refundAll'?'refund':'academy')||v.run)return
  if(g.conflict)return foreignProfile(true)
  const before={training:structuredClone(v.training),data:v.data}
  if(!({learn,assign,refundAll:refund})[a](v,id))return
  if(!store()){Object.assign(v,before);return}
  sound('reward')
  if(a==='refundAll'){c.lessonNode='hull';return back()}
  break
 }
 case 'back':return back()
 case 'home':case 'leave':return go('home')
 case 'fieldbook':if(page==='home'||page==='pause')openFieldbook();return
 case 'mute':g.muted=!g.muted;break
 case 'full':return (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('Полноэкранный режим недоступен'))
 case 'resume':return resume()
 case 'codex':c.tab=0;return go(a,true)
 case 'scout':g.scoutIndex=0;g.scoutSeed='ЭОС-7';return go('scout')
 case 'shuffle':g.scoutSeed=Math.random().toString(36).slice(2,10);break
 case 'region':g.scoutIndex=Number(id);break
 case 'hike':g.testing=false;return openRoom(trip(g.scoutIndex,g.scoutSeed))
 case 'practice':
  c.lesson=c.lesson||lessons[0];return go('practice')
 case 'study':case 'lesson':
  if(lessons.includes(id)){c.lesson=id;c.mate='';return go('practice')}
  return
 case 'mate':if(page==='practice')c.mate=id;break
 case 'rehearse':{
  if(!['practice','debrief'].includes(page)||c.lesson==='link'&&c.mate!=='latch')return
  g.testing=true;return openRoom(practiceRun(c.lesson))
 }
 case 'lab':c.mods=[];c.daily=false;return go(a)
 case 'new':Object.assign(c,{specialty:'',contract:'',protocols:[]});c.daily=false;c.level=0;c.seed='';if(page!=='hangar')c.weapon=by(roles,c.role).weapon;return go('new')
 case 'history':case 'resetLog':
  Object.assign(c,{filter:'all',logLevel:'',logRole:'',logResult:'',logScroll:0})
  if(a==='history')return go(a,true)
  return render()
 case 'results':if(page==='history'){c.filter=id;c.logScroll=0}break
 case 'merits':case 'settings':case 'journal':case 'hangar':case 'abort':case 'research':case 'labItems':case 'reset':return go(a,true)
 case 'start':if(lab)return laboratory();if(v.run)return go('overwrite',true);return newRun()
 case 'force':return newRun()
 case 'inspect':if(v.history[+id]){c.logScroll=$('.logList')?.scrollTop||0;c.logIndex=+id;return go('archive',true)}return
 case 'recTab':c.recTab=id;break
 case 'again':{const d=v.history[+id];if(!d)return;Object.assign(c,{contract:d.contract||'',specialty:d.specialty||'',protocols:[...d.protocols||[]],role:d.role,weapon:d.startGun||d.weapon,seed:d.seed,daily:!!d.daily,level:d.difficulty});return go('new')}
 case 'retry':{
   if(page!=='report'||v.run)return
   const d=g.result
   Object.assign(c,{contract:d.contract||'',specialty:d.specialty||'',protocols:[...d.protocols||[]],role:d.role,weapon:d.startGun||d.weapon,seed:d.daily?d.seed:'',level:d.difficulty,daily:!!d.daily})
   return newRun()
 }
 case 'role':if(c.role!==id)c.specialty='';c.role=id;c.weapon=by(roles,id).weapon;leaveDay(c);c.turn=0;break
 case 'gun':c.range=lab;return go('armory',true)
 case 'chooseGun':if(page==='armory'&&by(weapons,id)&&permitted(v,id,c.range)){c.weapon=id;leaveDay(c);return back()}break
 case 'paints':c.paint=coating(v.paint).id;return go('paints',true)
 case 'paint':if(page!=='paints')return;c.paint=coating(id).id;break
 case 'applyPaint':
  if(page!=='paints'||!wearable(v,c.paint))return
  v.paint=c.paint;confirmChange('Покрытие «'+coating(c.paint).name+'» нанесено');break
 case 'brief':if(page==='new'&&!c.daily){c.brief='style';return go('brief',true)}return
 case 'style':case 'btab':case 'rule':case 'duty':case 'resetSetup':
  if(page!=='brief')return
  configure(c,v,a,id);break
 case 'tune':{
  if(page!=='journal'||g.sim)return
  const [key,mode]=id.split('-')
  if(!chooseBranch(r,key,mode))return
  confirmChange('Связь настроена до конца экспедиции','pair')
  break}
 case 'kit':c.kitTab=id;c.swap='';break
 case 'swapSelect':c.swap=id;break
 case 'swap':if(!g.sim&&exchange(r,id,r.cargo.includes(c.swap)?c.swap:r.cargo[0])){c.swap=id;confirmChange('Модули поменялись местами')}break
 case 'trySuit':if(page==='new'||page==='hangar'){g.testing=true;return openRoom(fitting(c,page))}break
 case 'pose':c.pose=((c.pose||0)+1)%poses.length;break
 case 'turn':c.turn+=Number(id)*.74;return
 case 'unlock':{
   const price=labCost(c.role)
   if(!v.roles.includes(c.role)&&v.data>=price){v.roles.push(c.role);v.data-=price;v.weapons=[...new Set([...v.weapons,by(roles,c.role).weapon])];store();sound('reward')}
   break}
 case 'daily':toggleDay(c,new Date().toLocaleDateString('sv-SE'));break
 case 'level':if(v.wins)c.level=(c.level+1)%11;leaveDay(c);break
 case 'trial':if(page==='map'&&armTrial(r))store();break
 case 'ledger':if(r?.contour&&page==='map'){c.ledger='state';return go('ledger',true)}return
 case 'leaf':if(page==='ledger')c.ledger=id;break
 case 'node':if(c.node!==id)c.risk=false;c.node=id;break
 case 'risk':if(canRisk(by(options(r),c.node)||options(r)[0]))c.risk=!c.risk;break
 case 'enter':if(page!=='map'||c.node&&!options(r).some(n=>n.id===c.node))return
   c.newCargo=null
   enter(r,c.node||options(r)[0].id,c.risk);store();return resume()
 case 'repair':if(repair(r))store();break
 case 'answer':if(r.stage==='repair'){
    infirmary(r,+id)
  }else if(!chooseEvent(r,+id,retire))return
  store();return go('map')
 case 'pin':{
   if(g.sim||!['journal','forge'].includes(page)||!pin(r,id))return
   if(page==='forge')c.order=id
   const list=$('.kitContents'),top=list?.scrollTop
   store();render()
   if(list)$('.kitContents').scrollTop=top
   return
 }
 case 'forge':if(page==='shop'||page==='supply'&&remoteBay(r)){c.order='';return go('forge',true)}return
 case 'plan':if(page!=='forge')return;c.order=id;break
 case 'order':case 'shelf':{
   if(page!=='forge')return
   const o=plan(r,id)
   if(!o?.m||!(a==='shelf'?o.shelf>=0&&buy(r,o.shelf,retire):remoteBay(r)?dispatch(r,id,retire):order(r,id,retire)))return
   c.order=id
   if(r.cargo.includes(o.m.id))c.newCargo=o.m.id
   store();sound('reward')
   break
 }
 case 'buy':if(buy(r,+id,retire)){store();sound('reward')};break
 case 'service':if(service(r))store();break
 case 'next':advance(r);store();return go('map')
 case 'take':if(take(r,id,retire)){
   store();sound('reward')
   if(r.cargo?.includes(id))c.newCargo=id
   return go('map')
  }break
 case 'reroll':if(reroll(r))store();else notify('Других наборов пока нет');break
 case 'end':if(page==='core'&&chooseEnding(r,+id))return end();return
 case 'resumeBattle':return go('battle')
 case 'retire':if(g.r?.trySuit)return leaveFitting();if(g.r?.practice){g.testing=false;g.sim=null;stage.clear();return go('practice')}if(g.r?.roam)return go('home');if(g.testing){g.testing=false;g.sim=null;stage.clear();return go('lab')}
  if(g.returnTo){g.sim=g.returnTo;g.returnTo=null}
  g.sim.done='death';g.sim.source='Прервано вручную';return transition()
 case 'equip':if(!g.sim&&r.stage==='map'&&r.inventory.includes(id)){r.weapon=id;store()}break
 case 'mob':c.mob=+id;break
 case 'tape':c.transcript=+id;break
 case 'tab':c.tab=+id;break
 case 'boss':c.boss=bosses[(bosses.findIndex(b=>b.id===c.boss)+1)%bosses.length].id;break
 case 'clear':c.mods=[];break
 case 'mod':
  if(page==='labItems')c.mods=c.mods.includes(id)?c.mods.filter(x=>x!==id):[...c.mods,id]
  else if(research.includes(id)&&!v.unlocked.includes(id)&&v.data>=4){v.unlocked.push(id);v.data-=4;store();sound('reward')}
  break
 case 'bind':g.bind=id;break
 case 'resetLessons':return go('resetLessons',true)
 case 'clearLessons':
  if(page!=='resetLessons')return
  delete v.lessons8;if(v.read8)v.read8=v.read8.filter(k=>!k.startsWith('learn:'));learning.reset();store();back();return notify('История обучения очищена')
 case 'flag':{
   if(id==='cards'){
    settings.cards=settings.cards===false
    if(!settings.cards&&v.lessons8)v.lessons8.waiting=[]
    store();break
   }
   const choices={quality:[0,1,2,3],scale:[0,.75,1,1.25],fpsLimit:[0,30,60],shadows:[0,1,2],bloom:[0,1,2],reflections:[0,1,2],particles:[0,1,2]}[id]
   if(choices){
    settings[id]=choices[(choices.indexOf(settings[id]??0)+1)%choices.length]
    if(id==='quality'){
     for(const k of ['scale','shadows','bloom','reflections'])delete settings[k]
     settings.particles=[0,2,2,2][settings.quality]
    }
   }else settings[id]=id==='numbers'?settings.numbers===false:!settings[id]
   size();store();break
 }
 case 'defaults':settings.keys={...bindings};delete settings.survey;delete settings.reload;store();break
 case 'export':return exportFile(JSON.stringify(v,null,2))
 case 'recover':return exportFile(g.broken)
 case 'import':return $('#file').click()
 case 'install':{
  if(!loaded)return
  if(g.conflict)return foreignProfile(true)
  if(!development)try{checkSlot(localStorage,storage.seen)}
  catch(e){if(e instanceof ProfileChanged)return foreignProfile(true)}
  g.v=loaded.v;storage.imported=loaded.backup;loaded=null;g.preview=null
  const saved=store()
  if(saved)g.broken=null
  size();go('home')
  return saved?notify('Сохранение восстановлено'):notify('Профиль загружен только в память. Экспортируйте его до закрытия страницы.',8500)
 }
 case 'wipe':if(!development){
  if(g.conflict)return foreignProfile(true)
  try{
   checkSlot(localStorage,storage.seen)
   localStorage.removeItem(legacy);localStorage.removeItem(bak);localStorage.removeItem(key)
   storage.seen=null;storage.imported=null
  }catch(e){
   if(e instanceof ProfileChanged)return foreignProfile(true)
   return notify('Браузер заблокировал сброс. Файл можно экспортировать через настройки.')
  }
 }g.v=fresh();store();size();return go('home')
 default:return
 }
 const scroll=a==='results'?0:$('.scroll')?.scrollTop||0
 const focus=main.querySelector('button:focus-visible')?.dataset.a
 render();if($('.scroll'))$('.scroll').scrollTop=scroll
 if(focus&&page===g.page&&a!=='node'&&a!=='role'){
   const next=[...main.querySelectorAll('button:not(:disabled)')].find(x=>x.dataset.a===focus)
   next?.focus({preventScroll:true})
 }
}
function previewOnHover(e){if(g.page==='armory')previewArm(e)}
main.addEventListener('focusin',previewOnHover)
main.addEventListener('pointerover',previewOnHover)
main.onclick=e=>{
 if(development)return
 const b=e.target.closest('button:not(:disabled)')
 if(b?.classList.contains('viewFrame'))return b.nextElementSibling.showModal()
 if(e.target.matches('dialog.stationStill'))return e.target.close()
 if(!b?.dataset.a)return
 bus.unlock();sound('ui');command(b.dataset.a)
}
main.oninput=e=>{
 const b=e.target
 if(b.id==='seed'){
  c.seed=b.value
  if(c.daily){
   leaveDay(c)
   // Keep the text field, selection and any active composition in place.
   const day=$('[data-a="daily"]')
   day.textContent='Испытание дня';day.classList.remove('pick')
   $('[data-a="brief"]').outerHTML=readySign(g.v,c)
  }
  return
 }
 if(b.dataset.set){g.v.settings[b.dataset.set]=+b.value;b.nextElementSibling.textContent=Math.round(+b.value*100)+'%';mix();store()}
}
main.onchange=async e=>{
 const field=e.target,f=field.files?.[0]
 if(g.page==='history'&&['logRole','logLevel','logResult'].includes(field.dataset.query)){
   const key=field.dataset.query
   c[key]=field.value;c.logScroll=0;render()
   main.querySelector('[data-query="'+key+'"]')?.focus({preventScroll:true})
   return
 }
 if(!f)return
 const current=()=>field.isConnected&&field.files?.[0]===f&&g.page==='settings'
 try{
  if(f.size>8000000)throw Error()
  const [raw,{unpackProfile}]=await Promise.all([f.text(),import('./profileTransfer.js')])
  if(!current())return
  const {v,older,source,oldRoute}=unpackProfile(raw)
  g.preview={older,source,run:!!v.run,total:v.total,oldRoute,data:v.data,nodes:v.training.owned.length,
   previousPlan:v.run&&v.run.edition!==9?(v.run.edition||6):null,cleared:v.run?.cleared}
  loaded={v,backup:older?raw:null};go('replace',true)
 }catch{
  if(!current())return
  loaded=null;g.preview=null
  notify('Версия файла неизвестна или данные повреждены. Текущий профиль сохранён.',4800);field.value=''
 }
}
onkeydown=e=>{
 if(learning.open||document.querySelector('dialog[open]'))return
 if(bench?.key(e))return
 const {code}=e
 if(e.metaKey||e.ctrlKey||e.altKey)return
 if(!e.repeat)bus.unlock()
 if(g.bind&&!e.repeat){
   e.preventDefault()
   if(code==='Escape')return back()
   if(!/^[a-zA-Z0-9]{1,24}$/.test(code))return
   rebind(g.v.settings,g.bind,code);g.bind=null;store();render();return
 }
 if(code===chartCode(g.v.settings)&&!e.repeat&&g.sim?.world&&['battle','survey'].includes(g.page)){e.preventDefault();return g.page==='battle'?go('survey',true):back()}
 if(code==='Escape'&&!e.repeat){e.preventDefault();return back()}
 const byKey=(code==='Enter'||code==='NumpadEnter')
 if(!e.repeat&&byKey&&(e.target===document.body||e.target.id==='seed')){
  const primary=({home:g.v.run?'resume':'new',practice:'rehearse',new:'start',hangar:'new',lab:'start',paints:'applyPaint',map:'enter',pause:'resumeBattle'})[g.page]
  if(primary){
   e.preventDefault()
   return main.querySelector('[data-a="'+primary+'"]:not(:disabled)')?.click()
  }
 }
 if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return
 if(!e.repeat&&(code==='ArrowUp'||code==='ArrowDown')){
  const dir=code==='ArrowUp'?-1:1
  if(g.page==='home'||g.page==='pause'){
   const items=[...main.querySelectorAll((g.page==='home'?'nav':'.pauseNav')+' button:not(:disabled)')]
   e.preventDefault()
   const j=items.indexOf(e.target)
   return items[j<0?(dir<0?items.length-1:0):(j+dir+items.length)%items.length]?.focus()
  }
  if(g.page==='practice'){
   e.preventDefault();return command('lesson:'+lessons[(lessons.indexOf(c.lesson)+dir+lessons.length)%lessons.length])
  }
  if(g.page==='paints'){
   const j=coatings.indexOf(coating(c.paint))
   e.preventDefault();return command('paint:'+coatings[(j+dir+coatings.length)%coatings.length].id)
  }
  if(['new','lab','hangar'].includes(g.page)){
   const list=roster(g.v,g.page==='lab'),j=list.findIndex(r=>r.id===c.role)
   e.preventDefault();return command('role:'+list[(j+dir+list.length)%list.length].id)
  }
 }
 if(!e.repeat&&g.page==='reward'&&/^Digit[1-3]$/.test(code)){
  const id=g.r.offers[Number(code.at(-1))-1]
  if(id){e.preventDefault();return command('take:'+id)}
 }
 if(!e.repeat&&g.page==='map'&&(code==='ArrowUp'||code==='ArrowDown')){
  const a=options(g.r),j=Math.max(0,a.findIndex(n=>n.id===c.node))
  e.preventDefault();return command('node:'+a[(j+(code==='ArrowUp'?-1:1)+a.length)%a.length].id)
 }
 if(code===g.v.settings.keys.journal&&!e.repeat&&g.r){
  if(g.page==='journal')return back()
  if(['battle','map','shop','forge','reward','pause'].includes(g.page))return go('journal',true)
 }
 if(g.page!=='battle')return
 e.preventDefault()
 if(e.repeat&&!held.has(code))return
 if(!held.has(code)&&pressCode(g.v.settings.keys,pending,code))downSight=null
 held.add(code)
}
onkeyup=e=>held.delete(e.code)
const skipInput=e=>learning.open||!!document.querySelector("dialog[open]")||bench&&(bench.frozen||e.target.closest?.('#workbench'))
function triggerPointer(button){
 const code='M'+button
 if(held.has(code))return
 held.add(code)
 if(pressCode(g.v.settings.keys,pending,code))downSight=mouse
}
onpointermove=e=>{
 if(skipInput(e)||g.page!=='battle')return
 mouse=[e.clientX/innerWidth,e.clientY/innerHeight]
 // Chorded mouse buttons send pointermove for intermediate presses and
 // releases. Only an actual button edge may start a shot after a blur.
 if(e.pointerType==='mouse'){
  if(!(e.buttons&1))held.delete('M0')
  if(!(e.buttons&2))held.delete('M2')
  if(e.button===0&&e.buttons&1||e.button===2&&e.buttons&2)triggerPointer(e.button)
 }
}
onpointerdown=e=>{
 if(skipInput(e))return
 bus.unlock()
 if(g.page==='battle'){
  mouse=[e.clientX/innerWidth,e.clientY/innerHeight]
  triggerPointer(e.button)
 }
}
onpointerup=e=>{
 held.delete('M'+e.button)
 if(e.pointerType==='mouse'&&!e.buttons){held.delete('M0');held.delete('M2')}
}
onpointercancel=()=>release()
oncontextmenu=e=>{if(g.page==='battle')e.preventDefault()}
// Three restores its GL resources first. Keep the same room and checkpoint,
// but require an explicit resume after an interruption in combat.
stage.canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault()
 graphicsLost=true
 $('#displayAlert').hidden=false
 stage.dropPrimer()
 release()
 if(bench)bench.blur()
 else if(g.page==='battle')go('pause',true)
 else if(g.page==='pause')main.querySelector('[data-a=resumeBattle]').disabled=true
})
stage.canvas.addEventListener('webglcontextrestored',()=>{
 graphicsLost=false
 $('#displayAlert').hidden=true
 release()
 if(bench)bench.blur()
 size()
 if(g.page==='pause'){
  main.querySelector('[data-a=resumeBattle]').disabled=false
  notify(displayRestored,2800)
 }
})
onresize=size
onblur=()=>{release();if(bench){bench.blur();return}if(g.page==='battle')go('pause',true)}
document.onvisibilitychange=()=>{if(document.hidden)onblur()}
function input(){
 const k=g.v.settings.keys,down=id=>held.has(k[id])||pending.has(k[id]),tap=id=>pending.has(k[id])
 const x=+down('right')-down('left'),z=+down('down')-down('up'),a=g.v.settings
 const i={x:x*Math.cos(yaw)+z*Math.sin(yaw),z:z*Math.cos(yaw)-x*Math.sin(yaw),aim:mouse&&stage.aim(...(downSight||mouse)),auto:a.auto,fire:down('fire')||held.has('M0')||pending.has('M0')||(a.hold&&!g.sim?.run?.practice),alt:down('alt')||held.has('M2')||pending.has('M2'),dash:tap('dash'),skill:tap('skill'),res:tap('res'),use:down('use'),
  pointerTap:!!downSight,tapFire:tap('fire')||pending.has('M0'),tapAlt:tap('alt')||pending.has('M2'),tapUse:tap('use'),reload:pending.has(reloadCode(a))}
 downSight=null;pending.clear();return i
}
const learning=teach(g,stage,store,release,bus)
const quietMotion=matchMedia('(prefers-reduced-motion: reduce)')
let paintTime=0,paintPeriod=0
function frame(t){
 const dt=Math.max(.001,Math.min(.083,(t-last)/1000));last=t;now+=dt
 if(!graphicsLost&&!bench)learning.update(t)
 if(learning.open||graphicsLost||g.page==='battle'&&document.querySelector('dialog[open]')){lag=0;requestAnimationFrame(frame);return}
 if(g.page==='battle'){
  if(bench?.frozen){lag=0;requestAnimationFrame(frame);return}
  if(bench?.busy)bench.before()
  lag+=dt
  while(lag>=1/60&&!g.sim.done&&!g.sim.vault&&!bench?.frozen){
    if(bench?.busy)bench.drive(input,tick);else if(g.sim.lesson)rehearse(g.sim,input());else if(g.sim.run.trySuit)fitStep(g.sim,input());else tick(g.sim,input())
    lag-=1/60
  }
  if(!bench?.busy&&(g.sim.done||g.sim.vault))transition()
  else{
    const firstFrame=!g.sim.viewReady;g.sim.viewReady=true
    const fps=g.v.settings.fpsLimit||0
    const interval=fps?1000/fps:0
    if(firstFrame||!fps||t-paintTime>=interval-1.6||paintPeriod!==interval||bench?.busy){
     const delta=firstFrame||!fps?dt:Math.min(.1,(t-paintTime)/1000)
     paintTime=t;paintPeriod=interval
     stage.draw(g.sim,delta,g.v.settings);refresh(g,stage)
    }
    if(bench?.busy)bench.after()
    if(firstFrame)last=performance.now()
   }
 }else if(g.page==='home')orbit(stage,now,g.v.settings.reduce||quietMotion.matches)
 else if(g.page==='codex'&&c.tab===3)displayRecord(stage,g,now)
 else if(document.body.classList.contains('suit'))showcase(stage,{...c,pose:g.page==='paints'?0:c.pose,paint:g.page==='paints'?c.paint:g.v.paint,mob:g.page==='codex'?allMobs[c.mob].id:null,mods:g.page==='lab'?c.mods:[]},dt,now,g.v.settings)
 requestAnimationFrame(frame)
}
preheat()
size();go(location.search==='?lab'?'lab':'home')
if(location.search==='?scout')command('scout')
if(storage.warning)notify(storage.warning,8000)
if(development){
 const {attach}=await import('./developer.js')
 bench=attach({g,stage,openRoom,release,notify,bus})
}
requestAnimationFrame(frame)
// Non-persistent instrumentation for isolated local browser tests.
if(location.search==='?qa'||development&&new URLSearchParams(location.search).has('qa'))window.qa={g,stage,command,tick,transition,go,bus,input,render,bench}


// Keep the initial image until the first composited game frame.
requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById('wake9')?.remove()))
