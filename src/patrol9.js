import {native9} from '../data/darkBeasts9.js'
const {abs,min,max,cos,sin,atan2,hypot,PI}=Math
const dist=(u,v)=>hypot(u.x-v.x,u.z-v.z)
const at=(q,a,r)=>({x:q.x+sin(a)*r,z:q.z+cos(a)*r})
const up=e=>e.hp>0&&!e.death&&!e.watch

// Opening pair, mission target and declared formation keep their contracts.
// Each sector rotates native specialists without a new random stream.
export function patrol9(s,plan,j,old){
 if(j<2||j%2||j>8)return old
 const group=native9[s.sector]
 const start=(plan.first?0:s.director.index+s.run.depth)+s.wave-1
 const first=start+(j-2)/2
 for(let k=0;k<4;k++){
  const id=group[(first+k)%4]
  if(!plan.record.types.includes(id))return id
 }
 return old
}
export function density9(s,base){
 if(base===3)return s.kind==='mini'?6:5
 const elite=s.kind==='elite'||s.run.risk
 return elite?(base===6?12:base===5?10:8):(base===6?10:base===5?8:7)
}
export const endgame9={
 sentinel:['wheel','presses','clamps','split','cleave','gun','slam','clamps'],
 mother:['bloom','petals','corolla','veil','brood','frost','bloom'],
 remnant:['rush','pincer','leap','pulse','cleave','wheel','rush'],
 heart:['freeze','fault','slag','coast','eruption','wheel','fault'],
 horizon:['record','rift','syzygy','split','leap','wheel','veil','record']
}
// Ordinary, full-length tells. Follow-up strikes commit at cast time, too.
export function guardian9(e,p,mark){
 const {a,windMax:t}=e
 switch(e.action){
  case 'clamps':
   for(const side of [-1,1])mark('line',{a:a+.33*side,width:1.04,r:19})
   mark('line',{width:1.24,delay:t+.63,r:21});break
  case 'corolla':
   for(let i=0;i<5;i++)mark('circle',{...at(p,2*PI*i/5+a,3.54),r:1.49})
   mark('circle',{x:p.x,z:p.z,r:1.69,delay:t+.68});break
  case 'pincer':
   mark('cone',{arc:2.56,r:4.15})
   mark('ring',{width:1.66,r:5.24,delay:t+.61});break
  case 'slag':
   mark('circle',{x:p.x,z:p.z,r:1.73})
   for(const side of [-1,1])mark('line',{...at(e,a+PI/2,side*2.83),width:2.95,r:22,delay:t+.62})
   break
  case 'syzygy':
   mark('ring',{r:dist(p,e),width:1.92})
   for(const side of [-1,1])mark('line',{a:a+side*.24,width:1.21,r:19,delay:t+.68})
   break
  default:return false
 }
 return true
}
// Shots use the same fixed azimuth for preview and release in intents.js.
export function darkFan(e,d,fan){
 const {a,dmg}=e
 switch(e.type){
  case 'riveter':
   fan(2,.54,7.24,dmg,.13,d.glow)
   fan(1,0,4.27,dmg+3,.235,0xff9832);break
  case 'thistle':fan(5,.46,5.63,dmg,.16,d.glow);break
  case 'auger':
   for(const k of [-1,1])fan(2,.29,5.72,dmg-4,.14,d.glow,a+k*.74)
   break
  case 'quasar':
   fan(5,.59,4.65,dmg,.196,d.glow)
   fan(4,.59,7.47,dmg-3,.12,0xffbe61);break
 }
}
function partner(s,e){
 let best,score=0
 for(const n of s.enemies){
  if(n===e||!up(n)||n.boss||n.type==='tether'||n.type==='warden'||dist(n,e)>4.95||s.lineOfSight&&!s.lineOfSight(n,e,.09))continue
  const k=2-n.hp/n.max+(n.elite?.25:0)
  if(k>score){best=n;score=k}
 }
 return best
}
export function windDark(s,e,p,mark,valid){
 const {a,windMax:t,side}=e
 const sideOf=(o,r)=>at(o,a+PI*.5,r)
 const spot=(q,r,wait=0,more)=>mark('circle',{x:q.x,z:q.z,r,delay:t+wait,...more})
 const chill={slow:.8,color:0xdf86ff}
 const belt=(q,r,width,wait=0,more)=>mark('ring',{x:q.x,z:q.z,r,width,delay:t+wait,...more})
 const aim=(q,b,r,width,wait=0,more)=>mark('line',{x:q.x,z:q.z,a:b,r,width,delay:t+wait,...more})
 const sweep=(angle,r,arc,wait=0)=>mark('cone',{a:angle,r,arc,delay:t+wait})
 const dash=(r,w)=>{e.lunge=min(r,dist(e,p)+.76);aim(e,a,e.lunge,w)}
 switch(e.type){
  case 'shunt':dash(4.85,1.05);spot(e,1.41,.4);break
  case 'scaffold':sweep(a,2.52,2.11);aim(at(e,a,2.26),a,2.3,1.89,.5);break
  case 'razor':sweep(a+side*.42,2.28,1.47);sweep(a-side*.58,2.58,1.63,.43);break
  case 'skater':
   for(const k of [-1,1])aim(sideOf(e,k*1.12),a,8.52,1.09,0,chill)
   break
  case 'cairn':
   for(let i=-1;i<=1;i++)spot(sideOf(p,i*side*1.79),1.04,(i+1)*.177,chill)
   break
  case 'bellows':belt(e,2.73,1.36,0,chill);belt(e,5.36,1.92,.58,chill);break
  case 'narwhal':dash(6.14,1.18);spot(at(e,a,e.lunge),1.71,.42,chill);break
  case 'tether':{
   const n=e.ally9=partner(s,e)
   const source=n||e
   aim(source,atan2(p.x-source.x,p.z-source.z),dist(p,source)+1.4,1.24)
   if(n)s.fx('beam',e.x,e.z,.07,0xffdf63,{X:n.x,Z:n.z,ttl:t})
   break
  }
  case 'vesicle':spot(p,1.26);spot(at(p,a,-2.36),1.04,.43);break
  case 'thistle':belt(e,4.44,1.2,.39);break
  case 'stamen':
   for(const k of [-1,1])aim(at(p,a+k*.8,-2.04),a+k*.8,4.08,1.04)
   break
  case 'kiln':
   for(let i=-1;i<=1;i++)aim(sideOf(e,i*side*1.61),a,9.33,1.43,(i+1)*.25)
   break
  case 'hoist':spot(p,1.48);belt(p,2.66,1.42,.65);break
  case 'auger':dash(5.89,1.25);break
  case 'breaker':
   for(const k of [-1,1])aim(sideOf(e,k*1.8),a,5.06,1.98)
   aim(e,a,5.06,1.75,.65);break
  case 'phantom':{
   const q=at(p,a+side*PI*.52,3.08)
   if(valid(q)){e.warp=q;s.fx('wave',q.x,q.z,1.12,0xf677de,{ttl:t});spot(q,1.2,.54)}
   aim(e,a,8.14,.91);spot(e,1.63,.37);break
  }
  case 'orrery':
   spot(p,1.16)
   for(let j=1;j<=3;j++)spot(at(p,a+j*1.71*side,1.31+.51*j),1.09,.21*j)
   break
  case 'eclipse':
   belt(p,2.35,1.42);spot(p,1.51,.73);break
 }
}
export function darkRelease(s,e,call){
 switch(e.type){
  case 'scaffold':e.weak=1.57;s.fx('spark',e.x,e.z,1.08,0xffbc68);break
  case 'tether':{
   const n=e.ally9;e.ally9=null
   if(n&&up(n)&&dist(n,e)<5.22&&(!s.lineOfSight||s.lineOfSight(n,e,.09))){
    n.protected=2.24;n.source7=e
    s.fx('wave',n.x,n.z,n.r+.35,0xffcf48)
   }
   break
  }
  case 'vesicle':if(e.cycle<2)call('shunt',e.a+e.side*1.72,3.36);break
  case 'skater':case 'razor':case 'kiln':case 'orrery':case 'narwhal':case 'breaker':e.side*=-1;break
 }
}
// Keep turn/step accents on the same live velocity as collision and pursuit.
// A committed direct route takes priority over feints in narrow passages.
export function accent9(e,dir,range){
 if(e.post?.loop?.direct)return dir
 let speed=1,swerve=0
 const t=e.age,u=e.stride
 switch(e.type){
  case 'shunt':speed=.68+.74*abs(sin(t*4.73));break
  case 'riveter':speed=cos(t*5)>0?1.26:.69;break
  case 'scaffold':speed=.55+.82*abs(sin(u*.97));break
  case 'razor':swerve=.46*sin(t*4.71);speed=range<3.12?1.13:.94;break
  case 'skater':swerve=.49*cos(2.84*t);break
  case 'cairn':speed=sin(4.87*t)>.34?.28:1.34;break
  case 'bellows':speed=1+.38*cos(t*3.47);break
  case 'narwhal':speed=.82+.48*max(0,sin(u*1.54));break
  case 'tether':swerve=.29*cos(t*1.55);break
  case 'vesicle':speed=.46+.97*abs(sin(t*1.36));break
  case 'thistle':swerve=.37*sin(t*3.34);break
  case 'stamen':speed=.44+1.36*max(0,sin(t*5.91));break
  case 'kiln':swerve=.17*e.side;break
  case 'hoist':speed=.32+1.04*abs(cos(u*.71));break
  case 'auger':speed=.96+.28*sin(u*2.26);break
  case 'breaker':speed=.59+.71*abs(sin(u*1.78));break
  case 'phantom':speed=cos(t*5.47)>.53?1.56:.72;break
  case 'orrery':swerve=.44*sin(u*.51);break
  case 'quasar':speed=1.03+.49*sin(t*2.37);break
  case 'eclipse':swerve=.25*sin(t*1.09);speed=range<5.68?.73:1.18;break
 }
 const x=dir.x+dir.z*swerve,z=dir.z-dir.x*swerve
 return {x:x*speed,z:z*speed}
}
