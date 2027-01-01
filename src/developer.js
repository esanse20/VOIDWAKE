import {roles,weapons,by,modules} from '../data/gear.js'
import {beasts,bosses,forms} from '../data/beasts.js'
import {types,sectors,missions} from '../data/world.js'
import {circuits,linked} from '../data/circuits.js'
import {contracts,anomalies} from '../data/perks.js'
import {graph} from './map.js'
import {clean} from './components.js'
import {tasks,kinds,normalize,defaults,scenario,deploy,beginRecord,record,playback,trace,frameLimit} from './labScenario.js'
import {instruments} from './labPerf.js'
import {pilot} from '../tests/pilot.js'

const options=(all,id)=>all.map(([v,t])=>`<option value="${clean(v)}" ${v===id?'selected':''}>${clean(t)}</option>`).join('')
const select=(key,label,list,id)=>`<label>${label}<select name="${key}">${options(list,id)}</select></label>`
const checkbox=(k,t,on)=>`<label class="devCheck"><input type="checkbox" name="${k}" ${on?'checked':''}>${t}</label>`
const named=list=>list.map(x=>[x.id,x.name])
const values=db=>[['','Нет'],...Object.entries(db).map(([v,[n]])=>[v,n])]
const button=(id,t,c='')=>`<button type="button" class="${c}" data-lab="${id}">${t}</button>`
const title=id=>types[id]?.[0]||'Потайной архив'

const chooseCases=c=>[['','Свой отсек'],...graph(c.seed,c.sector,c.level).flat().map(x=>[x.id,'Шаг '+(x.depth+1)+' · '+(x.lane+1)+'  /  '+title(x.kind)+'  '+(missions[x.task]||'')])]
function markup(c){
 return `<div class="devTitle"><span>VOIDWAKE   /   РАЗРАБОТКА</span><strong>Стенд боя</strong><small>Временный профиль · сохранения отключены</small></div>
 <div class="devCols"><label>Код маршрута<input name="seed" maxlength="40" type="text" value="${clean(c.seed)}"></label>
 ${select('sector','Сектор',sectors.map(([n],i)=>[i,(i+1)+' · '+n]),c.sector)}
 ${select('depth','Шаг',Array.from({length:8},(_,k)=>[k,k+1]),c.depth)}
 ${select('level','Сложность',Array.from({length:11},(_,k)=>[k,'Уровень '+k]),c.level)}</div>
 ${select('node','Узел на маршруте',chooseCases(c),c.node)}
 <div class="devCols">${select('kind','Тип отсека',kinds.map(id=>[id,title(id)]),c.kind)}${select('task','Задача',(tasks[c.kind]||['']).map(id=>[id,missions[id]||'Терминал']),c.task)}</div>
 ${select('boss','Быстрый старт стража',[['','Выберите стража'],...named(bosses)],c.kind==='boss'?bosses[c.sector].id:'')}
 <div class="devCols">
 ${select('role','Специализация',named(roles),c.role)}${select('weapon','Оружие',named(weapons),c.weapon)}
 ${select('pact','Договор',values(contracts),c.pact)}${select('field','Аномалия',values(anomalies),c.field)}
 ${checkbox('ready','Полный резонанс',c.ready)}${checkbox('tech','Навык усилен',c.tech)}
 ${checkbox('risk','Усиленная охрана',c.risk)}${checkbox('auto','Автопилот',c.auto)}</div>
 <h3>Сборка</h3><div class="devPair">
 ${select('mod','Артефакт',named(modules),modules[0].id)}${button('add','Добавить')}</div>
 <div class="devPair">${select('circuit','Установить связь',named(circuits),circuits[0].id)}${button('pair','Собрать')}</div>
 <div id="devMods"></div><p id="devLinks"></p>
 <h3>Своя группа</h3>
 <div class="devPair">${select('monster','Противник',named(beasts),'hound')}${button('mob','Добавить')}</div>
 <div class="devCols"><label>Количество<input name="count" type="number" value="1" min="1" max="10"></label>${checkbox('elite','Элита',false)}</div>
 <p>Пустая группа оставляет обычные волны. Страж сохраняет свиту. Изменения вступят в силу при новом запуске.</p>
 <div id="devGroup"></div><div class="devPair">${button('empty','Очистить группу')+button('clear','Снять модули')}</div>
 <h3>Повтор</h3><p>Запись хранит исходный сценарий и ввод по шагам. Максимум 36 000 шагов. Ссылку для повтора начальных условий можно взять из адресной строки после запуска.</p>
 <div class="devPair">${button('download','Сохранить JSON')+button('replay','Воспроизвести')}</div>
 <label>Импорт записи<input name="log" type="file" accept=".json,application/json"></label>
 <div class="launchLab">${button('start','Начать заново','devMain')+button('resume','Продолжить')}</div>`
}
export function attach({g,stage,openRoom,release,notify,bus}){
 const params=new URLSearchParams(location.search)
 let c=normalize(defaults),requested=false
 if(params.get('case'))try{c=normalize(JSON.parse(params.get('case')));requested=true}catch{notify('Неверные параметры стенда. Загружен исходный сценарий.')}
 const root=document.createElement('aside')
 root.id='workbench'
 root.innerHTML=`<div class="devBar">${button('toggle','F2 · Стенд')+button('fps','F3 · Кадр')+button('restart','F4 · Повтор')+button('hold','Пауза')}</div>
  <div id="devReading"></div><div id="devState"></div><form id="devForm"></form>`
 document.body.append(root)
 const css=document.createElement('link')
 css.rel='stylesheet';css.href='src/developer.css';document.head.append(css)
 const $=q=>root.querySelector(q),form=$('form'),el=k=>form.elements.namedItem(k)
 const panel=$('#devState'),reading=$('#devReading')
 let run=null,past=null,reader=null,done=false,paused=false,frame=0,lastText='',sample
 function status(t){panel.textContent=t;panel.hidden=!t}
 function drawForm(){
   form.innerHTML=markup(c)
   paint()
 }
 function paint(){
  $('#devMods').innerHTML=c.mods.map(id=>button('remove/'+id,by(modules,id).name+' ×','chip')).join('')
  $('#devLinks').textContent=linked(c).map(t=>t.name).join(' · ')||'Активных связей пока нет.'
  $('#devGroup').innerHTML=c.group.map(([id,elite],i)=>button('drop/'+i,forms[id].name+(elite?' +':'')+' ×','chip')).join('')
  $('[data-lab=resume]').disabled=!run||done
  $('[data-lab=download]').disabled=!(past?.count)
  $('[data-lab=replay]').disabled=!(past?.count)
  $('[data-lab=restart]').disabled=!run
  $('[data-lab=hold]').disabled=!run||done
  $('[data-lab=hold]').textContent=paused?'Продолжить':'Пауза'
 }
 function sync(){
  for(const name of ['seed','node','task','kind','role','weapon','pact','field'])c[name]=el(name).value
  for(const name of ['sector','depth','level'])c[name]=Number(el(name).value)
  for(const name of ['ready','auto','risk','tech'])c[name]=el(name).checked
 }
 function suspend(v){
   stats.reset()
   paused=v;release();bus.pause(v)
   if(paused&&!done&&run)status('Пауза · шаг '+frame)
   else if(!done)status('')
   paint()
 }
 function toggle(on=form.hidden){
   if(!on&&(!run||done))return
   if(on){
    if(!paused)suspend(true)
    if(!reader&&past?.count)past.check=trace(g.sim)
    paint()
   }else suspend(false)
   form.hidden=!on
   root.classList.toggle('editing',on)
 }
 function start(config,source=null){
   const q=normalize(config)
   c=structuredClone(q)
   reader=source?playback(source):null
   run=q
   if(!reader)past=beginRecord(q)
   done=false;frame=0;g.testing=true;delete panel.dataset.matched
   reading.textContent=lastText='';sample=null
   openRoom(scenario(q))
   deploy(g.sim,q)
   drawForm();toggle(false)
   form.scrollTop=0
   const url=new URL(location.href)
   url.searchParams.set('case',JSON.stringify(q))
   history.replaceState(null,'',url)
 }
 function end(reason){
  done=true;paused=true;bus.pause(true);release()
  if(reader){
    const same=reader.check===trace(g.sim)&&frame===reader.total
    status((same?'Повтор совпал':'Расхождение повтора')+' · '+frame+' шагов')
    panel.dataset.matched=String(same)
  }else{
    if(past)past.check=trace(g.sim)
    status(reason+' · '+frame+' шагов · F2 для записи')
  }
  paint()
 }
 function perform(op){
  const [a,k]=op.split('/')
  if(a==='toggle')return toggle()
  if(a==='fps'){reading.hidden=!reading.hidden;return}
  if(a==='restart'){if(run)start(run);return}
  if(a==='hold'){if(!done&&run){if(!form.hidden)return toggle(false);suspend(!paused)}return}
  if(a==='resume')return toggle(false)
  sync()
  if(a==='start')return start(c)
  if(a==='replay'&&past?.check)return start(past.config,past)
  if(a==='download'&&past?.check){
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([JSON.stringify(past)],{type:'application/json'}))
   link.download='VOIDWAKE-replay-'+Date.now()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
   return
  }
  if(a==='add')c.mods.push(el('mod').value)
  if(a==='pair'){
   const pair=by(circuits,el('circuit').value)
   for(const side of [pair.a,pair.b])if(!side.some(id=>id===c.role||id===c.weapon||c.mods.includes(id)))c.mods.push(side.find(id=>by(modules,id)))
  }
  if(a==='remove')c.mods=c.mods.filter(id=>id!==k)
  if(a==='clear')c.mods=[]
  if(a==='drop')c.group.splice(Number(k),1)
  if(a==='mob'){
    if(!tasks[c.kind]){status('Для группы нужен боевой отсек.');return}
    const max=c.kind==='boss'?9:10
    const n=Math.max(1,Math.min(max,Math.floor(+el('count').value)))
    for(let i=0;i<n&&c.group.length<max;i++)c.group.push([el('monster').value,el('elite').checked])
  }
  if(a==='empty')c.group=[]
  c.mods=[...new Set(c.mods)];paint()
 }
 function safe(fn){try{fn()}catch(err){status(err.message)}}
 form.onsubmit=e=>{e.preventDefault();safe(()=>perform('start'))}
 form.onchange=async e=>{
  const k=e.target.name
  if(k==='log'){
   const file=el('log').files?.[0]
   if(!file)return
   try{
    if(file.size>16000000)throw Error('Слишком большая запись.')
    const data=JSON.parse(await file.text())
    playback(data);past=data;start(data.config,data)
   }catch{status('Запись не подходит к этой версии.')}
   return
  }
  safe(()=>{
   sync()
   if(['seed','level','sector','depth','kind','task','boss'].includes(k))c.node=''
   if(k==='boss'&&el(k).value){c.kind='boss';c.sector=by(bosses,el(k).value).sector}
   if(k==='role'){c.weapon=by(roles,c.role).weapon;el('weapon').value=c.weapon}
   if(['seed','sector','level','node','depth','kind','task','boss'].includes(k)){
    c=normalize(c)
    for(const id of ['kind','depth','sector'])el(id).value=c[id]
    el('boss').value=c.kind==='boss'?bosses[c.sector].id:''
    el('task').innerHTML=options((tasks[c.kind]||['']).map(t=>[t,missions[t]||'Терминал']),c.task)
    el('node').innerHTML=options(chooseCases(c),c.node)
    el('risk').checked=c.risk
   }
   paint()
  })
 }
 root.onclick=e=>{
  const b=e.target.closest('button[data-lab]')
  if(b){bus.unlock();safe(()=>perform(b.dataset.lab));b.blur()}
 }
 const stats=instruments(stage,f=>{
  sample=f
  const s=g.sim
  if(!s)return
  const procs=Object.entries(s.stats.links).map(([id,n])=>by(circuits,id).name+' ×'+n)
  const l=`${f.fps} FPS    CPU ${f.cpu} мс    GPU ${f.gpu} мс
${f.draws} выз.    ${Math.round(f.tri/1000)} тыс. треуг.
${f.geo} геом.    ${f.tex} текстур    JS ${f.heap} МБ
${f.units} существ    ${f.bullet} пуль    ${f.fx} эфф.
${f.zone} полей    ${f.warn} угроз    ${stage.renderWidth}×${stage.renderHeight}
Шаг ${frame}    Урон ${Math.round(s.dealt)}    Серия ${s.stats.streak}
${reader?'Повтор':run?.auto?'Автопилот':'Запись'}   ${procs.join('  ·  ')}`
  if(l!==lastText)reading.textContent=lastText=l
 })
 drawForm();status('');toggle(true)
 if(requested)start(c)
 return {
  load:q=>start(q),
  get sample(){return sample},
  get busy(){return !!run},
  get frozen(){return paused||!form.hidden},
  key(e){
    if(['F2','F3','F4'].includes(e.code)){
     e.preventDefault()
     if(!e.repeat)safe(()=>perform({F2:'toggle',F3:'fps',F4:'restart'}[e.code]))
     return true
    }
    if(e.code==='Escape'){
     e.preventDefault()
     if(!e.repeat){if(form.hidden)safe(()=>perform(done?'toggle':'hold'));else toggle(false)}
     return true
    }
    if(!form.hidden||paused||!run||reader)return true
    const k=g.v.settings.keys
    return e.code===k.journal||e.code==='KeyM'
  },
  blur(){if(run&&!done&&!paused)suspend(true)},
  before(){stats.start()},
  after(){stats.end(g.sim)},
  drive(input,tick){
   const s=g.sim
   const i=reader?reader.next():run.auto?pilot(s):input()
   if(!i){end('Пустой шаг');return}
   if(!reader&&!record(past,i)){end('Достигнут предел записи');return}
   tick(s,i);frame++
   if(s.done||s.vault)end(s.done==='death'?'Гибель · '+s.source:s.vault?'Вход в архив':'Отсек завершён')
   else if(reader&&frame>=reader.total||frame>=frameLimit)end('Запись завершена')
  }
 }
}
