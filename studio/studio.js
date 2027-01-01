import {groups,indexOf,line} from './registry.js'
import {options,normalize} from './options.js'
import {Viewport} from './viewport.js'
import {focus} from './field.js'
import {ico} from '../src/icons.js'

const $=id=>document.getElementById(id)
const canvas=$('plate')
const c={
 seed:'ЭОС-7',point:'start',level:0,wing:false,room:'roam',region:'0',
 pack:false,paint:'base',base:true,clip:'idle',active:true,
 phase:1,elite:false,variant:1,action:'',weapon:'blade',
 spin:false,light:'studio',material:'real',bg:'graph',zoom:100,
 reduced:matchMedia('(prefers-reduced-motion: reduce)').matches
}
const symbol=d=>`<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="currentColor"><path d="${d}"/></svg>`
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
let view,group,item,kind,dirty=true,playing=!c.reduced,clock=0,stamp=0,drag,loadingUntil=0
let holdBg='graph'
const staticKind=()=>['parts','arms','signs'].includes(kind)
const freeze=()=>{dirty=true}
const hash=()=>{
 const [key,search]=location.hash.slice(1).split('?')
 const [section,id]=key.split('/')
 const query=new URLSearchParams(search)
 if(section==='decks'){
   c.seed=query.get('seed')?.trim().slice(0,64)||c.seed
   c.room=query.get('room')||'roam';c.point=query.get('point')||'start'
   c.wing=query.get('wing')==='1'
   c.level=clamp(parseInt(query.get('level'),10)||0,0,10)
 }
 const row=groups.find(q=>q.id===section)||groups[0]
 select(row,row.items.find(q=>q.id===id)||row.items[0],true)
}
// Rapid keyboard browsing must not exhaust the browser's history budget.
// Render each selection now, but coalesce consecutive URL writes. Manual
// navigation always has priority over a pending address.
let pendingAddress=0,previousWrite=-Infinity
function updateAddress(){
 clearTimeout(pendingAddress)
 const query=kind==='decks'?'?'+new URLSearchParams({seed:c.seed,level:c.level,room:c.room,point:c.point,wing:+c.wing}):''
 const link='#'+kind+'/'+item.id+query
 const before=location.hash
 if(before===link)return
 const write=()=>{
  if(location.hash!==before)return
  history.replaceState(null,'',link)
  previousWrite=performance.now()
 }
 const delay=previousWrite+85-performance.now()
 if(delay<=0)write()
 else pendingAddress=setTimeout(write,Math.ceil(delay))
}
function populate(){
 const q=$('search').value.toLowerCase().trim()
 const list=group.items.filter(v=>(v.name+' '+v.id).toLowerCase().includes(q))
 $('found').textContent=list.length+' / '+group.items.length
 $('shelfName').textContent=group.name
 $('shelf').innerHTML=list.map(v=>line(group,v,v===item)).join('')||'<p class="empty">Совпадений нет</p>'
 const shelf=$('shelf'),selected=shelf.querySelector('[aria-pressed=true]')
 if(selected){
  const outer=shelf.getBoundingClientRect(),box=selected.getBoundingClientRect()
  if(box.top<outer.top)shelf.scrollTop+=box.top-outer.top
  if(box.bottom>outer.bottom)shelf.scrollTop+=box.bottom-outer.bottom
 }
}
function select(row,entry,fromHash=false){
 const changed=group!==row
 kind=row.id;group=row;item=entry
 if(changed){
  $('search').value='';$('shelf').scrollTop=0
  for(const tab of $('tabs').children)tab.setAttribute('aria-pressed',String(tab.dataset.group===kind))
  c.clip='idle';c.elite=false;c.phase=1;c.action='';c.spin=false
  if(!fromHash&&kind==='decks'){c.point='start';c.room='roam'}
  $('tempo').value='1'
 }
 c.weapon=item.weapon||'blade'
 if(kind==='fx')$('tempo').value=item.kind?'.5':'1'
 clock=0
 if(changed||fromHash){
   populate()
 }else{
   for(const node of $('shelf').children)node.setAttribute('aria-pressed',String(node.dataset.item===item.id))
 }
 $('tools').scrollTop=0
 $('name').textContent=item.name
 $('caption').textContent=item.desc||''
 $('frame').classList.toggle('field',kind==='decks'||kind==='fx')
 $('frame').classList.toggle('static',staticKind())
 $('spin').checked=c.spin
 origin()
 apply(true)
}
function origin(){
 c.zoom=kind==='fx'?154:kind==='decks'?120:100
 c.yaw={arms:0,signs:0,crew:['blade','twins','hammer'].includes(item.weapon)?-25:26,parts:-9,decks:23.49,fx:22,beasts:31,boss:25}[kind]
 c.tilt={arms:5,signs:0,parts:9,decks:41,fx:39,crew:9,beasts:17,boss:16}[kind]
 $('zoom').value=String(c.zoom)
 freeze()
}
function transport(){
 const active=staticKind()?c.spin:playing
 $('run').innerHTML=symbol(active?'M5 4h5v16H5zm9 0h5v16h-5z':'M6 3l15 9L6 21z')
 $('run').title=staticKind()?active?'Остановить вращение':'Повернуть модель':active?'Пауза':'Воспроизвести'
 $('run').setAttribute('aria-label',$('run').title)
 $('frameSlide').setAttribute('aria-label',staticKind()?'Поворот':'Кадр анимации')
 $('frameSlide').max=staticKind()?360:480
 $('step').setAttribute('aria-label',staticKind()?'На один градус':'Один такт')
 $('step').title=$('step').getAttribute('aria-label')
 $('spin').checked=c.spin
}
function apply(load=false){
 const prev=document.activeElement?.id,offset=$('tools').scrollTop
 normalize(kind,item,c)
 if(load){
  view.load(kind,item,c)
  // Cold texture uploads can finish after the first paused exposure.
  loadingUntil=view.field?performance.now()+820:0
 }
 const info=view.field?.title||item.group||item.tag||''
 $('slug').textContent=group.name+'  /  '+indexOf(group.items,item)+(info?'  ·  '+info:'')
 $('details').innerHTML=options(kind,item,c,view.field)
 $('frame').dataset.bg=view.field?'night':c.bg
 $('reduced').closest('label').hidden=staticKind()
 if(prev&&$(prev)&&$('details').contains($(prev)))$(prev).focus({preventScroll:true})
 $('tools').scrollTop=offset
 transport();updateAddress();freeze()
}
function update(key,value){
 let load=['pack','paint','weapon','level','room','region','wing','active'].includes(key)
 if(key==='example'||key==='seed'){
   const seed=value.trim().slice(0,64)
   if(!seed){$('seed').focus();return}
   c.seed=seed;load=true
   if(key==='example')c.room='roam'
 }else{
  if(key==='material'){
   if(value==='form'&&c.material!=='form'){holdBg=c.bg;c.bg='white'}
   if(value!=='form'&&c.material==='form')c.bg=holdBg
  }
  c[key]=typeof c[key]==='number'?Number(value):value
 }
 if(['clip','phase','action','variant','weapon','region'].includes(key))clock=0
 if(['phase','elite','variant'].includes(key))load=true
 if(['room','example','seed','level'].includes(key))c.point='start'
 if(key==='point')focus(view.field,c)
 if(key==='wing')c.point=value?'echo':'start'
 apply(load)
}
function stampView(){
 const yaw=Math.round(c.yaw%360+360)%360,t=Math.floor(clock)
 $('angle').textContent=yaw+'°  /  '+Math.round(c.tilt)+'°'
 $('scale').textContent=c.zoom+' %'
 $('frameSlide').value=staticKind()?yaw:t
 $('time').textContent=staticKind()?yaw+'°':(t/60).toFixed(2).replace('.',',')+' с'
 const {triangles,calls}=view.gl.info.render
 $('stats').textContent=canvas.width+' × '+canvas.height+'   /   '+triangles.toLocaleString('ru-RU')+' тр.   /   '+calls+' выз.'
}
function paint(){
 view.draw(c,Math.floor(clock));stampView();dirty=false
}
function next(now){
 const dt=stamp?clamp((now-stamp)/1000,0,.1):0
 stamp=now
 if(!document.hidden){
   const speed=Number($('tempo').value)
   if(c.spin&&!drag){c.yaw=(c.yaw+dt*35*speed)%360;dirty=true}
   if(playing&&!staticKind()){
    const last=Math.floor(clock)
    clock=(clock+dt*60*speed)%481
    if(Math.floor(clock)!==last)dirty=true
   }
   if(dirty||now<loadingUntil)paint()
 }
 requestAnimationFrame(next)
}
function toggle(){
 if(staticKind())c.spin=!c.spin
 else playing=!playing
 transport()
}
function seek(value){
 if(staticKind()){c.spin=false;c.yaw=value}
 else{playing=false;clock=value}
 transport();freeze()
}
function zoom(value){
 c.zoom=clamp(Math.round(value),45,270)
 $('zoom').value=c.zoom
 freeze()
}
function turn(dx,dy){
 c.yaw=(c.yaw+dx)%360
 c.tilt=clamp(c.tilt+dy,view.field?16:-86,86)
 freeze()
}
function wide(){
 const open=document.body.classList.toggle('expanded')
 $('wide').title=open?'Свернуть сцену':'Развернуть сцену'
 $('wide').setAttribute('aria-label',$('wide').title)
 for(const node of document.querySelectorAll('header,nav,aside,footer'))node.inert=open
 canvas.focus({preventScroll:true})
}
function image(){
 paint()
 const a=document.createElement('a')
 a.download='VOIDWAKE-'+kind+'-'+item.id+'-'+Math.floor(clock)+'.png'
 a.href=canvas.toDataURL('image/png')
 a.click()
}
function wire(){
 $('tabs').innerHTML=groups.map(v=>`<button data-group="${v.id}">${v.name} <b>${v.items.length}</b></button>`).join('')
 $('tabs').onclick=e=>{
  const row=groups.find(v=>v.id===e.target.closest('button')?.dataset.group)
  if(row&&row!==group)select(row,row.items[0])
 }
 $('search').oninput=populate
 $('shelf').onclick=e=>{
  const q=group.items.find(v=>v.id===e.target.closest('button')?.dataset.item)
  if(q)select(group,q)
 }
 $('details').onchange=e=>{
  const el=e.target
  if(el.dataset.opt)update(el.dataset.opt,el.type==='checkbox'?el.checked:el.value)
 }
 $('details').onclick=e=>{
  const el=e.target.closest('button')
  if(el?.id==='generate')update('seed',$('seed').value)
  if(el?.dataset.opt)update(el.dataset.opt,el.value)
 }
 $('details').onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='seed')update('seed',e.target.value)}
 $('wide').innerHTML=ico('enlarge',18)
 $('step').innerHTML=symbol('M3 4l13 8L3 20zm14 0h3v16h-3z')
 $('run').onclick=toggle
 $('step').onclick=()=>seek(staticKind()?c.yaw+1:(Math.floor(clock)+1)%481)
 $('frameSlide').oninput=e=>seek(+e.target.value)
 $('zoom').oninput=e=>zoom(+e.target.value)
 $('spin').onchange=e=>{c.spin=e.target.checked;transport()}
 $('reduced').checked=c.reduced
 $('reduced').onchange=e=>{c.reduced=e.target.checked;freeze()}
 $('plus').onclick=()=>zoom(c.zoom+10)
 $('minus').onclick=()=>zoom(c.zoom-10)
 $('origin').onclick=origin;$('wide').onclick=wide
 $('capture').onclick=image
 canvas.onpointerdown=e=>{
  if(e.button!==0||drag)return
  drag=e;canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
   if(drag?.pointerId!==e.pointerId)return
   turn((drag.clientX-e.clientX)*.53,(e.clientY-drag.clientY)*.38)
   drag=e
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
 canvas.onwheel=e=>{e.preventDefault();zoom(c.zoom*Math.exp(-clamp(e.deltaY,-128,128)*.0019))}
 addEventListener('keydown',e=>{
   if(e.key==='Escape'&&document.body.classList.contains('expanded'))return wide()
   if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('button,input,select,a'))return
   const keys={ArrowUp:()=>turn(0,5),ArrowDown:()=>turn(0,-5),ArrowLeft:()=>turn(-8,0),ArrowRight:()=>turn(8,0),
    ' ':toggle,'+':()=>zoom(c.zoom+10),'=':()=>zoom(c.zoom+10),'-':()=>zoom(c.zoom-10),'0':origin}
   if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]()}
 })
 addEventListener('hashchange',hash)
 addEventListener('visibilitychange',()=>{stamp=0;freeze()})
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();message('Графический контекст приостановлен. Ждём восстановления.')})
 canvas.addEventListener('webglcontextrestored',()=>{$('error').hidden=true;view.resize();apply(true)})
}
function message(text){$('error').hidden=false;$('error').textContent=text}
try{
 view=new Viewport(canvas,freeze)
 wire();hash();next(performance.now())
}catch(e){
 message('Сцена недоступна. Проверьте WebGL 2 и запуск через «Играть.command».')
 console.error(e)
}
