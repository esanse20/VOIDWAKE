import * as T from '../vendor/three.module.min.js'

// The brightest part of a luminaire is off the walking surface. Keep a
// neutral component on armour even under the ice or inside the furnace.
export const atmospheres=[
 // sunlight, intensity, vector to sun, edge, sky, reflected light, mist, work light
 [0xffe6c6,3.54,[-9,12,-6],0x8ddbef,0xc3deef,0x806454,0x1e3541,0xff8247],
 [0xe3f5ff,3.05,[7,9,-7],0x77daff,0xa4cdff,0x677ba2,0x254661,0xffae6d],
 [0xffdfca,3.17,[-8,10,3],0xbaacff,0xbae9ff,0x9b5566,0x41273e,0xff8649],
 [0xffc196,3.6,[-9,9,-7],0xa7dded,0xd4e8ff,0xa0533f,0x472d28,0xff5d2b],
 [0xffe3c9,3.22,[9,12,-3],0xb8a4ff,0xc4c5ff,0x875890,0x302141,0xff9967]
]
// The same warm accent lamp does double duty in a guardian room.
// No extra dynamic light, shadow map, scene query or gameplay callback.
const reactor=[0xff8a38,0x68ceff,0xfb7398,0xff5d23,0xcb81ff]
const clamp=v=>Math.min(1,Math.max(0,v))
const ease=v=>v*v*(3-2*v)
export function lightRig(root,stat,s,portTint){
 const i=s.sector,world=s.world
 const grid=s.run?.edition>=7&&world?s.run.contour?.grid||0:0
 const air=s.run?.edition>=7&&world?s.run.contour?.spores||0:0
 const [sun,power,vector,edge,sky,ground,mist,work]=atmospheres[i]
 root.fog=new T.FogExp2(mist,world?.0105:.0086)
 const key=new T.DirectionalLight(sun,power)
 const rim=new T.DirectionalLight(edge,world?1.63:1.84)
 const hemi=new T.HemisphereLight(sky,ground,world?1.24:1.13)
 const pulse=new T.PointLight(portTint,13,7.6,1.8)
 const torch=new T.PointLight(work,15,7.1,1.85)
 if(grid>0)torch.color.lerp(new T.Color(0xc3ebff),.79)
 if(grid<0)torch.color.set(0xff754b)
 if(air>=2){rim.color.lerp(new T.Color(0xe384af),.57);root.fog.color.lerp(new T.Color(0x632743),.46)}
 const [dx,dy,dz]=vector
 const side=dx>0?-1:1
 key.position.set(dx,dy,dz)
 rim.position.set(6*side,2.4,6)
 key.castShadow=true
 key.shadow.mapSize.set(1024,1024)
 // The wider battle camera sees a larger shoulder of floor. Keep the
 // same number of texels and slide a bounded window around the pilot.
 const extent=s.arena8?(world?15.6:Math.hypot(s.w,s.h)+.6):14
 Object.assign(key.shadow.camera,{top:extent,bottom:-extent,left:-extent,right:extent,near:.12,far:43})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.00023;key.shadow.normalBias=.027;key.shadow.radius=1.6
 const gate=s.door
 pulse.position.set(gate.x,world?world.floor(gate.x,gate.z)+2.7:2.9,gate.z+.58)
 torch.position.set(-s.w*.69,2.2,-s.h*.15)
 stat.add(hemi,key,key.target,rim,pulse,torch)
 const boss=s.kind==='boss',core=new T.Color(reactor[i]),amber=new T.Color(0xffc662)
 let resolution=1024,indoor=0,alarm=0
 const point=new T.Vector3(),axis=new T.Vector3(...vector).normalize()
 const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),axis).normalize()
 const up=new T.Vector3().crossVectors(axis,right).normalize()
 const delta=new T.Vector3(...vector)
 return {key,hemi,rim,update(t,p,quality,dt,reduced,busy){
   const f=world?world.floor(p.x,p.z):0
   // A global shadow toggle alone can leave a previously compiled material
   // sampling the last map. Keep the count of shadow lights in sync.
   key.castShadow=quality!==0
   const size=quality===3?2048:quality===2?1536:1024
   if(size!==resolution||(!key.castShadow&&key.shadow.map)){
    key.shadow.mapSize.set(size,size)
    key.shadow.map?.dispose();key.shadow.map=null
    resolution=size
   }
   if(world){
    // Slide the light in integral shadow texels to keep the projected edges stable.
    const step=extent*2/size
    point.set(p.x,f,p.z)
    const x=point.dot(right),y=point.dot(up)
    point.addScaledVector(right,Math.round(x/step)*step-x)
    point.addScaledVector(up,Math.round(y/step)*step-y)
    key.target.position.copy(point);key.position.copy(point).add(delta)
   }
   const k=world?.tileAt(p.x,p.z)
   const enclosed=!world||k?.style==='hall'||k?.style==='landing'||k?.style==='room'
   indoor+=(Number(enclosed)-indoor)*Math.min(1,dt*3)
   const emergency=!!(s.target&&s.target.hp<s.target.max*.42&&!s.complete||s.limit&&s.limit+(s.outside||0)-t<9&&!s.complete)
   alarm+=(Number(emergency)-alarm)*Math.min(1,dt*4)
   key.intensity=power*(1-.116*indoor)*(1+grid*.048)
   rim.intensity=1.52+.23*indoor
   const breathe=reduced?0:Math.sin(t*1.76)
   pulse.intensity=(s.complete?21:13)+breathe*1.3
   torch.intensity=(13+alarm*6.4+breathe*1.7)*(1-.2*busy)
   if(world){
    if(grid<0)torch.intensity*=reduced?.87:.87+.19*Math.sin(t*3.67)
    if(grid>0)pulse.intensity+=grid*4
    torch.position.set(p.x-4.1,f+2.9,p.z-3.1)
   }else if(boss){
    const end=s.climax
    let body=end
    if(!body)for(const e of s.enemies)if(e.boss){body=e;break}
    if(!body){torch.intensity=0;return}
    const intro=ease(clamp((2.3-t)/1.07))
    const after=end?clamp((t-end.at)/1.47):0
    const reveal=end||reduced?0:intro*ease(clamp((t-.35)/.78))
    const phase=reduced||body.phaseTime==null?0:ease(clamp(1-(body.age-body.phaseTime)/.78))
    const weak=body.weak?ease(clamp(body.weak*2.7)):0
    const ember=end&&!reduced?Math.sin(Math.PI*Math.sqrt(after))*(1-after):0
    const facing=body.a||0,dist=end?0:Math.min(1.63,(body.r||1)*.86)
    torch.position.set(body.x+Math.sin(facing)*dist,.93+(body.jump||0)+.36*reveal,body.z+Math.cos(facing)*dist)
    torch.color.copy(core).lerp(amber,weak*.59+ember*.38)
    const strength=6.9+reveal*6.8+weak*4.76+phase*6.2+ember*12
    torch.distance=5.84
    torch.intensity=strength*(1-.34*busy)*(1-ease(after))*(quality===0?.81:1)
    // Let the exit take the light back as the core fades.
    pulse.intensity+=6*ease(after)
    rim.intensity+=.39*reveal+.19*phase
   }
 }}
}
