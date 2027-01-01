// One index for the hand, muzzle, material response and camera impulse.
// Travel and damage never read the camera or any of the user's FX sliders.
const {hypot,abs,min,max,sin,cos,PI}=Math
const pitch=(size,rise,back,duration,spark,weight)=>({size,rise,back,duration,spark,weight})
export const recoil={
 blade:pitch(.74,.82,.078,.132,0x6ffff1,1.26),
 twins:pitch(.45,.51,.035,.077,0xc0adff,.68),
 hammer:pitch(1.34,1.56,.161,.161,0xffbc53,1.54),
 rifle:pitch(.61,.91,.032,.097,0x76fff7,.76),
 scatter:pitch(.91,1.58,.135,.154,0xffaf55,1.23),
 rail:pitch(1.11,1.4,.155,.187,0xffd681,1.44),
 plasma:pitch(.39,.5,.017,.065,0xff78b0,.5),
 arc:pitch(.69,.7,.044,.116,0x80baff,.88),
 bio:pitch(.52,.63,.039,.127,0xc7f678,.69),
 gravity:pitch(.68,1.11,.095,.193,0xba8dff,1.18),
 disc:pitch(.7,.82,.057,.12,0xa9d9ff,1.02)
}
const frames=new Set(['suit','orb','cutter','mortar','coil','sentinel','heart','scribe'])
const tissue=new Set(['hive','morph','leaper','maw','mother','spider'])
const sparks={metal:0xffbd79,plate:0xa2e6ff,spore:0xa4eb68,fiber:0xff8164,ice:0x9beaff}
export function matter(e,t){
 if(e.frozen>t)return 'ice'
 if(e.protected||e.type==='shell'&&!e.weak||e.elite&&!e.weak)return 'plate'
 return frames.has(e.type)?'metal':tissue.has(e.type)||e.poison>0?'spore':'fiber'
}
export function pushBack(s,weight=1){
 const spec=recoil[s.weapon.id]
 if(!spec)return
 const p=s.p,a=p.a
 s.kick7={t:s.t,x:-sin(a),z:-cos(a),amplitude:spec.back*weight*(p.heavy?1.32:1),duration:spec.duration}
}
export function kickAt(s){
 const k=s.kick7
 if(!k)return 0
 const f=(s.t-k.t)/k.duration
 if(f<0||f>=1)return 0
 return k.amplitude*cos(f*PI*1.52)*(1-f)**2
}
export function contact(s,e,direct,critical,heavy,shot,origin){
 const hit=matter(e,s.t)
 const a=origin?.vx!=null?Math.atan2(origin.vx,origin.vz):Math.atan2(e.x-s.p.x,e.z-s.p.z)
 const scale=direct?(recoil[s.weapon.id]?.weight||1):.83
 const strength=min(1.8,scale*(heavy?1.2:1)*(critical?1.44:1))
 // A pellet pattern produces a single physical recoil, not seven snaps.
 if(direct&&e.struck?.shot===shot&&s.t-e.struck.at<.11){
  if(critical)e.struck.strength=max(e.struck.strength,strength)
  return
 }
 if(direct||!(e.struck?.at>s.t-.09))e.struck={a,at:s.t,shot:direct?shot:-1,strength,
   impact:direct&&(heavy||critical||s.weapon.id==='hammer'||s.weapon.id==='blade'&&s.p.combo===3)}
 const r=min(.7,(e.r||.45)*.62),x=e.x-sin(a)*r,z=e.z-cos(a)*r
 s.fx('spark',x,z,.56+.42*strength,sparks[hit],{material:hit,a:a+PI,energy:strength,ttl:hit==='plate'?.165:.235})
 s.sound('hit',e,hit)
}
// Direction is stored in world space so the animation stays on the struck
// side as the actor turns. The collision capsule and feet remain planted.
export function flinchAt(e,t){
 const pulse=e.struck
 if(!pulse)return 0
 const age=t-pulse.at
 if(age<0||age>.23)return 0
 // At hit-stop the clock is frozen exactly at age zero. Give the
 // torso some immediate compression and a small damped return.
 if(pulse.impact){
  const u=min(1,age/.053),v=max(0,(age-.053)/.177)
  return pulse.strength*(age<.053?.42+.58*sin(u*PI*.5):cos(v*PI)*((1-v*v)**2))
 }
 return pulse.strength*(age<.046?sin(age*34.15):cos((age-.046)*13.3)*(1-(age-.046)/.184)**2)
}
export function ricochet(s,v,x,z,a){
 if(!v.friend||!s.fx||s.scuff>s.t)return
 s.scuff=s.t+.055
 s.fx('spark',x,z,.66,0xffca73,{material:'metal',a:a+PI,energy:.85,ttl:.172})
 s.sound('metal',{x,z})
}
