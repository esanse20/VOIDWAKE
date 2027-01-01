import {signature,secondary} from '../data/circuits.js'
import {keyText,reloadCode} from './controls.js'
import {clean} from './components.js'
import {skillText} from '../data/styles.js'
import {technique} from '../data/perks.js'

// No timer runs down during an inspection of the entrance. The first
// contact starts its own clock. Short intervals do not advance through
// a modal, a pause or the loss of focus. No changes to the save or input.
const lessons=new WeakMap()
const uses=(s,k)=>s.stats[k]||s.run.stats?.[k]
export function flightHint(s,a){
 if(!a.tutorial||!s.tutorial||s.p.death||s.leaving||s.readUntil>s.t||s.kind==='vault')return ''
 const {p,weapon:w,run:r,t}=s
 const key=id=>clean(keyText(a.keys[id]))
 const map=clean(s.mapKey||'M')
 if(s.complete||s.peaceful){
   const elapsed=s.complete?t-(s.ended??t):t
   if(!s.world||elapsed<1.6||elapsed>7.5)return ''
   if(s.world.echo?.used)return 'Обратный лифт у записи ведёт к выходу'
   return !r.cleared?'['+map+'] Карта · проверьте выходы или отметьте место для возвращения':
    r.cleared===1?'['+key('journal')+'] Сборка · ищите пары во вкладке «Связи»':''
 }
 const h=s.world?.complex,contact=s.enemies.some(e=>!e.death&&e.hp>0)
 const lesson=lessons.get(s)||{}
 lessons.set(s,lesson)
 if(contact)lesson.contact??=t
 // The latch opens much faster than a sentence can be read. Keep one
 // instruction through the entire first passage, until a real threat,
 // a task prompt or a locked door takes over.
 if(!contact&&h&&!r.cleared&&!s.nearestLock?.jammed&&!s.nearestLock?.requires){
   if(!h.changes&&s.nearestLock)lesson.hatch??=t
   if((!h.changes&&s.nearestLock)||h.changes===1&&t-lesson.hatch<1.6){
    return 'Дверь открывается сама · продолжайте движение'
   }
 }
 if(!contact&&h?.current?.k==='in'&&!h.changes){
   if(!r.cleared){
    const move=['up','left','down','right'].map(key)
    return (move.join('').length>12?'['+move[0]+'] Вперёд':move.join('')+' · Движение')+' &nbsp; / &nbsp; Подойдите к двери со стрелками'
   }
   if(t<5&&!s.mission)return r.cleared===1?'ПКМ · '+secondary[w.id]+' за '+s.altCost+' энергии. Энергия восполняется сама.':r.cleared===2?'['+key('journal')+'] Сборка · подберите пару модулей для связи':''
   return ''
 }
 if(!contact||s.warns.length>=3||p.res)return ''
 const elapsed=t-lesson.contact
 if(p.charge>=100&&!uses(s,'resonances')){
   lesson.full??=t
   if(t-lesson.full<4)return '['+key('res')+'] '+signature[s.role.id][0]+' · включите резонанс'
 }
 if(!r.cleared&&!s.tutorialDash&&!p.dashCd&&s.warns.length&&elapsed<14)lesson.threat??=t
 if(!s.tutorialDash&&t-lesson.threat<2.8)return '['+key('dash')+'] Рывок · пройдите сквозь удар в момент вспышки'
 if(!r.cleared&&elapsed<(!s.hits?5.8:1.55)){
   const strike=w.arc?'Подойдите и удерживайте ЛКМ':'Стреляйте на ходу · ведите цель мышью и держите ЛКМ'
   return a.hold?(a.auto?'Автоатака · держите врага в зоне удара':'Автоатака · ведите цель мышью'):a.auto?(w.arc?'Автоприцел · удерживайте ЛКМ':'Автоприцел · держите ЛКМ и стреляйте на ходу'):strike
 }
 if(w.cell&&s.kit.loading&&!s.kit.attempt&&!uses(s,'quick')&&r.cleared<2){
   lesson.load??=t
   if(t-lesson.load<1.8)return '['+clean(keyText(reloadCode(a)))+'] Нажмите в светлой зоне · следующий залп сильнее на 35%'
 }
 if(!s.usedSkill&&!p.cd&&p.energy>=28&&elapsed<(r.cleared?4:11)&&r.cleared<2){
   const skill=r.tech?technique(r)[0]:s.role.skill
   const info=r.tech?technique(r)[1]:skillText(s.role,r.specialty)
   return '['+key('skill')+'] '+skill+' · '+clean(info.split('. ')[0])
 }
 if(!r.cleared&&elapsed<14&&!s.tutorialDash)return '['+key('dash')+'] Рывок сквозь удар заряжает резонанс'
 return ''
}
