// The suit capacitor only lives in this encounter. Everything that can land
// a free hit uses a secondary damage channel and never calls directImpact.
import {clear,endpoint} from './firearms.js'
import {dist,angle} from './room.js'
import {cue} from './rhythm.js'
import {getStyle} from '../data/styles.js'
const {min,max,cos,PI}=Math
const suits={cryo:['Лёд',3,0x93e7ff],marrow:['Почки',5,0xc0ed82],diver:['Напор',3,0xffb073],beacon:['Каналы',3,0xffafcc]}
const active=e=>e.hp>0&&!e.death
const near=(s,a,b,r)=>active(b)&&dist(a,b)<=r+b.r*.72&&clear(s,a,b)
const shield=(s,n)=>s.p.shield=min(s.shieldMax,s.p.shield+n)
const point=s=>endpoint(s,s.p,s.p.a,s.aim?min(7,dist(s.p,s.aim)):3.1,.08)
export function connectPilot(s,api){
 const id=s.role.id
 if(!Object.hasOwn(suits,id)||s.peaceful)return
 const style=s.run.specialty||'',single=style==='solo'
 const [name,cap,color]=suits[id]
 s.pack6={api,id,name:single?'Захват':name,style,cap:single?4:cap,level:0,color,step:0,hunt:0,last:0,next:0,wires:[],casts:0}
}
export function displayPilot(s){
 const m=s.pack6
 if(!m||s.complete)return ''
 if(m.id==='marrow'&&m.graft>s.t&&m.level)return 'Прививка · '+m.level+'/'+m.cap
 if(m.id==='beacon'&&m.style!=='solo'&&m.wires.length===1&&m.wires[0].hits>=3)return 'Возврат · 1/'+m.cap
 if(m.id==='cryo'&&m.level<m.cap&&m.target?.iceUntil>s.t&&m.target.iceHits&&active(m.target)&&s.enemies.includes(m.target))return 'Лёд '+m.level+'/'+m.cap+' · удар '+m.target.iceHits+'/3'
 const hunt=m.id==='marrow'&&max(m.hunt-s.t,s.p.res)
 return (hunt>0?'Охота '+hunt.toFixed(1)+' с · ':'')+m.name+' '+m.level+'/'+m.cap
}
function fill(s,n){
 const a=s.pack6,p=s.p
 const next=min(a.cap,a.level+n)
 if(a.level<a.cap&&next===a.cap){
  s.fx('wave',p.x,p.z,1.43,a.color)
  s.sound('shield')
  cue(s,a.name+' · '+a.cap+'/'+a.cap,a.id==='diver'?'Рывок или навык':'Навык усилен','#abece1',.98,1)
 }
 a.level=next
}
function prune(s,m){
 for(let i=m.wires.length-1;i>=0;i--){
  const w=m.wires[i]
  if(!active(w.e)||w.until<=s.t||!s.enemies.includes(w.e))m.wires.splice(i,1)
 }
 m.level=m.style==='solo'?(m.wires[0]?.hits||0):m.wires.length
}
function tag(s,e){
 const m=s.pack6,solo=m.style==='solo'
 prune(s,m)
 let wire=m.wires.find(w=>w.e===e)
 if(!wire){
  if(m.wires.length===(solo?1:3))m.wires.shift()
  wire={e,hits:0};m.wires.push(wire)
  if(!solo&&m.wires.length===3&&s.t>=m.last){
   s.p.energy=min(s.energyMax,s.p.energy+9);m.last=s.t+1.6
  }
  s.fx('wave',e.x,e.z,e.r+.41,m.color,{ttl:.25})
 }
 wire.until=s.t+5
 wire.hits=min(wire.hits+1,4)
 if(solo&&wire.hits===1)m.level=0
 const over=solo?wire.hits:m.wires.length
 if(over>m.level)fill(s,over-m.level)
}
export function directImpact(s,e,shotId){
 const m=s.pack6,p=s.p
 // One trigger per weapon volley, including seven pellets, the return of
 // an orbiting disc and extra bolts. A hit is already geometrically valid.
 if(m.id==='diver')return
 // Disc A can return *after* disc B has already hit the target. Keep a
 // bounded ring per enemy, long enough for an entire volley in flight.
 const ring=e.coilHits??=new Float64Array(64),index=shotId&63
 if(ring[index]===shotId+1)return
 ring[index]=shotId+1
 if(m.id==='cryo'){
  m.target=e
  e.iceHits=(e.iceUntil>s.t?e.iceHits:0)+1
  e.iceUntil=s.t+4.5
  if(e.iceHits>=3||p.res){
   // A three-volley cycle inside the pilot's ice shortens one cast.
   if(!p.res&&m.assist>s.t&&s.zones.some(z=>z.ownFloe&&z.time>0&&dist(z,e)<=z.r&&clear(s,z,e))){
    p.cd=max(0,p.cd-.65);m.assist=0;cue(s,'Скол','Наст · −0,65 с')
   }
   e.iceHits=0;e.slow=max(e.slow||0,1.6)
   fill(s,1);s.fx('spark',e.x,e.z,1.1,m.color)
  }
 }else if(m.id==='marrow'&&s.t>=m.last&&(m.style==='bud'||dist(p,e)<3.8+e.r)){
  m.last=s.t+(m.style==='bud'?1:.32);fill(s,1)
  if(p.res||m.hunt>s.t){
   shield(s,4)
   s.fx('beam',e.x,e.z,.08,m.color,{X:p.x,Z:p.z,ttl:.16})
  }
 }else if(m.id==='beacon')tag(s,e)
}
export function pilotWound(s){
 const m=s.pack6
 if(m?.id==='marrow'&&!s.p.res&&m.level){
  if(m.graft>s.t){
   m.graft=0;m.level=max(0,m.level-1)
   cue(s,'Прививка','Сохранена одна почка','#c0ed82',1.14,1);return
  }
  m.level=max(0,m.level-2)
  cue(s,'Срыв роста','Часть почек потеряна','#eeb990',.9,1)
 }
}
function vent(s,r,arc){
 const {p,pack6:m}=s
 for(const b of s.bullets)if(!b.friend&&b.time>0&&dist(b,p)<=r&&cos(angle(p,b)-p.a)>=cos(arc/2)&&clear(s,p,b)){
  b.time=0;s.fx('spark',b.x,b.z,.7,m.color)
 }
}
export function pilotDash(s){
 const {p,pack6:m}=s
 if(m.id==='cryo'&&p.res){
  if(s.zones.length>=12)s.zones.shift()
  m.api.zone(s,p,'ice',2.4,2.4)
 }
 if(m.id==='diver'&&m.level===3){
  if(!p.res)m.level=0
  if(m.style==='ballast')vent(s,5,PI*2)
  else m.api.area(s,p,4,43,0,PI*2,.52,'pulse')
  s.fx('wave',p.x,p.z,m.style==='ballast'?5:4,m.color)
 }
}
function pulse(s,q){
 const m=s.pack6,e=q.e,p=s.p
 if(!near(s,p,e,16))return
 s.fx('beam',p.x,p.z,.103,m.color,{X:e.x,Z:e.z,ttl:.23})
 m.api.damage(s,e,24,'pulse')
}
export function pilotStep(s,distance){
 const {pack6:m,p}=s
 if(m.id==='diver'){
  m.step+=distance*(p.res?2:1)
  if(m.step>=4){m.step%=4;fill(s,1)}
 }else if(m.id==='cryo'&&m.refuge){
  if(dist(m.refuge,p)>=2.1)m.refuge.left=true
  if(m.refuge.until>s.t)return
  if(!m.refuge.left&&dist(m.refuge,p)<2.1&&clear(s,m.refuge,p)){shield(s,16);cue(s,'Зимовка','Защита восстановлена')}
  m.refuge=null
 }else if(m.id==='beacon'){
  prune(s,m)
  if(p.res&&m.next<=s.t){
   m.next=s.t+1
   for(const w of m.wires)pulse(s,w)
  }
 }
}
function floe(s,m,n){
 const {p}=s,{zone,area,delayed}=m.api
 const double=m.style==='sleet',stay=m.style==='shelter'
 const c=stay?p:point(s)
 if(stay)m.refuge={x:p.x,z:p.z,until:s.t+1}
 const centers=double?[-1,1].map(side=>endpoint(s,c,p.a+side*PI/2,1.72,.05)):[c]
 const radius=double?2.45:3.58
 for(const q of centers){
  if(s.zones.length>=12)s.zones.shift()
  const ice=zone(s,q,'ice',3.3,radius)
  if(ice)ice.ownFloe=true
  m.assist=s.t+3.3
  s.fx('wave',q.x,q.z,radius,m.color)
  area(s,q,radius,double?39:73,0,PI*2,0,'skill')
  if(s.run.tech)delayed(s,q,radius,50,1.3,'icebreak')
 }
 for(let j=0;j<n;j++)delayed(s,centers[j%centers.length],radius,34,.32+j*.29,'icebreak')
}
function bloom(s,m,n){
 const q=m.style==='bud'?point(s):s.p,r=m.style==='bud'?3.2:4.44
 const hits=m.api.area(s,q,r,76+18*n,0,PI*2,0,'skill')
 s.fx('wave',q.x,q.z,r,m.color)
 if(m.style==='briar'){
  if(n)m.api.delayed(s,q,r,14*n,.7,'pulse')
 }else if(n)m.hunt=s.t+1+n*.76
 if(s.run.tech){
  if(hits)shield(s,12)
  m.hunt=max(m.hunt,s.t)+2
 }
}
function pressure(s,m,n){
 const {p}=s,ring=m.style==='ballast',pull=m.style==='undertow'
 const r=ring?4:7.6,arc=ring?PI*2:1.55+n*.67
 vent(s,r,arc)
 s.fx(ring?'wave':'slash',p.x,p.z,r,m.color,{a:p.a,arc,heavy:false,ttl:.4})
 m.api.area(s,p,r,82+17*n,p.a,arc,pull?0:1.46,'skill')
 if(pull)for(const e of s.enemies)if(!e.boss&&near(s,p,e,r)&&cos(angle(p,e)-p.a)>=cos(arc/2)){
  const a=angle(e,p),d=min(2.67,max(0,dist(p,e)-1.4))
  for(let i=0;i<10;i++)m.api.moveAngle(s,e,d/10,a)
 }
 if(s.run.tech){m.level=2;m.api.delayed(s,p,4.2,45,.6,'pulse')}
}
function signal(s,m){
 prune(s,m)
 const {p}=s,marked=m.wires.filter(w=>near(s,p,w.e,16))
 if(!marked.length){
  const e=s.enemies.filter(e=>near(s,p,e,16)).sort((a,b)=>dist(p,a)-dist(p,b))[0]
  if(e)marked.push({e,hits:0})
 }
 for(const {e,hits}of marked){
  s.fx('beam',p.x,p.z,.24,m.color,{X:e.x,Z:e.z,ttl:.28})
  m.api.damage(s,e,!hits?80:m.style==='solo'?84+31*hits:m.style==='repeater'?81:132,'skill')
  const hop=m.style==='repeater'&&m.api.chain(s,e,1,44)
  if(!hop&&m.style!=='solo'&&marked.length===1&&hits>=3&&active(e)){
   m.api.delayed(s,e,1.94,m.style==='repeater'?44:23,.39,'pulse')
   cue(s,'Возврат','Одна метка · второй импульс', '#ffafcc',1.08,1)
  }
  if(s.run.tech)m.api.delayed(s,e,2,35,.6,'pulse')
 }
 if(!p.res){m.wires=m.wires.filter(w=>!marked.includes(w));prune(s,m)}
}
export function pilotSkill(s){
 const m=s.pack6,n=m.level
 m.casts++
 if(m.id!=='beacon')m.level=0
 if(m.id==='cryo')floe(s,m,n)
 if(m.id==='marrow')bloom(s,m,n)
 if(m.id==='diver')pressure(s,m,n)
 if(m.id==='beacon')signal(s,m)
 if(m.style&&s.rig){
  s.rig.events[m.style]=(s.rig.events[m.style]||0)+1
  cue(s,getStyle(m.style)?.name||s.role.skill,s.role.skill,'#c7e9ef',1.04,1)
 }
}
