import '../guide/cards8.js'
import {acknowledge} from './attention8.js'
import {present,doorBlock} from './compartments.js'
import {skillText} from '../data/styles.js'
import {serviceCost} from './run.js'
export const {cards,cardView}=globalThis.ProtocolLessons
export const knownKeys=Object.keys(cards)
export function validLessons(x){
 const list=v=>Array.isArray(v)&&v.length<=knownKeys.length&&new Set(v).size===v.length&&v.every(k=>knownKeys.includes(k))
 return x===undefined||!!x&&list(x.seen)&&list(x.waiting)&&x.waiting.every(k=>x.seen.includes(k))
}
export function discover(v,id){
 if(!knownKeys.includes(id))return false
 const x=v.lessons8??={seen:[],waiting:[]}
 if(x.seen.includes(id))return false
 x.seen.push(id)
 if(v.settings.cards!==false)x.waiting.push(id)
 return true
}
export function recall(v,id){
 const x=v.lessons8
 if(x)x.waiting=x.waiting.filter(k=>k!==id)
}
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export function foundCards(s,stage){
 const p=s.p,h=s.world?.complex,ids=[]
 function seen(o,limit,offset=0){
  const d=distance(p,o)
  if(d>limit)return false
  if(stage){
   const b=stage.screen(o.x,o.z,.75)
   if(b.x<.025||b.x>.975||b.y<.04||b.y>.96)return false
  }
  // Sight reaches the front face of the solid instrument, never its centre.
  const k=Math.min(1,offset/(d||1)),q={x:o.x+(p.x-o.x)*k,z:o.z+(p.z-o.z)*k}
  return !s.lineOfSight||s.lineOfSight(p,q,.015)
 }
 if(h)for(const d of h.current.ports)if(seen(d,3.8,.12)){
  ids.push(doorBlock(s,d)||d.kind>=3?'lock':'hatch')
 }
 if(s.secret&&s.pinged&&!s.found&&present(s,s.secret)&&seen(s.secret,3.15,.36))ids.push('breach')
 if(s.complete&&present(s,s.door)&&seen(s.door,4))ids.push('exit')
 if(s.kind==='boss'&&s.enemies.some(e=>e.boss&&seen(e,9)))ids.push('boss')
 if(s.task&&['precision','survive','hunt'].includes(s.task)&&h?.current.k==='core')ids.push(s.task)
 for(const q of s.items){
  if(q.used||!present(s,q)||!seen(q,4.6))continue
  ids.push(q.kind==='terminal'?s.kind:s.mission?.task||s.task)
 }
 for(const o of s.world?.sites||[]){
  if(o.used||!present(s,o)||!seen(o,3.35,.76))continue
  ids.push(o.express?'express':o.depot?'depot':o.kind)
 }
 if(p.charge>=100||p.res>0)ids.push('res')
 if(p.cast>0||p.cd>0)ids.push('skill-'+s.role.id)
 if(s.stats?.links&&Object.keys(s.stats.links).length)ids.push('link')
 return ids.filter(k=>knownKeys.includes(k))
}
function panels(g){
 const {page,c,r}=g
 if(page==='journal')return c.kitTab==='links'?['link','tune']:c.kitTab==='spare'?['recycle']:['gear']
 if(page==='brief'&&c.brief==='duty')return ['contract']
 if(page==='map'&&c.node&&c.risk&&document.querySelector('[data-a="risk"]'))return ['risk']
 return ({reward:['reward'],shop:['service','money'],repair:['repair'],forge:['forge'],supply:['order','money'],academy:['develop'],cargoChoice:['recycle'],ledger:r?.contract?['contract']:[]})[page]||[]
}
export function teach(g,stage,store,release,bus){
 let opened,scan=0,next=0,previous,where
 function show(id){
  const {v,sim:s,page,r}=g
  const dlg=document.createElement('dialog')
  opened=dlg
  dlg.id='lesson8';dlg.dataset.lesson=id;dlg.setAttribute('aria-labelledby','lessonTitle')
  const description=id==='skill-'+s?.role?.id?skillText(s.role,r.specialty)+(s.role.id==='sniper'?' Если под ногами загорится полоса, уходите рывком поперёк неё.':''):undefined
  const price=id==='service'&&r?serviceCost(r):null
  dlg.innerHTML='<small>Первый контакт <span>'+(page==='battle'?'Пауза':'Обучение')+'</span></small>'+cardView(id,v.settings,{description,price})+
   '<div class="lessonActions"><button data-learn="skip" title="Отключить автоматические окна. Карточки останутся в справочнике.">Отключить обучение</button><button autofocus data-learn="ok" class="primary">Понятно</button></div>'
  dlg.onclick=e=>{
   const a=e.target.closest('[data-learn]')?.dataset.learn
   if(!a)return
   if(a==='skip'){v.settings.cards=false;v.lessons8.waiting=[]}
   dlg.close()
  }
  dlg.onclose=()=>{
   opened=null;dlg.remove();release()
   if(g.v!==v)return
   recall(v,id);acknowledge(v,['learn:'+id]);store()
   next=performance.now()+8200
   if(g.page==='battle')bus.pause(false)
  }
  release();if(page==='battle')bus.pause(true)
  document.body.append(dlg);dlg.showModal()
 }
 return {get open(){return !!opened},update(now){
  if(opened||now<scan||document.hidden||g.testing||window.qa?.manualCards||g.conflict)return
  scan=now+120
  const {page,sim:s,v}=g
  if(previous!==v){previous=v;next=0;where=null}
  if(document.querySelector('dialog[open]'))return
  const play=page==='battle'
  if(play&&(!s.viewReady||s.leaving||s.p.death||s.done||s.vault||s.lift||s.t<.28))return
  if(!play&&!['map','reward','shop','forge','supply','journal','ledger','brief','academy','repair','cargoChoice'].includes(page))return
  const ids=play?foundCards(s,stage):panels(g)
  let changed=false
  for(const id of ids)if(discover(v,id))changed=true
  if(changed)store()
  if(now<next||v.settings.cards===false||!v.lessons8?.waiting.length)return
  const pending=v.lessons8.waiting
  const safe=!play||!s.p.dash&&!s.p.cast&&!s.p.attack&&!s.p.flash&&!s.stop&&!s.p.interact&&!s.warns.length&&
    !s.bullets.some(q=>!q.friend)&&!s.enemies.some(e=>!e.death&&e.hp>0&&distance(e,s.p)<6)&&!s.spawns.some(e=>e.time<.4)
  if(!safe)return
  const id=pending.find(k=>ids.includes(k))||(!play&&page==='map'&&!g.c.node?pending[0]:null)
  if(!id)return
  // At most one interruption on each screen or in each compartment.
  const here=play?s.world?.complex?.current||s:page==='journal'?page+':'+g.c.kitTab:page
  if(where===here)return
  where=here
  show(id)
 },reset(){next=0;where=null}}
}
