// Dark matter: hook the room's existing rig, damage modes, geometry checks,
// queue, device limit and single-use shot tokens. No independent clock.
import {matter9} from '../data/matter9.js'
import {dist} from './room.js'
import {charge,trigger} from './rhythm.js'
const ids=new Set(matter9.map(m=>m.id))
const {min,max}=Math
const point=o=>({x:o.x,z:o.z})
export function mountMatter(s,helpers){
 if(!(s.run.edition>=9))return
 const items=new Set(s.run.mods.filter(k=>ids.has(k)))
 if(!items.size)return
 const {once,ready,filament,energy,shield,freeze,guard,active,ahead,erase}=helpers
 const {rig:a,p,linked}=s
 const {zone,delayed,device,chain}=a.api
 const has=k=>items.has(k)
 const hit=k=>a.events[k]=(a.events[k]||0)+1
 const pulse=(q,r,d,dt=.22,mode='pulse')=>delayed(s,q,r,d,dt,mode)
 const glow=(q,r=1.5,c=0x9fe5ff)=>s.fx('wave',q.x,q.z,r,c)
 const targets=r=>s.enemies.filter(e=>active(e)&&ahead(s,p,e,r)).sort((x,y)=>dist(p,x)-dist(p,y))
 const tick=(id,value)=>{hit(id);glow(p,1.3,value)}
 const m=a.matter={run:0,stay:s.t,blows:0,heavy:0,shots:0,
  dash(){
   if(has('billow')){
    if(p.slow>0){energy(s,6);p.slow=0}
    tick('billow',0x66daf5)
   }
   if(has('skid')&&m.run>=4){m.run=0;zone(s,p,'lava',2,2.4);hit('skid')}
   if(has('gust')||has('crosswind'))m.launch=point(p)
   if(has('talon')||has('socket'))m.dashUntil=s.t+2
   m.stay=s.t+.2
  },
  dodge(){
   if(has('feint'))m.feint=s.t+2
   if(has('entrance')){charge(s,8,'Затакт');tick('entrance',0xffda73)}
   if(has('airlift')){
    device(s,p,6,true)
    for(const g of s.drones)g.cd=0
    tick('airlift',0x86ebff)
   }
  },
  broken(){
   if(has('canopy')&&once(s,'canopy',8)){guard(s,p,2.45,2,3);hit('canopy')}
   if(has('oasis')&&once(s,'oasis',7))m.returnPath=6
   if(has('lattice')&&once(s,'lattice',7))m.repair=s.t+3
  },
  skill(){
   if(has('bandage')&&p.hp<s.max*.5&&!a.events.bandage){
    p.hp=min(s.max,p.hp+8);tick('bandage',0x9affa6)
   }
   if(has('cellar'))m.skillUntil=s.t+3
   if(has('caretaker')&&device(s,p,4,true))hit('caretaker')
  },
  resonance(){
   m.shots=m.extensions=0
   if(has('spire')){
    chain(s,p,3,32);tick('spire',0xffcb70)
    if(linked.has('spire9')){chain(s,p,4,46);trigger(s,'spire9')}
   }
   if(has('pincer'))for(let i=0;i<2;i++){
    const g=device(s,p,6,true)
    if(g){g.matterBurst=s.t+.28;hit('pincer')}
   }
  },
  fire(){
   if(has('detent')&&a.quick)m.armed=s.t+3
   if(has('overflow')&&!p.heavy&&p.energy>=s.energyMax&&ready(s,'overflow')&&erase(s,p,4,2)){
    once(s,'overflow',3);tick('overflow',0xffde82)
   }
  },
  impact(e,crit,heavy){
   const t=s.t,d=dist(p,e),near=d<=3,far=d>5
   let plus=0
   if(near){
    if(has('pommel')&&once(s,'pommel',2)){energy(s,10);tick('pommel',0x91fdd8)}
    if(has('gouge')&&++m.blows>=(m.nextCut||3)&&once(s,'gouge',.6)){
     m.nextCut=m.blows+3;pulse(e,2.5,32);hit('gouge')
    }
    if(has('bevel')&&heavy&&once(s,'bevel',2)){
     if(linked.has('anvil9')){zone(s,e,'well',2,3.8);trigger(s,'anvil9')}
     pulse(e,3,39,.25,'rebound');hit('bevel')
    }
    if(has('talon')&&m.dashUntil>t&&m.clawAt!==m.dashUntil){
     m.clawAt=m.dashUntil;freeze(s,e);plus+=42;hit('talon')
    }
   }
   if(far){
    if(has('parallax')&&p.cd>0&&once(s,'parallax',2)){p.cd=max(0,p.cd-.6);tick('parallax',0xb7e6ff)}
    if(has('axis')&&heavy&&once(s,'axis',2)){
     if(!filament(s,p,e,.66,46,0x89e2fa,e))plus+=23
     hit('axis')
     if(linked.has('laser9')){pulse(e,2.52,65,.3);trigger(s,'laser9')}
    }
   }
   if(has('tripod')&&t-m.stay>=.6&&once(s,'tripod',3)){zone(s,e,'ice',2,2.69);hit('tripod')}
   if(has('detent')){
    if(m.armed>t&&once(s,'detent',2)){m.armed=0;pulse(e,2.35,44);hit('detent')}
    if(crit)m.armed=t+3
   }
   if(m.feint>t){m.feint=0;pulse(e,2.16,31);pulse(e,2.44,31,.54);hit('feint')}
   if(has('inlay')&&!heavy&&!p.shield&&p.wait>0&&once(s,'inlay',2)){
    p.wait=max(0,p.wait-1);tick('inlay',0x84b9ff)
   }
   if(m.repair>t){
    m.repair=0;shield(s,14);tick('lattice',0x7af6e4)
    if(linked.has('refit9')){shield(s,8);erase(s,p,4,4);trigger(s,'refit9')}
   }
   if(has('dynamo')&&m.walk>=5){m.walk=0;energy(s,12);tick('dynamo',0x99ecff)}
   if(m.skillUntil>t&&heavy){
    m.skillUntil=0;energy(s,16);tick('cellar',0x8de2ef)
    if(linked.has('supply9')){p.dashCd=0;charge(s,10,'Свободный ход');trigger(s,'supply9')}
   }
   if(has('inductor')&&heavy&&p.energy<=25&&ready(s,'inductor')&&device(s,p,5)){
    once(s,'inductor',6);tick('inductor',0xffb274)
   }
   if(has('supercell')&&heavy&&++m.heavy%3===0){
    zone(s,e,'well',2,4);pulse(e,3.6,86,.75);hit('supercell')
   }
   if(has('governor')&&p.res&&m.extensions<3&&++m.shots%4===0){
    m.extensions++;p.res+=.6;tick('governor',0xffca68)
   }
   if(has('rime')||has('asterism')){
    if(m.prevUntil>t&&m.prev!==e){
     if(has('rime')){e.slow=max(e.slow||0,1.5);hit('rime');glow(e,.82)}
     if(has('asterism')&&active(m.prev)&&ahead(s,e,m.prev,Infinity)&&once(s,'asterism',1.4)){
      filament(s,m.prev,e,.49,60,0xeab6ff,e)
      pulse(m.prev,1.5,40);pulse(e,1.5,40);hit('asterism')
     }
    }
    m.prev=e;m.prevUntil=t+2
   }
   if(has('viscosity')&&heavy&&once(s,'viscosity',4)){zone(s,e,'ice',2.5,3);hit('viscosity')}
   if(has('fungus')&&(e.slow>0||e.hp<=e.max*.5)&&once(s,'fungus',3)){
    zone(s,e,'spores',2,2.72);hit('fungus')
    if(linked.has('bloom9')){pulse(e,2.72,54,.45);trigger(s,'bloom9')}
   }
   if(has('tongs')&&heavy&&ready(s,'tongs')){
    if(e.slow>0){
     once(s,'tongs',4)
     for(const x of s.enemies)if(active(x)&&ahead(s,e,x,3))freeze(s,x)
     hit('tongs')
    }else e.slow=1.6
   }
   if(has('plume')){
    const poisoned=e.poison>0
    if((poisoned||m.ember===e&&m.emberUntil>t)&&once(s,'plume',3)){
     zone(s,e,'lava',poisoned?2:1,2.4);hit('plume')
    }
    m.ember=e;m.emberUntil=t+1.5
   }
   if(has('socket')&&m.dashUntil>t&&ready(s,'socket')&&device(s,p,3)){
    once(s,'socket',8);hit('socket');glow(p)
   }
   if(has('flare')&&heavy&&ready(s,'flare')&&device(s,e,4)){
    once(s,'flare',6);hit('flare');glow(e)
    if(linked.has('sentry9')&&m.dashUntil>t){
     filament(s,p,e,.55,54,0xffdb62,e);pulse(e,2.66,50);trigger(s,'sentry9')
    }
   }
   return plus
  },
  kill(e){
   if(has('cleave')&&dist(p,e)<=3&&once(s,'cleave',1)){
    zone(s,e,'ice',2,2.66);pulse(e,2.66,52,2,'icebreak');hit('cleave')
   }
  },
  step(walked){
   if(walked>.001)m.stay=s.t
   m.run=min(4,m.run+walked)
   m.walk=min(5,(m.walk||0)+walked)
   if(m.launch){
    if(has('gust')){
     pulse(p,3,24,.04,'rebound');hit('gust')
     if(linked.has('sail9')){erase(s,p,4,3);zone(s,p,'ice',2,3);trigger(s,'sail9')}
    }
    if(has('crosswind')){
     filament(s,m.launch,p,.84,72,0xffcc68);pulse(p,2,24);hit('crosswind')
    }
    m.launch=null
   }
   if(m.returnPath>0&&(m.returnPath-=walked)<=0){
    shield(s,14);zone(s,p,'ice',2,2.6);tick('oasis',0x72deff)
   }
   if(a.res&&!p.res&&has('beads')){
    for(const q of targets(9).slice(0,3))pulse(q,2.4,43,.4)
    hit('beads')
   }
   if(p.res&&has('syzygy')&&ready(s,'syzygy')){
    const q=targets(10)[0]
    if(q){once(s,'syzygy',1.5);zone(s,q,'well',1.32,3.22);pulse(q,2.41,48,.5);hit('syzygy')}
   }
   if(has('caretaker')&&p.shield<s.shieldMax&&ready(s,'caretaker')&&s.drones.some(g=>g.time>0&&ahead(s,g,p,4))){
    once(s,'caretaker',2);shield(s,4);tick('caretaker',0x69edb1)
   }
   if(has('pincer'))for(const q of s.drones)if(q.matterBurst<=s.t){
    delete q.matterBurst;pulse(q,2.9,40,.17)
   }
  }
 }
}
