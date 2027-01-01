// Lessons own a disposable simulation. They never share the run or a profile.
import {localize,cleared} from './compartments.js'
import {start} from './run.js'
import {trip} from './scout.js'
import {makeEnemy} from './ai.js'
import {tick} from './sim.js'
import {dist} from './room.js'
import {reloadCode,chartCode,keyText} from './controls.js'
export const lessons=['reload','res','dash','link','cache']
export const lessonTitle={reload:'Активная перезарядка',res:'Резонанс',dash:'Точный рывок',link:'Связь «Силок»',cache:'Путь к тайнику'}
export function practiceRun(id){
 if(!lessons.includes(id))throw Error('Неизвестный урок')
 const r=id==='cache'?trip(0,'ЭОС-7'):start('ТРЕНАЖЁР','vanguard','rifle')
 if(!r.roam)r.node={kind:'battle',id:'0-0',task:'clear',depth:0}
 r.practice=id;r.stage='battle'
 if(id==='link')r.mods=['notch','latch']
 return r
}
const site=(s,k)=>s.world.sites.find(q=>q.kind===k)
export function arrange(s){
 const id=s.run.practice
 s.lesson={id,attempts:0}
 s.secret=null
 if(id==='cache'){
  // Keep the actual scanner, locked safe and relay. No transition to the
  // next region or paid shortcuts during a lesson.
  s.items=[];s.run.contour=null
  return
 }
 s.spawns.length=0;s.wave=s.waves
 s.p.x=0;s.p.z=3;localize(s);cleared(s);s.spawns.length=0
 const e=makeEnemy('hound',0,-1.7)
 Object.assign(e,{hp:1e6,max:1e6,speed:0,cd:99,stun:99})
 s.enemies.push(e)
 if(id==='reload')s.kit.used=9
 if(id==='res')s.p.charge=99
}
export function rehearse(s,i={}){
 if(s.done)return
 const {lesson:l,p,kit:k}=s
 if(l.cleared){
  // Let the player see the actual hit, sound cue and effect before debrief.
  tick(s)
  if(s.t>=l.cleared)s.done='lesson'
  return
 }
 if(l.id==='dash'&&!s.warns.length&&s.t>=(l.next||.7)){
  l.attempts++;l.next=s.t+2.9
  s.warn({name:'Учебный импульс'},{kind:'circle',x:p.x,z:p.z,r:4.65,dmg:2,delay:1.55})
  s.sound('warn')
 }
 if(l.id!=='cache'){
  const e=s.enemies[0]
  e.stun=99
  // F and C can be practised without a mouse. A real aim takes priority.
  if(!i.aim)i={...i,aim:e}
 }
 const loading=k.loading>0
 tick(s,i)
 if(s.leaving)s.leaving=0
 const {stats}=s
 let ok=false
 switch(l.id){
  case 'reload':
   if(!loading&&k.loading)l.attempts++
   if(!stats.quick&&loading&&!k.loading)k.used=9
   ok=!!stats.quick
   break
  case 'res':
   if(p.res){
    l.hit??=s.hits
    ok=s.hits>l.hit
   }else if(l.hit!=null){delete l.hit;p.charge=99}
   break
  case 'dash':p.shield=s.shieldMax;ok=s.perfect>0;break
  case 'link':ok=!!stats.links.snare;break
  case 'cache':ok=site(s,'relay').used&&site(s,'cache').used;break
 }
 if(ok)l.cleared=s.t+(l.id==='link'?1.65:1.05)
}
export function lessonHud(s,a){
 const {lesson:l,p,kit:k,t}=s,key=k=>keyText(a.keys[k])
 const title=lessonTitle[l.id],target=s.enemies[0]
 const card=(count,hint,dest)=>({title,count,hint,dest})
 if(l.cleared)return card('Выполнено','Приём освоен')
 if(l.id==='reload'){
  const x=keyText(reloadCode(a))
  return k.loading?card(Math.round(100*p.loading)+'% · цель 42–70%',k.attempt?'Мимо окна · дождитесь сброса':'['+x+'] ещё раз в светлой зоне'):
   card('Сброс заряда','['+x+'] начать · ['+x+'] ещё раз на 42–70%')
 }
 if(l.id==='res')return p.res?card('Осталось '+p.res.toFixed(1)+' с','ЛКМ или '+key('fire')+' · попадите в цель',target):
  s.ready?card('100% · включите','['+key('res')+'] включить резонанс'):card(Math.floor(p.charge)+'% · зарядите','ЛКМ или '+key('fire')+' · попадите в цель',target)
 if(l.id==='dash'){
  const t=s.warns[0]?.time
  return card(t?'Удар через '+t.toFixed(2)+' с':'Новый импульс',t&&t<=.3?'['+key('dash')+'] рывок сейчас!':'['+key('dash')+'] за миг до удара внутри круга')
 }
 if(l.id==='link'){
  const left=(target?.notch||0)-t
  return left>0?card('Окно '+left.toFixed(1)+' с','ПКМ или '+key('alt')+' · в ту же цель',target):card('Компоненты 2 / 2','ЛКМ или '+key('fire')+' · отметьте цель',target)
 }
 const dest=!s.world.scanned&&!site(s,'relay').used?site(s,'beacon'):site(s,'relay').used?site(s,'cache'):site(s,'relay')
 const name={beacon:'Сканер',relay:'Реле',cache:'Тайник'}[dest.kind]
 const d=dist(s.p,dest)
 return card(name+' · '+Math.ceil(d)+' м',d<=1.8?'['+key('use')+'] '+({beacon:'Сканировать палубу',relay:'Подать питание',cache:'Открыть тайник'}[dest.kind]):'['+keyText(chartCode(a))+'] карта · '+name.toLowerCase()+' по стрелке',dest)
}
