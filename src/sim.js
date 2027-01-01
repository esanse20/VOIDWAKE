import {patrol9} from './patrol9.js'
import {activeProtocol,pack8,reserve8,attach8,force8,leaveLane} from './pressure8.js'
import {layTrace,helpFromShift} from './traces7.js'
import {coldMine,primeMine,detonateMine} from './combinations7.js'
import {stabilizer} from './stabilizer7.js'
import {backStrike} from './vigil.js'
import {director,positionWave,placeMember,arrival,alertPost,assumePost} from './director7.js'
import {channel} from './formation7.js'
import {hull,suitBonuses} from './academy.js'
import {connectPilot,directImpact,pilotDash,pilotWound,pilotSkill,pilotStep} from './pilot6.js'
import {setupRig,rigDodge,rigDash,rigSkill,rigFire,rigAfter,rigRes,rigImpact,rigBreak,intercept,updateRig} from './systems.js'
import {dockAvailable} from './airlockState.js'
import {localize,tickDoors,remaining,cleared,present} from './compartments.js'
import {beginMission,missionTick} from './missions.js'
import {threatWave,threatSlot,markThreat,attachThreat,tickThreats,threatHit} from './threats.js'
import {prepare,charge,cue,combo,streak,trigger,remember,addNumber,reload,spend} from './rhythm.js'
import {shot as projectile,shoot,moveRound,onImpact,detonate,endpoint,clear} from './firearms.js'
import {prepareImpact,breakShield,evade,registerHurt} from './reactions.js'
import {observe,useSite,travel,actionRange} from './discovery.js'
import {transfer,dock} from './rescue.js'
import {makeEnemy,updateEnemy} from './ai.js'
import {beasts,bosses,forms} from '../data/beasts.js'
import {roles,weapons,by} from '../data/gear.js'
import {random,pick} from './map.js'
import {clamp,dist,angle,room} from './room.js'
const {sin,cos,hypot,min,max,PI,abs}=Math
import {drive} from './handling.js'
import {contact,pushBack} from './contact.js'
const active=e=>e.hp>0&&!e.death
const dot=(a,b,u)=>(b.x-a.x)*sin(u)+(b.z-a.z)*cos(u)
const moveAngle=(s,p,d,a)=>{s.move(p,sin(a)*d,cos(a)*d);if(p===s.p)localize(s)}
const fade=(o,keys,dt)=>{for(const k of keys)o[k]=max(0,(o[k]||0)-dt)}
export function inside(o,p){
 const d=dist(o,p),along=dot(o,p,o.a),side=abs(dot(o,p,o.a+PI/2)),r=p.r*.56
 if(o.kind==='line')return side<o.width/2+r&&along>-r&&along<o.r+r
 if(o.kind==='ring')return abs(d-o.r)<o.width/2+r
 if(o.kind==='cone')return d<o.r+r&&along>=d*cos(o.arc/2)-r
 return d<o.r+r
}
function nearest(s,p,avoid=null,range=100){
 let best=null
 for(const e of s.enemies){if(!active(e)||avoid?.has(e)||!clear(s,p,e))continue
  let d=dist(e,p);if(d<range){best=e;range=d}
 }
 return best
}
export function build(r){
 const boost=suitBonuses(r)
 const role=by(roles,r.role),has=k=>r.mods.includes(k),weapon=by(weapons,r.weapon)
 return {role,weapon,has,max:hull(r,role),shieldMax:max(6,role.shield+boost.shield+(has('plate')?22:0)-(has('ruin')?15:0)-(r.pact==='voltage'?14:0)-(r.field==='solar'?12:0)),
 speed:role.speed*boost.pace*(has('flow')?1.08:1),power:boost.strength*(has('edge')?1.18:1)*(has('ruin')?1.36:1)*(r.pact==='voltage'?1.27:1)*(r.field==='solar'?1.24:1),
 dashMax:(has('wing')?.72:1.04)*(role.id==='ghost'?.74:1)+(r.field==='tide'?.25:0),skillMax:(role.id==='titan'?8:6.2)*(has('motor')?.76:1),energyMax:(has('battery')?135:100)+boost.energy,
 crit:(role.id==='ghost'?.23:.07)+(has('claw')?.14:0),altCost:(has('saving')?16:24)-boost.alt-(r.field==='tide'?8:0)}
}
export function encounter(run,sound=()=>{}){
 const {node,sector,difficulty:level}=run,{kind,task}=node,rand=random([run.seed,sector,node.id,'combat']),spec=build(run)
 const s={...room(run),...spec,rand,t:0,run,sector,level,kind,task,sound,items:[],zones:[],queue:[],direct:0,proc:0,connected:new Set(),drones:[],drops:[],enemies:[],bullets:[],effects:[],spawns:[],warns:[],kills:0,wave:0,received:0,dealt:0,seen:new Set(),shake:0,stop:0,hits:0,shots:0,perfect:0}
 const p=s.p={...s.start,r:.42,a:PI,vx:0,vz:0,hp:run.hp,shield:s.shieldMax,energy:s.energyMax,charge:run.charge||0,attack:0,dash:0,dashCd:0,cd:0,flash:0,res:0,combo:0,cast:0,death:0,interact:0,iframes:0,steps:0}
 s.protocol8=activeProtocol(run)
 s.dark9=s.protocol8&&run.edition===9
 prepare(s)
 const api={damage,delayed,zone,chain,device,area,moveAngle}
 setupRig(s,api)
 connectPilot(s,api)
 if(s.world){
  s.discovery={credits:0,parts:0,data:0,secrets:0,log:[]}
  if(s.world.complex)s.world.complex.hero=p
  observe(s)
 }
 s.fx=(kind,x,z,r=1,color=0x65ffe5,extra={})=>{
   const ttl=extra.ttl||({wave:.42,spark:.24,blast:.45,slash:.235,beam:.18,echo:.27}[kind]||.3)
   if(s.effects.length<80)s.effects.push({kind,x,z,r,color,ttl,time:ttl,...extra})
 }
 layTrace(s)
 s.warn=(e,o)=>{
  if(s.warns.length>=42)return
  if(s.guardHall&&e.boss&&['rift','fault'].includes(e.action))o.floor7=true
  if(s.guardHall&&e.boss&&o.kind==='circle'&&s.blocked(o,.04))return
  if(s.lineOfSight&&e.type&&!o.floor7){
   if(!clear(s,e,o,.016)&&!(s.guardHall&&o.kind==='circle'&&['bloom','record','freeze','eruption'].includes(e.action)))return
   if(o.kind==='line')o.r=min(o.r,dist(o,endpoint(s,o,o.a,o.r,.016)))
  }
  if(s.protocol8&&e.type&&e.wind>0&&!leaveLane(s,o,inside))return
  s.warns.push({...o,time:o.delay,owner:e})
 }
 s.bullet=(e,a,speed,dmg,r=.17,color=0xff4933,life=4)=>projectile(s,e,a,speed*(level>=5?1.16:1),dmg,r,color,life)
 s.spawn=(type,x,z,elite=false,cell=null)=>{
  if(s.spawns.length+s.enemies.filter(active).length>=(s.dark9?14:s.protocol8?12:10)||s.complete)return
  const q={x,z,r:forms[type].r*(elite?1.19:1.04)}
  const legal=()=>(!cell||s.world.complex.at(q)===cell)&&s.world?.complex?.at(q)?.k!=='out'&&
   (!s.protocol8||!s.world?.complex||['core','port','starboard','spine'].includes(s.world.complex.at(q)?.k))&&dist(q,p)>=4&&!s.blocked(q,q.r)&&
   (!s.target||dist(q,s.target)>q.r+1)&&
   s.spawns.every(o=>dist(q,o)>=max(1.9,q.r+o.r+.1))&&
   s.enemies.every(o=>!active(o)||dist(q,o)>q.r+o.r+.12)
  s.move(q,0,0)
  const base={x:q.x,z:q.z},offset=s.spawns.length*1.309
  for(let k=1;!legal()&&k<=144;k++){
   const a=k*2.39996+offset,d=1.28*Math.sqrt(k)
   q.x=base.x+sin(a)*d;q.z=base.z+cos(a)*d;s.move(q,0,0)
  }
  if(!legal())return cell?s.spawn(type,x,z,elite):undefined
  const mark={...q,type,elite,time:1.05}
  s.spawns.push(mark)
  return mark
 }
 s.hurt=(e,dmg,kind)=>hurt(s,e,dmg,kind)
 s.waves=kind==='boss'?1:kind==='mini'?2:(node.depth===0&&!sector?3:3+Number(sector>1)+Number(level>=10))
 if(s.role.id==='engineer')device(s,p,Infinity,true)
 if(s.has('drone'))device(s,p,Infinity,true)
 s.found=run.looted||false
 s.limit={survive:36,collect:67,lasers:63,defend:38,escort:43}[task]||0
 if(['defend','escort'].includes(task)){
  const integrity=195+sector*32
  s.target={x:0,z:s.layout===1&&task==='defend'?4:2.4,r:.51,hp:integrity,max:integrity,kind:task}
  s.items.push(s.target)
 }
 if(['collect','escape','lasers','destroy'].includes(task)){
  const spots=s.world?s.world.goals.map(q=>[q.x,q.z]):[[-s.w*.66,-s.h*.45],[s.w*.63,s.h*.23],[.5,-s.h*.67]]
  for(const [x,z] of spots){
   const o={x,z,r:.72,kind:task,life:100}
   s.move(o,0,0);s.items.push(o)
  }
  if(task==='escape')s.key=Math.floor(rand()*3)
 }
 if(s.world&&['collect','destroy','lasers','escape'].includes(task)){
  for(const a of s.items){
   const near=s.world.sites.find(q=>dist(a,q)<1.9)
   if(near){a.x=s.world.tileAt(a.x,a.z).x+1.25*s.world.mirror;a.z=s.world.tileAt(a.x,a.z).z-1.36}
  }
 }
 s.targets=()=>task==='destroy'?[...s.enemies,...s.items.filter(o=>!o.used&&present(s,o))]:s.enemies
 for(const o of s.items)if(o.kind==='destroy')o.hp=96+sector*16
 s.hazard=task==='lasers'?3:7
 if(sector===1&&run.contour?.flags.includes('lamps'))s.hazard+=task==='lasers'?3.45:7.6
 s.steps=0

 // The fitting room borrows the open floor only. No encounter intro,
 // enemy queue, mission or guardian audio is started there.
 if(run.trySuit){s.kind='battle';return s}
 if(kind==='vault')s.gift=pick(rand,weapons.filter(w=>!run.inventory.includes(w.id)))||{name:'Архив',id:null}
 if(s.peaceful)s.items.push({...s.terminal,kind:'terminal'})
 else {
  beginMission(s)
  if(!s.mission){director(s);wave(s)}
  else if(run.infected){s.spawn('hound',-4,-1,true);s.spawn('orb',4,-1)}
 }
 localize(s)
 return s
}
function wave(s){
 s.wave++
 if(s.wave===1&&s.run.infected){
  s.spawn('hound',-4,-1,true);s.spawn('orb',4,-1)
  s.notice=s.run.support==='raid'?'Прорыв • дополнительная пара':'Засада • заражённая пара';s.until=s.t+2.35
 }
 if(threatWave(s))return
 if(s.kind==='boss'){s.spawn(bosses[s.sector].id,0,-3);s.sound('arrival');return}
 const {rand,sector,run}=s
 const plan=positionWave(s)
 const easy=!sector&&run.depth===0
 if(run.risk&&s.wave===s.waves){
  const pair=[['suit','orb'],['spider','leaper'],['warden','morph'],['mortar','cutter'],['shade','maw']][sector]
  s.spawn(pair[0],-3.74,-2.16,true)
  s.spawn(pair[1],3.74,-2.16,true)
  s.notice='Усиленная охрана • элитная пара';s.until=s.t+2.52;s.sound('phase')
 }
 const pool=beasts.filter(b=>(!b.dark||s.dark9)&&b.sector<=sector&&(sector-b.sector<=1||rand()<.22))
 const local=pool.filter(b=>b.sector===sector)
 const base=easy?3:s.kind==='mini'?3:4+(s.wave%2)+(sector>1?1:0)
 const count=pack8(s,base)
 for(let j=0;j<count;j++){
  const a=PI+(j-(count-1)/2)*.79+s.wave*.34-.45+rand()*.28
  const special=s.kind==='mini'&&s.wave===2&&j===0
  let type=easy&&s.wave===1?['hound','orb','hound'][j]:special?local.at(-1).id:pick(rand,j%2?pool:local).id
  if(plan&&!special){
   const roster=plan.group.roster
   type=s.protocol8&&j>=roster.length?reserve8(s,plan,j):roster[j%roster.length]
   if(s.dark9)type=patrol9(s,plan,j,type)
   // One reserve on harder decks adds an off-sector threat. Do not
   // stack several support units or simultaneous mortars.
   if(j===count-1&&s.level>=4&&!easy){
    const choices=pool.filter(x=>!roster.includes(x.id)&&!['hive','warden','mortar'].includes(x.id))
    if(choices.length)type=pick(plan.rng,choices).id
   }
  }
  if(plan&&run.contour?.spores>=2&&!easy&&!special&&s.wave===1&&j===count-1&&!run.node.formation&&!run.node.mutation){
   // A spore carrier replaces one regular fighter. No extra unit or HP multiplier.
   type=plan.record.types.includes('morph')?'leaper':'morph'
   plan.record.contaminated=true
  }
  let elite=special||s.kind==='elite'&&j===0||(!easy&&rand()<(s.level>=3?.13:s.run.rule===2?.08:.023))
  if(run.node.formation||run.node.mutation)({type,elite}=threatSlot(s,j,type,elite,special))
  const route=s.world&&s.wave>1&&!s.target&&['clear','precision','hunt'].includes(s.task)
  let incoming
  if(plan)incoming=placeMember(s,plan,type,j,count,elite)
  else if(route){
   // Later packs guard separate rooms. Ranged defenders hold their ground until approached.
   const wing=s.world.lanes[(s.wave+run.sector+run.depth+1)%3]
   const u=PI*2*j/count
   incoming=s.spawn(type,wing.x+2.02*sin(u),wing.z+2.02*cos(u),elite)
   if(incoming)incoming.watch=true
  }else incoming=s.spawn(type,sin(a)*(s.w-1.6),cos(a)*(s.h-1.65),elite)
  if(special&&incoming)incoming.hunt=true
  if(incoming&&(run.node.formation||run.node.mutation))markThreat(s,incoming,j)
 }
}
function hurt(s,e,dmg,kind){
 const p=s.p
 if(s.complete||p.death||s.peaceful)return
 if(p.dash){
  if(!p.evaded){
   evade(s,delayed);rigDodge(s)
   if(s.pack6?.id==='marrow'&&s.pack6.level>0)s.pack6.graft=s.t+2.6
   if(e.type==='sentinel'&&kind==='line'&&active(e)&&!(e.reboot>s.t)){
    // Only the leading edge of one successful dash can return a laser.
    e.reboot=s.t+3.1;e.weak=2.15
    s.fx('beam',p.x,p.z,.32,0xffd26e,{X:e.x,Z:e.z,ttl:.39})
    s.fx('shatter',e.x,e.z,1.66,0xffc164)
    s.sound('shatter')
    damage(s,e,e.max*.025,'overload')
    s.stats.counters=(s.stats.counters||0)+1
    cue(s,'Перегрузка','Реактор открыт • урон ×1,6','#ffce78',1.81,4)
   }else if(e.boss&&e.type!=='sentinel'&&active(e)&&!(e.reboot>s.t)){
     e.crack=s.t+2.55
     cue(s,'Трещина','ПКМ по стражу • 2,55 с','#aef3ff',1.72,2)
   }
  }
  return
 }
 if(p.iframes)return
 if(kind)dmg*=force8(s,e)
 dmg*=(1+.142*s.level+.122*s.sector)*(s.has('guard')?.86:1)*(s.role.id==='titan'?.84:1)*(p.res&&s.has('flame')?1.2:1)*(p.res&&s.role.id==='conduit'?1.16:1)*(s.run.pact==='haste'?1.25:1)
 // No isolated ordinary blow can eliminate a healthy character, even on level ten.
 if(kind)dmg=min(dmg,p.shield+s.max*.64)
 const shield=min(p.shield,dmg)
 registerHurt(s,e,dmg,dmg-shield,shield,kind)
 if(dmg>shield&&s.pack6)pilotWound(s)
 p.shield-=shield;p.hp=max(0,p.hp-dmg+shield);s.received+=dmg;p.flash=.23;p.iframes=.48;p.wait=(s.has('renew')?3:4.8)+s.level*.21
 if(shield&&s.has('pulse')){area(s,p,3.8,40,0,2*PI,.2,'pulse');s.fx('wave',p.x,p.z,3.8)}
 if(shield&&!p.shield&&s.has('mirror')&&!p.glassCd){p.iframes=2.18;p.glassCd=9;breakShield(s)}
 if(shield&&!p.shield&&p.hp>0){rigBreak(s);if(s.aid7)helpFromShift(s,true)}
 if(shield<dmg&&s.has('surge'))charge(s,15,'Урон по броне')
 s.sound(shield?'shield':'armor');s.impulse=Number.isFinite(e.x)?angle(e,p):p.a+PI;s.shake=.18;s.fx('spark',p.x,p.z,.8,shield?0x76ecff:0xff7840)
 if(p.hp<=0){p.death=.001;s.bullets.length=s.warns.length=0;s.source=e.name||'Разлом';s.sound('boom')}
}
function device(s,p,time,orbit=false,portable=false){
 if(!dockAvailable(s,portable))return
 const q={x:p.x,z:p.z,time,orbit,portable,cd:.22}
 s.drones.push(q)
 return q
}
function zone(s,o,kind,ttl,r){
 if(s.zones.length>=12)return
 const color={ice:0x7fe3ff,lava:0xff9b54,well:0xcf7cff,spores:0xbafb71}[kind]
 const z={x:o.x,z:o.z,kind,r,time:ttl,cd:0}
 s.zones.push(z);s.fx('zone',o.x,o.z,r,color,{ttl,zone:kind})
 return z
}
function delayed(s,p,r,d,delay,mode='delay'){
 if(s.queue.length>=30)return
 const color=({chain:0x89ecff,icebreak:0x9aefff,thermal:0xff7841,echoHit:0x80e4ff})[mode]||0xffd990
 s.queue.push({x:p.x,z:p.z,r,d,delay,mode,color})
 s.fx('zone',p.x,p.z,r,color,{ttl:delay})
}
function chain(s,from,n,amount){
 const avoid=new Set([from])
 for(let i=0;i<n+(s.has('relay')?2:0);i++){
  const next=nearest(s,from,avoid,s.has('coil')?6.6:4.6)
  if(!next)break
  s.fx('beam',from.x,from.z,.087,0x6abaff,{X:next.x,Z:next.z})
  damage(s,next,amount*(s.has('coil')?1.8:1),'chain')
  avoid.add(next);from=next
 }
 return avoid.size-1
}
function damage(s,e,d,mode='direct',force=0,heavy=s.p.heavy,shotId=s.shots,origin){

 if(!active(e))return
 const {p,has}=s
 if(e.kind==='destroy'){e.hp-=d;e.flash=.15;if(e.hp<=0){e.used=true;s.steps++;charge(s,12,'Задача');combo(s,'room');s.fx('blast',e.x,e.z,1.26)}return}
 let critical=false
 if(mode==='direct'||mode==='blast'){
  const far=dist(p,e)>5,crit=s.rand()<s.crit+(!far&&has('scope')?.06:0)
  critical=crit
  // Spend a single opening, even for penetrating beams, pellets and orbiting discs.
  if(s.guardHall&&e.boss)backStrike(s,e)
  if(heavy&&e.boss&&e.crack>s.t){
   e.crack=0;e.reboot=s.t+4.6;e.weak=max(e.weak,1.52)
   s.fx('shatter',e.x,e.z,1.82,0x99ecff);s.sound('shatter')
   s.stats.ruptures=(s.stats.ruptures||0)+1
   damage(s,e,e.max*.02,'breach')
   cue(s,'Разлом брони','Открыто ядро · урон ×1,6','#ffcb85',1.35,3)
   if(!active(e))return
  }
  s.direct++
  combo(s,heavy?'alt':'primary')
  d*=(crit?(has('fang')?2.35:1.7):1)*(has('shatter')&&(e.slow||e.stun||e.cracked>s.t)?1.36:1)*(has('fire')&&e.hp===e.max?1.48:1)
  if(far)d*=(has('scope')?1.32:1)*(s.role.id==='sniper'?1.28:1)
  if(crit){
   s.stats.crits++;s.fx('critical',e.x,e.z,1.24,0xffd475);s.sound('crit',e)
   if((heavy||s.weapon.id==='rail')&&!(s.critStop>s.t)){
    s.stop=max(s.stop,.025);s.critStop=s.t+.42;s.shake=max(s.shake,.052)
   }
  }
  d=prepareImpact(s,e,crit,heavy,d,delayed,shotId)
  if(s.rig&&!origin?.auxiliary)d+=rigImpact(s,e,crit,heavy,shotId)||0
  if(s.pack6)directImpact(s,e,shotId)
  if(has('impact')&&heavy){
   if(e.boss)e.slow=max(e.slow||0,.72)
   else {e.stun=max(e.stun,.85);e.cracked=s.t+1.62}
  }
  if(has('frost'))e.slow=1.3
  if(has('spore')||s.weapon.id==='bio'||has('strain')&&crit)e.poison=2.4
  if(has('anchor')&&s.direct%5===0)zone(s,e,'well',1.3,3.9)
  if(has('lava')&&heavy&&e.lavaShot!==shotId){zone(s,e,'lava',2,2.38);e.lavaShot=shotId}
  if(has('echo')&&s.direct%4===0)delayed(s,e,1.8,d,.43)
  if(s.weapon.id==='gravity')zone(s,e,'well',heavy?3:.84,heavy?4.8:3.1)
  if(s.weapon.id==='arc'||s.role.id==='conduit'&&p.res||crit&&has('spark')||has('relay')&&s.direct%5===0){
   const jump=chain(s,e,s.weapon.id==='arc'?2:1,15+(p.res?8:0))
   if(!jump&&has('spark')&&crit&&!(s.singleArc>s.t)){
    s.singleArc=s.t+.62;d+=10
    s.fx('spark',e.x,e.z,.82,0x82e0ff)
   }
   if(!jump&&s.weapon.id==='arc'&&e.closedAt!==shotId){
    e.closedAt=shotId;d+=12
   }
   if(!jump&&s.role.id==='conduit'&&p.res&&!(s.returnArc>s.t)){
    s.returnArc=s.t+.42
    s.fx('beam',e.x,e.z,.13,0x89ecff,{X:p.x,Z:p.z,ttl:.16})
    delayed(s,e,1.66,32,.16,'chain')
   }
  }
 }
 if(e.trial||e.formation||e.mutation)threatHit(s,e,mode,heavy,shotId)
 if(e.type==='scaffold'&&!e.weak&&mode!=='piercingDevice'&&dot(e,s.p,e.a)>.38*dist(e,s.p))d*=2/3
 d*=(e.weak?1.6:1)*(mode==='piercingDevice'?1:(e.protected?.55:1)*(e.type==='shell'&&!e.weak?.72:1))
 const real=min(e.hp,d)
 s.dealt+=real;e.hp-=d
 const tally=s.stats.sources
 tally[mode]=(tally[mode]||0)+real
 if(mode!=='poison'&&mode!=='burn'){
  e.flash=mode==='field'?.066:.155
  addNumber(s,e,real,mode,critical)
 }
 if(force&&!e.boss){moveAngle(s,e,force,angle(s.p,e));e.stun=max(e.stun,force*.32)}
 if(!['poison','field','burn'].includes(mode))contact(s,e,mode==='direct'||mode==='blast',critical,heavy,shotId,origin)
 if(e.hp<=0){
  e.death=.001;s.kills++;streak(s)
  if(e.boss){
   s.climax={x:e.x,z:e.z,color:forms[e.type].glow,at:s.t}
   s.shake=.23;s.stop=.062;s.sound('rupture')
   s.fx('shatter',e.x,e.z,3.8,forms[e.type].glow,{ttl:.82})
   for(let i=0;i<5;i++){
    const a=2*PI*i/5
    s.fx('blast',e.x+sin(a)*1.12,e.z+cos(a)*1.12,1.37,forms[e.type].glow,{ttl:.39+.12*i})
   }
  }
  if(mode==='direct'||mode==='blast'){s.stats.directKills++;s.rig?.matter?.kill(e)}
  if(s.linked.has('cloud')&&e.poison>0){zone(s,e,'spores',2.5,2.9);trigger(s,'cloud')}
  s.fx('blast',e.x,e.z,e.boss?2.45:1.1,0xff6543);s.sound('boom',e)
  if(has('blood')&&s.kills%4===0)p.hp=min(s.max,p.hp+5)
  if(has('focus'))p.energy=min(s.energyMax,p.energy+9)
  if(has('nest')&&s.kills%5===0)device(s,e,9,false,true)
  if(has('bomb'))delayed(s,e,2.25,26,.17)
  if(s.kills%(s.level>=4?8:5)===0)s.drops.push({x:e.x,z:e.z})
 }
}
function area(s,origin,r,d,a=0,arc=2*PI,force=0,mode='direct',heavy=s.p.heavy,shotId=s.shots){
 let hits=0
 for(const e of s.targets()){
  if(active(e)&&dist(origin,e)<=r+e.r*.72&&clear(s,origin,e,.015)&&dot(origin,e,a)>=dist(origin,e)*cos(arc/2)-e.r*.63){damage(s,e,d,mode,force,heavy,shotId);hits++}
 }
 return hits
}
function mark(s,id=s.shots){
 if(s.connected.has(id))return false
 s.connected.add(id);s.hits=s.connected.size;return true
}
function strike(s){
 const {p,weapon:w}=s,{a,heavy}=p
 if(w.id==='twins'&&heavy)moveAngle(s,p,1,p.a)
 const hammer=w.id==='hammer',edge=w.id==='blade'&&s.run.edition>=9
 const reach=w.id==='blade'&&!edge?2.86:w.range
 const r=reach*(heavy?hammer?1.4:1.19:1)*(s.has('sweep')?1.26:1),arc=heavy?2*PI:w.id==='blade'&&!edge?2.48:w.arc,d=w.dmg*(heavy?1.96:p.combo===3?1.52:1)*p.strength
 if(hammer)s.fx('wave',p.x,p.z,r,0xffb33e)
 if(edge&&p.combo===1&&!heavy)p.edgeFollowUntil=s.t+p.attack+.078
 s.fx('slash',p.x,p.z,r,p.res?0xffc666:w.color,{arc,a,heavy,...(edge?{
   edge:true,shot:s.shots,reverse:p.edgeReverse,ttl:heavy?p.attack:min(p.attack,p.atkDur*.6)
 }:{})})
 const n=area(s,p,r,d,a,arc,hammer?1.08:heavy?.79:edge?p.combo===3?.34:.22:.13)
 if(n){pushBack(s,p.combo===3?1.24:1);if(mark(s))charge(s,p.combo===3?6:2);if(heavy||p.combo===3){s.shake=.082;s.stop=.04}}
 if(n&&edge){
  // One contact impulse per swing, regardless of how many targets were cut.
  s.stop=max(s.stop,heavy?.049:p.combo===3?.035:.016)
  s.edgePause9=true;s.sound('edge9',p)
 }
 if(n&&p.combo===3&&s.role.id==='vanguard'&&p.shield<s.shieldMax){
  const gain=min(s.shieldMax-p.shield,8)
  p.shield+=gain
  s.fx('wave',p.x,p.z,.96,0x82e0ff,{ttl:.25})
  cue(s,'Третий удар','Щит +'+Math.ceil(gain),'#82e0ff',.74)
 }
 if(p.res&&(s.role.id==='vanguard'||p.combo===3))s.echo={x:p.x,z:p.z,r,d:d*.68,arc,a,delay:.19}
}
function extras(s,dt){
 const {p,has}=s
 for(const z of s.zones){
  z.time-=dt;z.cd-=dt
  let arced=false
  for(const e of s.enemies)if(active(e)&&dist(z,e)<z.r&&clear(s,z,e)){
   if(z.kind==='ice')e.slow=.84
   if(z.kind==='spores')e.poison=max(e.poison||0,1.17)
   if(z.kind==='lava')e.onFire=s.t+.32
   if(z.kind==='well'&&dist(z,e)>.4&&!e.boss)moveAngle(s,e,4.7*dt,angle(e,z))
   if(z.kind==='well'&&s.linked.has('storm')&&!arced&&!(s.stormCd>s.t)){
    arced=true;s.stormCd=s.t+1.2;trigger(s,'storm');chain(s,z,3,14)
   }
   if(z.cd<=0&&(z.kind==='lava'||z.kind==='well')){
    // A fan of pellets must not multiply a persistent field once per pellet.
    const key=z.kind==='lava'?'nextLava':'nextWell'
    if(!(e[key]>s.t)){
     e[key]=s.t+.278;damage(s,e,z.kind==='lava'?12:7,'field')
    }
   }
  }
  if(z.cd<=0)z.cd=.29
 }
 s.zones=s.zones.filter(z=>z.time>0)
 for(const q of s.queue){
  if(q.armed)primeMine(s,q)
  if((q.delay-=dt)>0)continue
  s.fx(q.mode==='icebreak'?'shatter':'blast',q.x,q.z,q.r,q.color)
  if(q.mode==='icebreak')s.sound('shatter')
  if(q.mode==='mine7')detonateMine(s,q)
  area(s,q,q.r,q.d,0,2*PI,q.mode==='rebound'?.86:.08,q.mode==='mine7'?'delay':q.mode)
 }
 s.queue=s.queue.filter(q=>q.delay>0)
 for(const [j,g] of s.drones.entries()){
  g.time-=dt
  if(g.orbit){
   const q=endpoint(s,p,PI/2-s.t*2-j*2.39,1.32,.08)
   g.x=q.x;g.z=q.z
  }
  if((g.cd-=dt)>0)continue
  const marked=s.linked.has('lock')&&!(s.lockCd>s.t)&&s.enemies.find(a=>active(a)&&a.lock>s.t&&dist(g,a)<9&&clear(s,g,a))
  const e=marked||nearest(s,g,null,8.75)
  if(!e)continue
  g.a=angle(g,e)
  g.cd=p.res&&s.role.id==='engineer'?.29:.74
  s.fx('beam',g.x,g.z,.082,0x57ffe2,{X:e.x,Z:e.z})
  if(marked){trigger(s,'lock');s.lockCd=s.t+1.4}
  // A Caravan deployable remains the skill device when it follows its owner.
  if((!g.orbit||g.carrier)&&s.role.id==='engineer'&&s.run.tech)chain(s,e,1,27)
  damage(s,e,(g.orbit?13:19)*(has('link')?1.45:1)*(marked?1.5:1),marked?'piercingDevice':'device')
 }
 s.drones=s.drones.filter(d=>d.time>0)
 if(p.res&&(s.proc-=dt)<=0){
  s.proc=.8
  if(s.role.id==='titan'&&p.shield>0){s.fx('wave',p.x,p.z,4.8);area(s,p,4.8,52,0,PI*2,.4,'pulse')}
  if(has('prism')){const e=nearest(s,p);if(e){damage(s,e,64,'pulse');s.fx('beam',p.x,p.z,.12,0xffb145,{X:e.x,Z:e.z})}}
 }
}
function skill(s){
 const {p,role,has}=s,boost=s.run.tech,origin={x:p.x,z:p.z}
 let native
 s.usedSkill=true;p.lastCast=s.t+1.5;combo(s,'skill');p.cd=s.skillMax;p.cast=.55;p.energy-=28;s.sound('active')
 if(has('convert'))p.shield=min(s.shieldMax,p.shield+18)
 if(has('link'))device(s,p,6,true)
 if(has('coil'))chain(s,p,2,23)
 if(has('void'))zone(s,p,'well',3,4.8)
 if(s.pack6)pilotSkill(s)
 else if(role.id==='sniper'){
  const to=endpoint(s,p,p.a,17);s.fx('beam',p.x,p.z,.36,0x55ffef,{X:to.x,Z:to.z,ttl:.37})
  let hit=false
  for(const e of s.targets())if(active(e)&&dot(p,e,p.a)>0&&dist(p,e)<17&&clear(s,p,e)&&abs(dot(p,e,p.a+PI/2))<.7+e.r){
    if(boost&&!hit){chain(s,e,3,54);hit=true}
    damage(s,e,166,'skill')
  }
 }else if(role.id==='engineer'){native=device(s,p,11);s.fx('wave',p.x,p.z,2)}
 else if(role.id==='conduit'){
  const q=endpoint(s,p,p.a,3,.13)
  // Make space for both parts of the ability even under repeated weapon fire.
  while(s.zones.length>(boost?10:11))s.zones.shift()
  const z=zone(s,q,'well',4,5.1)
  s.lens={x:z.x,z:z.z,r:1.75,charges:3,next:0,well:z}
  if(boost)zone(s,q,'ice',4,5.1)
  area(s,p,5,72,0,2*PI,0,'skill')
 }
 else if(role.id==='ghost'){
  p.iframes=max(p.iframes,.54)
  const from={x:p.x,z:p.z}
  for(let i=0;i<20;i++)moveAngle(s,p,.25,p.a)
  if(boost){delayed(s,p,2.4,60,.4,'echoHit');delayed(s,from,2.4,60,.4,'echoHit')}
  s.fx('beam',from.x,from.z,.52,0xe39fff,{X:p.x,Z:p.z,ttl:.4})
  for(const e of s.targets())if(clear(s,from,e)&&dot(from,e,p.a)>-.7&&dist(from,e)<dist(from,p)+1.4&&abs(dot(from,e,p.a+PI/2))<1.38+e.r)damage(s,e,152,'skill')
 }else{
  const titan=role.id==='titan'
  const pull=boost&&!titan,r=pull?6:4.7
  if(pull)for(const e of s.enemies)if(active(e)&&clear(s,p,e)&&dist(p,e)<r+e.r*.72){
   e.slow=1.4
   if(!e.boss)moveAngle(s,e,min(2.6,max(0,dist(p,e)-1.44)),angle(e,p))
  }
  const n=area(s,p,r,titan?110:pull?105:85,0,PI*2,titan?2.3:pull?0:1.4,'skill')
  s.fx('wave',p.x,p.z,r,titan?0xffbc5a:0x78ffdf)
  if(titan){p.iframes=2.6;if(boost)delayed(s,p,5.6,85,.85,'pulse')}
  else p.shield=min(s.shieldMax,p.shield+n*8)
 }
 rigSkill(s,origin,native)
}
function player(s,i,dt){
 const {p,weapon:w}=s
 fade(p,['attack','dash','dashCd','cd','flash','cast','interact','res','iframes','wait','chain','glassCd'],dt)
 p.energy=min(s.energyMax,p.energy+dt*(s.has("battery")?18:13))
 reload(s,dt)
 p.loading=s.kit.loading?1-s.kit.loading/w.reload:0
 const b=s.buffer
 if(!p.wait||p.res&&s.role.id==='titan')p.shield=min(s.shieldMax,p.shield+dt*(s.has("renew")?10.4:5.2)*(p.wait && !s.run.legacyRoute ? .5 : 1))
 let dx=i.x||0,dz=i.z||0,len=hypot(dx,dz)||1
 dx/=len;dz/=len
 const queued=b.point&&!i.auto&&!i.fire&&!i.alt&&!p.attack&&!p.dash&&!s.kit.loading&&
   (b.fire>=s.t||b.alt>=s.t&&p.energy>=s.altCost)
 const aim=queued?b.point:i.auto&&(s.items.find(o=>o.kind==='destroy'&&!o.used&&dist(o,p)<4&&clear(s,p,o))||nearest(s,p))||i.aim
 if(aim)s.aim=aim;else s.aim=null
 if(!p.dash&&(!p.attack||p.shoot||p.attack<p.atkDur*.4)){
   if(aim&&dist(p,aim)>.02)p.a=angle(p,aim)
   else if(dx||dz)p.a=Math.atan2(dx,dz)
 }
 if(b.dash?.until>=s.t&&!p.dashCd&&!p.dash){
   const {x,z}=b.dash
   delete b.dash
   // Carry only valid taps through the cancel, including a dash that
   // became available one tick after the button was pressed.
   for(const k of ['skill','res','fire','alt'])if(b[k]>=s.t)b[k]=max(b[k],s.t+.248)
   p.vx=p.vz=0
   if(p.res&&s.role.id==='ghost')delayed(s,p,2.1,62,.32,'echoHit')
   s.tutorialDash=true
   rigDash(s)
   if(s.pack6&&!s.complete)pilotDash(s)
   if(s.has('flow'))p.energy=min(s.energyMax,p.energy+16)
   if(s.has('wake'))zone(s,p,'ice',2,3.1)
   if(s.linked.has('trip'))coldMine(s)
   else if(s.has('mine'))delayed(s,p,3,62,.6)
   p.crossed=new Set();p.edgeFollowUntil=0
   p.dash=.21;p.dashCd=p.res&&s.role.id==='ghost'?.26:s.dashMax;p.attack=0;p.pending=false;p.evaded=false;p.dir=x||z?Math.atan2(x,z):p.a
   s.fx('wave',p.x,p.z,1.29);s.sound('dash')
 }
 if(p.dash){
  if(!s.peaceful&&!s.complete&&p.dash>0&&(p.trail=(p.trail||0)-dt)<=0){p.trail=.041;s.fx('ribbon',p.x,p.z,.53,p.res?0xffbe53:0x72ffff,{a:p.dir,ttl:.19})}
  const a=p.x,b=p.z
  moveAngle(s,p,dt*17,p.dir)
  // Actual displacement counts in a corridor, not time spent pushing a wall.
  if(s.pack6?.id==='diver'&&!s.complete)pilotStep(s,hypot(p.x-a,p.z-b)*.68)
  if(s.has('needle'))for(const e of s.enemies)if(active(e)&&dist(p,e)<1+e.r&&!p.crossed.has(e)&&clear(s,p,e)){p.crossed.add(e);damage(s,e,48,'dash')}
  return
 }
 // A cleared deck is safe. Ease back to the normal walk near the exit.
 const transit=s.dark9&&s.complete&&!s.lift?1+.21*min(1,max(0,(dist(p,s.door)-3)/3)):1
 const speed=s.speed*transit*(s.has("last")&&p.hp<s.max*.35?1.18:1)*(p.attack&&!p.shoot?.72:1)*(p.slow?.55:1)
 const distance=(s.steer||drive)(s,dx,dz,speed,dt)
 localize(s)
 p.steps+=distance
 if(s.rig)updateRig(s,distance)
 if(s.pack6&&!s.complete)pilotStep(s,distance)
 if(p.steps>=1.45){s.sound('step');p.steps%=1.45}
 if(s.peaceful||s.complete)return
 const holding=b.dash?.combo&&b.dash.until>=s.t&&p.dashCd<=b.dash.until-s.t+.0001
 if(!holding&&b.res>=s.t&&p.charge>=100){
  delete b.res;s.ready=false;s.stats.resonances++;s.proc=0
  if(s.role.id==='engineer')device(s,p,7,true)
  p.res=s.has('halo')?10:7;p.charge=0;s.fx('wave',p.x,p.z,6,0xffbc41);s.sound('resonance')
  if(s.has('auto'))device(s,p,10,false,true)
  rigRes(s)
 }
 if(!holding&&b.skill>=s.t&&!p.cd&&p.energy>=28){delete b.skill;skill(s)}
 const alt=i.alt||b.alt>=s.t,fire=i.fire||b.fire>=s.t
 if(!holding&&!p.attack&&!s.kit.loading&&(fire||alt&&p.energy>=s.altCost)){
  delete b.fire;delete b.alt;delete b.point
  p.heavy=!!alt&&p.energy>=s.altCost
  p.strength=s.power*(p.primed?2:1)*(p.res&&s.has('flame')?1.6:1)*(s.has('focus')&&p.energy>=s.energyMax?1.15:1)*(s.has('last')&&p.hp<s.max*.35?1.4:1)
  spend(s)
  p.primed=false
  if(p.heavy)p.energy-=s.altCost
  p.shoot=!w.arc;p.combo=p.chain?p.combo%3+1:1;p.chain=1.25
  // Only an immediate return cut starts on the far shoulder. A longer
  // break lets the sword drop back to guard. Rig and trail share this bit.
  if(w.id==='blade'&&s.run.edition>=9){
   p.edgeReverse=!p.heavy&&p.combo===2&&s.t<=(p.edgeFollowUntil||0)
   p.edgeFollowUntil=0
  }
  s.tutorialHit=true;p.attack=p.atkDur=w.rate*(p.heavy?1.58:1)*(s.has('rapid')?.86:1)*(s.run.pact==='haste'?.8:1);s.shots++;s.sound(p.heavy&&!p.shoot?'heavy':w.id);if(p.heavy&&p.shoot)s.sound('boost')
  if(s.has('twin')&&s.shots%3===0||p.res&&s.role.id==='sniper'){
   const tracing=s.linked.has('trace')&&aim&&dist(p,aim)>5
   if(tracing)trigger(s,'trace')
   const spike=w.id==='plasma'?9:18
   for(const q of [-1,1])projectile(s,p,p.a+q*.17,18,spike,.156,0x68ffbe,tracing?.92:.62,{friend:true,shot:s.shots,heavy:false,auxiliary:true,...(tracing?{pierce:new Set(),track:.14,focus:{x:aim.x,z:aim.z}}:{})})
  }
  rigFire(s)
  if(p.shoot){pushBack(s);shoot(s,mark,charge,damage)}else p.pending=true
  rigAfter(s)
 }
 if(p.pending&&p.attack<=p.atkDur*.66){strike(s);p.pending=false}
}
// The conductor's lens has three visible segments. It can stop a single round
// per pulse. Beams, melee and environmental pressure remain dangerous.
function absorb(s,v){
 const z=s.lens
 if(!z||!z.charges||z.well.time<=0||z.next>s.t||dist(z,v)>z.r||!clear(s,z,v,.01))return false
 v.time=0;z.charges--;z.next=s.t+.33
 const diverted=s.rig?.style==='catch'
 const gain=max(0,min(s.shieldMax-s.p.shield,diverted?14:8))
 s.p.shield+=gain
 s.stats.absorbed=(s.stats.absorbed||0)+1
 if(diverted){s.p.energy=min(s.energyMax,s.p.energy+10);cue(s,'Противоток','Энергия вместо дуги','#76effd',1.33,1);s.rig.events.catch=(s.rig.events.catch||0)+1}
 else chain(s,z,2,24)
 charge(s,4,'Поглощение')
 s.fx('beam',v.x,v.z,.096,0x88fff1,{X:z.x,Z:z.z,ttl:.18})
 s.fx('wave',z.x,z.z,1.66,0x66eede)
 s.sound('shield')
 cue(s,'Поглощение',gain>.01?'Щит +'+Math.ceil(gain):'Ответный разряд','#93f3ea',.82)
 return true
}
function collisions(s,dt){
 const {p}=s
 const group=s.enemies.filter(active)
 if(!p.dash)group.push(p)
 for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
  const a=group[i],b=group[j],d=dist(a,b),depth=a.r+b.r-d
  if(depth>0&&clear(s,a,b,.01)){
   const u=angle(a,b),share=a.boss?.08:b.boss?.92:.5
   moveAngle(s,a,-depth*share,u);moveAngle(s,b,depth*(1-share),u)
  }
 }
 for(const v of s.bullets){
  if(v.time<=0)continue
  const flying=moveRound(s,v,dt)
  if(v.friend){
   if(flying)for(const e of s.targets())if(e!==p&&active(e)&&dist(e,v)<e.r+v.r){
    if(v.reflected&&clear(s,v,e)){damage(s,e,v.dmg,'return');v.time=0}
    else if(!v.reflected)onImpact(s,v,e,damage,area,mark,charge)
    if(v.time<=0)break
   }
   if(v.capsule&&v.time<=0&&detonate(s,v,area)>0&&mark(s,v.shot))charge(s,1)
  }else if(flying&&s.lens&&absorb(s,v))continue
  else if(flying&&s.rig?.screens.length&&intercept(s,v))continue
  else if(flying&&dist(p,v)<p.r+v.r&&clear(s,v,p,.01)){s.hurt(v.owner,v.dmg,'bullet');if(!v.reflected)v.time=0}
  else if(flying&&s.target&&present(s,s.target)&&dist(s.target,v)<.75&&clear(s,v,s.target,.01)){s.target.hp-=v.dmg;v.time=0}
 }
 s.bullets=s.bullets.filter(v=>v.time>0)
 for(const o of s.warns){
  if(o.owner.death||o.phase&&o.phase!==o.owner.phase){o.time=0;continue}
  if(o.owner.stun>0)continue
  o.time-=dt
  if(o.time>0)continue
  if(inside(o,p)&&(!o.owner.type||o.floor7||clear(s,o,p,.01))){s.hurt(o.owner,o.dmg,o.kind);if(o.slow&&!p.dash&&(!s.protocol8||!p.slow&&!(p.slowGuard>s.t))){p.slow=o.slow;if(s.protocol8)p.slowGuard=s.t+o.slow+.75}}
  if(s.target&&present(s,s.target)&&inside(o,s.target)&&(!o.owner.type||clear(s,o,s.target,.01)))s.target.hp-=o.dmg
  if(o.kind==='line')s.fx('beam',o.x,o.z,o.width*.4,o.color||0xff4a21,{X:o.x+sin(o.a)*o.r,Z:o.z+cos(o.a)*o.r})
  else s.fx(o.kind==='cone'?'slash':'wave',o.x,o.z,o.r,o.color||0xff4821,{arc:o.arc,a:o.a})
 }
 s.warns=s.warns.filter(v=>v.time>0)
 for(const d of s.drops)if(dist(d,p)<1.25){d.used=true;p.shield=min(s.shieldMax,p.shield+10);p.energy=min(s.energyMax,p.energy+13);s.sound('reward')}
 s.drops=s.drops.filter(d=>!d.used)
}
export function tick(s,i={},dt=1/60){
 if(s.done||s.vault||travel(s,dt))return
 remember(s,i)
 if(s.stop>0){
  // A hit pause must not cost a ready dodge, even when it came from
  // a critical shot or a heavy weapon. Accept the next legal tick too.
  if((s.edgePause9||s.run.edition>=9&&!s.p.death&&!s.leaving)&&i.dash&&s.p.dashCd<=dt)s.stop=0
  else if(s.complete&&(i.use||i.tapUse)&&dist(s.p,s.door)<actionRange(s))s.stop=0
  else {s.stop-=dt;return}
 }
 s.edgePause9=false
 const {p}=s
 if(s.leaving){
  p.interact=max(0,p.interact-dt)
  if((s.leaving-=dt)<=0){s.done=s.kind==='vault'?'return':s.peaceful?'terminal':s.failed?'failed':'reward';s.accuracy=Math.floor(100*s.hits/max(1,s.shots))}
  return
 }
 tickDoors(s,dt)
 if(!s.complete&&s.world?.complex&&(s.task==='survive'&&s.world.complex.current.k!=='core'||s.target&&!present(s,s.target)))s.outside=(s.outside||0)+dt
 s.t+=dt;s.popups=s.popups.filter(q=>q.until>s.t);s.shake=max(0,s.shake-dt);p.slow=max(0,(p.slow||0)-dt)
 s.effects=s.effects.filter(f=>(f.time-=dt)>0)
 if(p.death){p.death+=dt;if(p.death>1.23)s.done='death';return}
 if(p.victory)p.victory=p.victory>1.3?0:p.victory+dt
 player(s,i,dt)
 localize(s)
 observe(s)
 if(s.echo&&(s.echo.delay-=dt)<=0){const v=s.echo;s.fx('echo',v.x,v.z,v.r,0xffab5d,{arc:v.arc,a:v.a});area(s,v,v.r,v.d,v.a,v.arc,.2,'echo');s.echo=null}
 for(const q of s.spawns)if((q.time-=dt)<=0&&arrival(s,q)){
  const e=makeEnemy(q.type,q.x,q.z,(1+s.sector*(forms[q.type].boss?.35:.45)+s.level*.085)*(forms[q.type].boss?3.07*(s.level>=7?1.27:1):q.hunt?4.8:(s.sector||s.run.depth?1.32:1.06)),q.elite);attach8(s,e);attachThreat(s,e,q);assumePost(s,e,q);e.hunt=q.hunt;e.watch=q.watch;if(s.level>=4)e.speed*=1+s.level*.032;s.enemies.push(e);s.seen.add(q.type)
 }
 s.spawns=s.spawns.filter(q=>q.time>0)
 if(s.aid7)helpFromShift(s)
 for(const e of s.enemies){
  if(e.death){e.death+=dt;continue}
  fade(e,['stun','flash','slow','kick'],dt)
  if(e.source7)channel(s,e)
  if(e.poison>0){e.poison-=dt;damage(s,e,dt*(s.has('strain')?20:10)*(s.has('spore')&&s.weapon.id==='bio'?1.5:1),'poison')}
  if(e.burn>0&&active(e)){e.burn-=dt;damage(s,e,dt*13,'burn')}
  if(e.watch&&alertPost(s,e))e.watch=false
  if(!e.stun&&active(e)&&!e.watch)updateEnemy(s,e,dt)
 }
 s.enemies=s.enemies.filter(e=>!e.death||e.death<.55)
 if(s.run.node.trial||s.run.node.formation||s.run.node.mutation)tickThreats(s,dt)
 extras(s,dt);collisions(s,dt)
 if(!p.death)goals(s,i,dt)
 if(s.spawns.length)localize(s)
}
function secure(s,failed=false){
 cleared(s)
 s.complete=true;s.failed=failed;s.bullets=[];s.warns=[];s.spawns=[];s.sound('door')
 for(const e of s.enemies)e.death=.01
}
function anomaly(s){
 const {p,sector,t}=s
 s.hazard=t+(s.task==='lasers'?3.45:7.6)
 const hazard={name:['Разгерметизация','Разлом льда','Пыльца сада','Режущий луч','Разрыв времени'][sector]}
 if(sector===3||s.task==='lasers'){
   s.warn(hazard,{kind:'line',x:p.x-8,z:p.z,a:PI/2,r:16,width:1.55,dmg:14,delay:1.15})
 }else if(sector===4){
  for(let j=0;j<2;j++)s.warn(hazard,{kind:'ring',x:p.x,z:p.z,r:1.5+3*j,width:1.95,dmg:15,delay:1.32})
 }else if(sector===2){
  for(let j=-1;j<2;j++)s.warn(hazard,{kind:'circle',x:p.x+j*2.7,z:p.z,r:1.58,dmg:11,delay:1.18})
 }else s.warn(hazard,{kind:'circle',x:p.x,z:p.z,r:sector?2.36:1.68,dmg:10,delay:1.19,slow:sector?2.6:0})
 s.sound('warn')
}
function soundCache(s){
 s.sound('reward')
 const message=s.gift.id?'Найдено • '+s.gift.name:'Капсула вскрыта'
 s.notice=message+(s.run.roam?'':'   /   +45 кр.   +1 ед. данных');s.until=s.t+4.4
 s.fx('wave',s.terminal.x,s.terminal.z,3,0xffcb77)
}
function goals(s,i,dt){
 const {p,task,items}=s
 if(s.buffer.use>=s.t&&!p.interact&&!p.dash){i={...i,use:true,tapUse:true};delete s.buffer.use}
 if(useSite(s,i))return
 if(s.pressed)i={...i,use:false}
 if(s.secret&&!s.found&&present(s,s.secret)&&dist(p,s.secret)<3.15&&!s.pinged){s.pinged=true;s.sound('reward')}
 if(s.secret&&!s.found&&present(s,s.secret)&&dist(p,s.secret)<actionRange(s,true)&&i.use&&!p.interact){
  s.found=true;s.p.interact=.55
  if(s.complete||s.peaceful){s.vault=true;s.sound('door');return}
  s.notice='Тайник  /  +45 кредитов  +1 ед. данных';s.until=s.t+2.35;s.sound('reward')
  s.fx('wave',p.x,p.z,2.4,0xffcf9a);p.interact=.55;return
 }
 if(s.kind==='vault'&&!s.complete){
   if(i.use&&dist(p,s.terminal)<actionRange(s)){
    p.interact=.55;s.items[0].used=true;soundCache(s);secure(s)
   }
   return
 }
 if(s.complete||s.peaceful){
  const gate=s.complete?s.door:s.terminal
  const gap=dist(p,gate)-actionRange(s)
  // A fresh press just outside the active gate survives the last footstep.
  // Never reuse it at another terminal or after turning away.
  const approach=s.dark9&&s.complete&&!s.pressed&&present(s,gate)&&gap<.65&&
    (p.vx*(gate.x-p.x)+p.vz*(gate.z-p.z)>0)
  if(approach&&i.tapUse&&i.use&&gap>=0)s.buffer.exit=s.t+.115
  if(!approach)delete s.buffer.exit
  if((i.use||s.buffer.exit>=s.t)&&present(s,gate)&&gap<0){
   s.leaving=s.dark9?.26:.36;p.interact=.55
   if(s.peaceful)s.sound('terminal',s.terminal)
  }
  return
 }
 if(s.t>s.hazard&&s.kind!=='boss'&&(s.run.depth>0||s.sector>0||task==='lasers'))anomaly(s)
 if(s.enemies.length&&s.t>(s.foot||1.55)){s.sound('monsterStep',s.enemies.find(e=>e.motion&&!e.death)||s.enemies[0]);s.foot=s.t+1.35}
 if(s.target){
  if(s.target.hp<=0)return secure(s,true)
  if(task==='escort'){
   const t=s.t/s.limit
   if(s.world){
    if(!s.target.docked&&(present(s,s.target)||dist(s.target,s.door)<=.82)){
     const q=s.toward(s.target,s.door)
     s.target.heading=Math.atan2(q.x,q.z)
     if(dist(s.target,s.door)>.82)s.move(s.target,q.x*dt*1.35,q.z*dt*1.35)
     dock(s)
    }
   }else{
    s.target.x=s.layout===1?sin(PI*t)*3.65:0;s.target.z=2.4-(s.h+1)*t
    s.move(s.target,0,0)
   }
  }
  if(i.use&&i.tapUse)transfer(s)
 }
 if(['collect','escape','lasers'].includes(task)){
  for(const [j,o] of items.entries())if(!o.used&&present(s,o)&&dist(o,p)<1.85&&i.use&&!p.interact){
    p.interact=.55;o.used=true;s.sound('reward');s.steps++;s.fx('wave',o.x,o.z,2.15);charge(s,12,'Задача');combo(s,'room')
    if(task==='escape'&&j===s.key){s.steps=3;items.forEach(a=>a.used=true)}
    else if(task==='escape'){s.notice='Ячейка пуста';s.until=s.t+1}
  }
 }
 if(s.mission){
  missionTick(s,i,dt,secure)
  if(s.complete||p.death)return
 }else{
  if(s.steps>=3)return secure(s)
  if(s.limit&&s.t-(s.outside||0)>=s.limit)return secure(s,task==='collect'||task==='lasers')
 }
 if(s.level>=7&&s.t>(s.pressure||5.5))stabilizer(s,inside)
 if(s.mission)return
 if(s.kind==='boss'&&(s.climax||s.enemies.some(e=>e.boss&&e.death))){p.victory=.001;return secure(s)}
 if(s.spawns.length||s.enemies.length||remaining(s))return
 if(s.wave<s.waves||s.limit)wave(s)
 else if(!items.length)secure(s)
}
