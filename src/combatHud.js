import {beginLabels,placeHit,orderTop} from './impactLayout.js'
import {intent,mutations,dangerKind} from './intents.js'
import {answer,vigils,phaseName} from './vigil.js'
import {trials,formations} from '../data/threats.js'
import {trialOrder} from './threatsBoss.js'
import {keyText,reloadCode} from './controls.js'
import {signature} from '../data/circuits.js'
import {bosses} from '../data/beasts.js'
import {ico} from './icons.js'
import {dist} from './room.js'
const at=id=>document.getElementById(id)
const text=(id,value)=>{const a=at(id);if(a&&a.textContent!==value)a.textContent=value}
const bar=(id,value)=>{at(id).style.transform='scaleX('+Math.min(1,Math.max(0,value))+')'}
const pad=n=>String(n).padStart(2,'0')
const digits=n=>Math.ceil(n).toString()
export function rounds(s,v){
 const w=s.weapon
 if(!w.cell||s.peaceful)return ''
 return `<div class="magazine" id="magazine"><div class="ammoTrack" style="--cells:${w.cell}"><i id="ammoNow"></i><b></b><em id="timing"></em></div><div class="cellLegend"><kbd>${keyText(reloadCode(v.settings))}</kbd><span id="ammoText"></span><strong id="ammoCount"></strong></div></div>`
}
export function instruments(s){
 const echo=s.run?.node?.trial==='echo'
 const crest=echo?2:s.sector,title=echo?trials.echo.name:bosses[s.sector].name
 return `<div id="sight" aria-hidden="true" hidden>
 <svg viewBox="0 0 74 74" fill="none" stroke="currentColor" stroke-width="2.2">
  <path d="M37 18v10m0 18v10M18 37h10m18 0h10"/><circle cx="37" cy="37" r="2" fill="currentColor" stroke="none"/>
  <path id="hitMark" d="M25 25l6 6m12 12 6 6M25 49l6-6m12-12 6-6"/>
  <g id="reloadSight" stroke-width="5">
   <path d="M9 37a28 28 0 0 0 56 0" stroke="#04171e"/>
   <path d="M9 37a28 28 0 0 0 56 0" pathLength="100" stroke="#a9ffe1" stroke-dasharray="0 42 28 30"/>
   <path id="sightNeedle" d="M3 37h12" stroke="#fff4cc" stroke-width="3.5"/>
  </g>
 </svg><b id="recharge"></b></div>
 <div id="combatFeed"><span id="overload" hidden></span><span id="source"></span><span id="impulse"><b></b><em></em></span></div>
 <div id="numbers">${Array.from({length:10},()=>'<i hidden></i>').join('')}</div>
 <div id="chief" hidden><div class="crest">${ico('boss'+crest,38)}</div><div class="chiefMeta"><small>${title}</small><b id="chiefStage"></b></div>
 <div class="chiefBar"><i id="chiefHp"></i></div><div class="order" id="order"></div></div>
 <div id="intro"><div class="introEmblem">${ico('boss'+crest,40)}</div><small id="introStation"></small><b id="introName"></b><span id="introDesc"></span></div>
 <div id="eliteNote"></div><div id="threat"></div><div id="low"></div>`
}
// Manual input stays under the cursor, even when the 3D ray is over a railing.
function sight(g,stage){
 const {sim:s,v,pointer:m}=g,a=v.settings
 const el=at('sight'),p=s.aim
 el.hidden=!p||!!s.p.death
 if(el.hidden)return
 const manual=m&&!a.auto
 const loc=manual?null:stage.screen(p.x,p.z,p.r?Math.min(1.24,p.r*1.35):.04)
 const scale=Math.min(innerWidth/1440,innerHeight/810)
 const x=((manual?m[0]:loc.x)-.5)*innerWidth/scale,y=((manual?m[1]:loc.y)-.5)*innerHeight/scale
 el.style.transform=`translate(${x}px,${y}px)`
 const mark=at('hitMark'),last=s.lastMark
 mark.style.opacity=last&&!a.reduce?Math.max(0,1-(s.t-last.at)*5.8):0
 mark.style.color=last?.crit?'#ffcb56':'#99fff5'
 const k=s.kit,progress=k.loading?1-k.loading/s.weapon.reload:0
 el.className=k.loading&&!k.attempt&&progress<=.7?(progress>=.42?'charging align':'charging'):k.boost?'focused':''
 if(k.loading){
   at('sightNeedle').setAttribute('transform',`rotate(${-180*progress} 37 37)`)
   text('recharge',keyText(reloadCode(a)))
 }
}
function ammo(s){
 const m=at('magazine')
 if(!m)return
 const {kit:k,weapon:w}=s,p=k.loading?1-k.loading/w.reload:0
 const hot=w.id==='plasma'
 m.className='magazine'+(k.loading?' releasing':'')+(k.attempt?' attempted':'')+(hot?' hot':'')+(k.boost?' boosted':'')
 bar('ammoNow',p||(hot?k.used/w.cell:1-k.used/w.cell))
 at('timing').style.left=p*100+'%'
 text('ammoText',k.loading?k.attempt||p>.7?hot?'Охлаждение':'Перезарядка':'Сброс в светлой зоне':k.boost?(hot?'ПКМ · жар '+Math.round((k.reserve||0)*100)+'%':w.id==='scatter'?'Узко · +35%':'Пробой · +35%'):hot?k.used/w.cell>.66?'ПКМ · сброс жара':'Охладить':'Перезарядка')
 text('ammoCount',k.loading?k.loading.toFixed(1)+' с':hot?digits(k.used/w.cell*100)+'%':pad(w.cell-k.used)+' / '+w.cell)
}
// The straight front fan has no walkable gap when adjacent lanes are
// closer than the combined diameter. Recommend the edge or the dodge
// during the wind-up, before the first projectile has even spawned.
export function fanAdvice(p,b){
 if(b.action!=='gun'||!b.wind||!b.salvo?.length)return ''
 const f=b.salvo[0],distance=dist(p,b)
 if(f.count<2||distance*Math.sin(Math.abs(f.gap)*.5)>=(p.r+f.r))return ''
 const direction=Math.atan2(p.x-b.x,p.z-b.z)-f.a
 const edge=Math.abs(f.gap)*.5*(f.count-1)+Math.asin(Math.min(1,(p.r+f.r)/(distance||1)))
 if(Math.abs(Math.atan2(Math.sin(direction),Math.cos(direction)))>edge)return 'Залп   /   Вне веера'
 return p.dashCd<=b.wind?'Залп в упор   /   Рывок за спину':'Залп в упор   /   Уйдите за край'
}
function orders(s,b){
 const t=s.t,c=at('chief'),show=!!b&&!b.death&&t>=2.6
 c.hidden=!show
 if(show){
   text('chiefStage',s.guardHall?'ФАЗА '+pad(b.phase)+' · '+phaseName(s,b):'ФАЗА '+pad(b.phase)+' / 03')
   bar('chiefHp',b.hp/b.max)
   const a=intent[b.action]
   const mode=b.wind?'warning':b.weak||b.crack>t?'vulnerable':''
   if(c.className!==mode)c.className=mode
   if(Number(c.dataset.phase)!==b.phase)c.dataset.phase=b.phase
   const first=b.type==='sentinel'&&b.action==='beam'
   const active=s.warns.find(q=>q.owner===b&&q.time>0)
   const response=b.trial?trialOrder(s,b):''
   let order=''
   const riposte=s.guardHall?answer(s,b):''
   if(riposte)order=riposte
   else if(b.wind&&a)order=fanAdvice(s.p,b)||a[0]+'   /   '+(first?'Рывок через луч откроет ядро':a[1])
   else if(active&&b.action==='presses')order='Вторая вспышка   /   К центральной линии'
   else if(s.guardHall&&b.action==='presses'&&b.open7&&!b.wind)order='Тиски   /   Вернитесь к оси'
   else if(b.crack>t)order='Трещина   /   ПКМ  ·  '+(b.crack-t).toFixed(1)+' с'
   else if(response)order=response
   else if(b.weak)order='Уязвимость   ×1,6   /   '+b.weak.toFixed(1)+' с'
   else if(b.phaseTime&&b.age-b.phaseTime<2.1)order='Смена фазы'
   text('order',order)
 }
 const intro=s.kind==='boss'&&!s.complete&&!s.p.death&&t<2.59
 const end=s.climax&&t-s.climax.at<2.7
 const open=!!(intro||end)
 const banner=at('intro');banner.hidden=!open
 if(open){
  const n=s.sector
  banner.className=end?'finalBlow':'';banner.style.bottom=end?'17%':'4.5%'
  const id=s.run?.node?.trial,trial=Object.hasOwn(trials,id)?trials[id]:null
  text('introStation',(end?'КОНТУР СНЯТ':id==='echo'?'ВЫЗОВ':trial?trial.name.toUpperCase():'СТРАЖ')+'   /   '+pad(n+1))
  text('introName',id==='echo'?trials.echo.name:bosses[n].name)
  const after=id==='echo'?'Вызов пройден · вернитесь к шлюзу':n===4?'Путь к ядру открыт':'Идите к шлюзу за реликвией'
  text('introDesc',end?after:trial?.short||s.guardHall&&n!==0&&vigils[n][1]||['Рывок в момент удара лучом открывает реактор','Войдите между лепестками после разрыва','Бейте, когда космонавт приземлится','Следите за разломами под ногами','Не возвращайтесь на свои следы'][n])
  banner.style.opacity=Math.min(1,Math.max(0,(end?2.7-t+s.climax.at:2.59-t)*3.1))
 }
 const custom=s.run?.node?.mutation&&s.enemies.find(e=>e.mutation&&!e.death&&!e.watch&&dist(e,s.p)<13)
 const elite=custom||s.enemies.find(e=>e.elite&&e.variant&&!e.death&&!e.watch&&dist(e,s.p)<10)
 const mut=mutations[elite?.variant]
 const pair=s.run?.node?.formation&&s.enemies.find(e=>e.formation&&!e.death&&!e.watch&&e.rank===0)
 const unit=formations[pair?.formation]
 let note=''
 // A current cast outranks the general description of a mutation.
 if(unit&&dist(pair,s.p)<13&&s.enemies.some(e=>e.squad===pair.squad&&!e.death&&e.rank===1&&!e.watch)){
  if(pair.guarding)note='Конвой   /   ПКМ по источнику нити'
  else if(pair.formation==='pack'&&s.enemies.some(e=>e.decoy?.end>s.t))note='Загон   /   Уйдите с метки'
  else if(pair.age<2.8)note=unit.name+'   /   '+unit.short
 }
 if(custom&&mut&&(custom.augment||!note)){
  let instruction=mut[1]
  if(custom.augment==='prism')instruction=s.warns.some(q=>q.owner===custom&&q.kind==='ring')?'Внутрь кольца или ПКМ':'Между лучами или ПКМ'
  if(custom.augment==='drift')instruction=custom.landing?'Ударьте у тройной метки':'Выйдите из круга'
  if(custom.augment==='relay')instruction=custom.arcMate?'Сбейте нить ударом ПКМ':'Внутрь кольца'
  note=mut[0]+'   /   '+instruction
 }else if(mut&&!note)note=elite.name+'   /   '+mut[0]+' · '+mut[1]
 if(!note&&s.enemies.some(e=>e.source7&&!e.death&&e.protected))note='Покров   /   Оглушите источник золотой нити'
 const info=s.localOrder
 if(!note&&info&&info.until>t&&s.world?.complex?.current?.id===info.place&&!s.complete&&!s.mission)note=info.title+'   /   '+info.call
 text('eliteNote',note)
}
function numbers(s,stage,a){
 const pool=at('numbers').children
 const scale=Math.min(innerWidth/1440,innerHeight/810),width=innerWidth/scale,height=innerHeight/scale
 const boss=!at('chief').hidden,note=!!at('eliteNote').textContent
 if(note){
  const y=orderTop(stage.barAnchors,width,height,boss,s.orderTop7)
  if(s.orderTop7!==y||!at('eliteNote').style.top)at('eliteNote').style.top=y+'px'
  s.orderTop7=y
 }else s.orderTop7=null
 beginLabels(stage.barAnchors,width,height,s.popups.length?stage.screen(s.p.x,s.p.z,1.52):null)
 let k=0
 // Critical hits claim space first, then other direct impacts, then fields and drones.
 if(a.numbers!==false&&!s.p.death)for(let rank=0;rank<3;rank++)for(const h of s.popups){
  if((h.crit?0:h.primary?1:2)!==rank)continue
  const age=s.t-h.start
  if(k>=pool.length||h.amount<1)continue
  const p=stage.screen(h.x,h.z,h.height)
  if(p.x<.025||p.x>.975||p.y<.068||p.y>.93)continue
  const v=(h.crit?'Крит ':'')+digits(h.amount)
  const x0=(p.x-.5)*width+(h.primary?0:27)
  const y0=(p.y-.5)*height-(a.reduce?9:age*52)+(h.primary?0:12)
  const slot=placeHit(h,x0,y0,width,height,v.length,boss,!!s.world,note,s.orderTop7)
  if(!slot)continue
  const n=pool[k++],d=Math.min(age*6,1)
  n.hidden=false
  if(n.textContent!==v)n.textContent=v
  const x=slot[0],y=slot[1]
  n.className=h.crit?'critical':h.primary?'direct':'secondary'
  n.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%) scale(${a.reduce?1:1+(.96-d)*.27})`
  n.style.opacity=Math.min(1,Math.max(0,(h.until-s.t)*4.7))
 }
 for(;k<pool.length;k++)if(!pool[k].hidden)pool[k].hidden=true
}
export function combatUpdate(g,stage,boss){
 const {sim:s,v}=g,{p,t,cue:q,incoming:hit}=s
 const a=v.settings
 sight(g,stage);ammo(s);orders(s,boss);numbers(s,stage,a)
 const fault=s.level>=7&&s.warns.find(q=>q.owner.fault)
 const label=at('overload')
 label.hidden=!fault
 if(fault)text('overload','Сбой · '+(s.level>=9?'разрыв и кольцо':'разрыв')+'   /   '+fault.time.toFixed(1)+' с')
 const damaged=hit&&(hit.until>t||p.death)
 const src=at('source')
 src.hidden=!damaged
 if(damaged){
   const parts=[hit.name,(dangerKind[hit.kind]||'Удар'),hit.shield?'Щит −'+digits(hit.shield):'',hit.hull?'Броня −'+digits(hit.hull):'']
   text('source',parts.filter(Boolean).join('   ·   '))
   src.className=hit.hull?'pierced':''
 }
 const call=at('impulse')
 const show=q&&q.until>t&&!p.death&&!s.complete&&!s.peaceful
 call.hidden=!show
 if(show){
   const name=q.name,details=name==='Резонанс готов'?keyText(a.keys.res)+' · '+signature[s.role.id][0]:q.details
   if(call.firstChild.textContent!==name)call.firstChild.textContent=name
   if(call.lastChild.textContent!==details)call.lastChild.textContent=details
   call.style.color=q.color
 }
 const flash=!s.peaceful&&!s.complete&&p.hp/s.max<.31&&!p.death
 at('game').classList.toggle('lowHealth',flash)
 const arrow=at('threat')
 arrow.hidden=!damaged||hit?.a==null||p.death>0
 if(!arrow.hidden){
  const point=stage.screen(p.x,p.z,.8),origin=stage.screen(p.x+Math.sin(hit.a),p.z+Math.cos(hit.a),.8)
  const scale=Math.min(innerWidth/1440,innerHeight/810)
  const u=Math.atan2((origin.y-point.y)*innerHeight,(origin.x-point.x)*innerWidth)
  const x=(point.x-.5)*innerWidth/scale,y=(point.y-.5)*innerHeight/scale
  arrow.style.transform=`translate(${x}px,${y}px) rotate(${u}rad) translate(78px,-21px)`
  arrow.className=hit.hull?'pierced':''
  arrow.style.opacity=Math.min(1,(hit.until-t)*1.31)
 }
 return show?q.name:''
}
