// Fixed 4.0 controls and values. Both measured games use exactly this file.
// Derived from tests/pilot.js and tests/choices.js in the original 4.0 release.
// The separate adapter only handles actions that have no equivalent in 4.0.
export function reference(engine){
const {dist,angle,inside,by,modules,linked,maxHP,repair,exchange,inventoryFull,canRisk}=engine
function pilot(s){
 const p=s.p,W=s.weapon
 const live=s.enemies.filter(e=>e.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))
 const e=live[0],to=s.complete?s.door:s.peaceful?s.terminal:s.items.find(o=>!o.used&&o!==s.target)||e
 const i={use:!!to&&dist(p,to)<1.76,res:true}
 if(!to)return i
 const n=s.toward(p,to),d=dist(p,to)
 i.x=n.x;i.z=n.z
 if(s.complete||s.peaceful)return i
 const enemy=to.kind==='destroy'?to:e
 if(!enemy)return i
 i.aim=enemy
 const range=dist(p,enemy),a=angle(p,enemy),foe=to===enemy
 if(foe){
  const reach=W.arc?W.range*.62+enemy.r*.7:6.4
  if(range<reach&&(!s.world||s.lineOfSight(p,enemy))){const u=Math.sin(s.t*1.35)>0?1:-1
   const c=range<reach*.69?-.49:0
   i.x=Math.cos(a)*u+n.x*c;i.z=-Math.sin(a)*u+n.z*c}
 }
 const danger=s.warns.find(o=>o.time<.14&&inside(o,p))||s.bullets.find(b=>!b.friend&&dist(p,b)<1.17)
 if(danger){i.dash=true;i.x=Math.cos(a);i.z=-Math.sin(a)}
 if(range<(W.arc?W.range+enemy.r*.4:14)){
  i.fire=true;i.alt=p.energy>67&&range<3.6
 }
 i.skill=range<(s.role.id==='sniper'?14:4.2)
 return i
}
function deliberate(s){
 const i=pilot(s),{weapon:w,p,kit:k}=s
 if(s.complete||s.peaceful)return i
 i.reload=k.loading>0&&!k.attempt&&p.loading>=.5
 const e=i.aim
 if(!e)return i
 const d=dist(e,p)
 if(!i.dash&&!w.arc&&['scatter','disc'].includes(w.id)&&!s.items.some(t=>!t.used&&t!==s.target)&&d>2.42&&d<6.45){
  const n=s.toward(p,e)
  i.x=n.x;i.z=n.z
 }
 if(s.role.id==='engineer')i.skill=d<8.1
 if(s.role.id==='conduit')i.skill=d<5.24
 if(!i.fire)return i
 const breakable=e.crack>s.t&&d<=w.range+e.r
 let secondary=false
 if(w.id==='plasma')secondary=k.used>=w.cell*.78
 else if(w.id==='rail'||w.id==='scatter'||w.id==='gravity')secondary=d<w.range
 else if(w.id==='disc')secondary=d<=2.86+e.r
 else secondary=d<(w.arc?w.range*1.1:3.72)+e.r
 i.alt=p.energy>=s.altCost&&(breakable||secondary&&p.energy>=s.altCost+(i.skill&&p.cd<.9?29:10))
 if(w.id==='disc'&&d>3.1+e.r)i.alt=false
 return i
}
const base={
 plate:8,renew:8,guard:9,convert:9,pulse:5,mirror:10,wing:5,flow:4,loop:8,
 shatter:5,frost:6,edge:6,rapid:6,motor:6,claw:6,fang:4,phase:7,needle:4,
 drone:7,link:6,prism:6,ruin:4,blood:7,lava:5,twin:6,scope:4,echo:7
}
function weight(r,mods){
 const suit=r.role,g=r.weapon,far=['rifle','rail','plasma','arc'].includes(g)
 let score=0
 for(const m of mods){
  score+=base[m]||3
  if(suit==='engineer'&&['link','motor'].includes(m))score+=3
  if(far&&m==='scope'||!far&&m==='sweep')score+=2
  if(g==='hammer'&&m==='shatter'||g==='arc'&&m==='coil')score+=3
 }
 return score+linked(r,mods).length*6
}
function gain(r,id){
 const missing=maxHP(r)-r.hp
 if(!id)return 0
 if(id==='tech')return 6.7
 if(id==='care')return Math.min(7,missing*.124)+1
 if(id==='tools')return missing>=32&&r.parts<3?6:1.75
 if(id==='energy')return r.charge<34?3:1
 if(id==='funds')return r.credits<50?2.45:.9
 if(id.startsWith('pact-'))return r.difficulty<=3?4:.1
 if(!by(modules,id))return 0
 const score=weight(r,r.mods)
 if(!inventoryFull(r))return weight(r,[...r.mods,id])-score
 return Math.max(...r.mods.map(old=>weight(r,r.mods.map(m=>m===old?id:m))-score))
}
function prepareRoute(r){
 if(r.inventory.includes(r.inventory[0]))r.weapon=r.inventory[0]
 while(maxHP(r)-r.hp>18&&repair(r)){}
 if(!r.cargo?.length)return
 for(const alt of [...r.cargo]){
  if(gain(r,alt)<=0)continue
  const score=id=>weight(r,r.mods.map(m=>m===id?alt:m))
  const old=[...r.mods].sort((a,b)=>score(b)-score(a))[0]
  exchange(r,old,alt)
 }
}
function chooseNode(r,options,bold=false){
 const short=maxHP(r)-r.hp>25
 const score=n=>({repair:short?12:5,shop:r.credits>=85?11:4,anomaly:7,cache:8,signal:7,ruin:7,mini:4,elite:3}[n.kind]||2)+(bold&&canRisk(n)?12:0)
 const n=[...options].sort((a,b)=>score(b)-score(a))[0]
 return [n.id,bold&&canRisk(n)]
}

return {pilot,deliberate,gain,prepareRoute,chooseNode}
}
