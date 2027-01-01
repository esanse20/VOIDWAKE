import {charge,combo,trigger,cue} from './rhythm.js'
import {dist,angle} from './room.js'
import {clear} from './firearms.js'
const {min,max,sin,cos}=Math
export function prepareImpact(s,e,crit,heavy,d,delayed,shotId=s.shots){
 const {linked:l,p,t}=s
 if(l.has('glass')&&!(e.thaw>t)){
  e.chill=(e.chillTime>t?e.chill:0)+1
  e.chillTime=t+1.6
  if(e.chill>=3){
   e.chill=0;e.thaw=t+2.4;e.frozen=t+.7
   if(!e.boss)e.stun=max(e.stun,.7)
   else e.weak=max(e.weak,.57)
   delayed(s,e,2.81,32,.24,'icebreak')
   trigger(s,'glass')
  }
 }
 if(l.has('fuse')&&(e.burn>0||e.onFire>t)&&!(s.fuseCd>t)){
  s.fuseCd=t+1.6;trigger(s,'fuse');delayed(s,e,2.7,38,.22,'thermal')
 }
 if(l.has('pierce')){
  if(e.sight>t&&e.primedAt!==shotId){
   p.energy=min(s.energyMax,p.energy+10)
   d+=22;e.sight=0;trigger(s,'pierce')
   s.fx('wave',e.x,e.z,.82,0xffc767)
  }
  if(crit){e.sight=t+2.5;e.primedAt=shotId}
 }
 if(l.has('lock'))e.lock=t+2.6
 if(e.kind!=='destroy'&&!e.boss)e.kick=max(e.kick||0,crit?.22:heavy?.18:.105)
 if(s.role.id==='vanguard'&&p.res&&!s.weapon.arc&&s.rangedEcho!==shotId){
  s.rangedEcho=shotId;delayed(s,e,1.9,d*.44,.2,'echoHit')
 }
 if(p.lastCast>t&&s.qStrike!==p.lastCast){
  s.qStrike=p.lastCast;combo(s,'skill')
 }
 return d
}
export function breakShield(s){
 const p=s.p
 if(!s.linked.has('guard'))return
 let returned=0
 for(const v of s.bullets){
  if(v.friend||v.time<=0||dist(v,p)>5.2||!clear(s,v,p)||!v.owner?.type)continue
  const a=angle(v,v.owner)
  v.vx=sin(a)*14;v.vz=cos(a)*14;v.time=.88
  v.owner=p;v.friend=true;v.reflected=true;v.color=0x9beaff;v.dmg=44;s.stats.reflected++;returned++
 }
 if(!returned)return
 trigger(s,'guard')
 s.fx('wave',p.x,p.z,5.2,0x94d4ff)
}
export function evade(s,delayed){
 const {p}=s
 s.perfect++;p.evaded=true
 const recall=s.perfect===1&&s.run.contour?.flags.includes('memory')
 if(recall){delayed(s,p,3.8,84,.27,'echoHit');s.memoryStrike=true}
 if(s.has('phase'))p.primed=true
 if(s.has('loop'))p.cd=p.dashCd=0
 if(s.linked.has('back')){delayed(s,p,2.89,54,.3,'echoHit');trigger(s,'back')}
 charge(s,23,'Уклонение');combo(s,'dodge')
 s.fx('wave',p.x,p.z,2.4,0xffdb72)
 s.notice='Точное уклонение';s.until=s.t+.92;s.sound('shield')
 cue(s,recall?'Право памяти':'Точное уклонение',recall?'Ударная копия':p.primed?'Следующая атака ×2':'Резонанс','#ffd278',.92,1)
}
export function registerHurt(s,e,dmg,hull,shield,kind){
 const {p}=s
 const origin=Number.isFinite(e.x)?angle(p,e):null
 const label=e.name||'Разлом'
 s.incoming={a:origin,name:label,hull,shield,until:s.t+1.35,dmg,kind:kind||'impact'}
 s.stats.blocked+=shield
 const info=s.harm??=[]
 info.push({name:label,kind:kind||'impact',hp:Math.ceil(hull),shield:Math.ceil(shield),t:Math.floor(s.t)})
 if(info.length>5)info.shift()
 s.chainKills=0
}
