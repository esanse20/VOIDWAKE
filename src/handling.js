// Combat is stepped at 60 Hz. These limits never read rendering settings.
const {min,max,exp,abs,hypot}=Math
export function drive(s,x,z,speed,dt){
 const p=s.p
 const prior=hypot(p.vx,p.vz)
 const brake=!x&&!z
 const reversing=(x*p.vx+z*p.vz)<-.08
 // Fast first step. Ease into a run, brake harder on reversal than on release.
 const k=brake?54:reversing?64:prior<speed*.42?49:35
 const blend=1-exp(-dt*k)
 p.vx+=(x*speed-p.vx)*blend;p.vz+=(z*speed-p.vz)*blend
 if(abs(p.vx)<.008)p.vx=0
 if(abs(p.vz)<.008)p.vz=0
 const a=p.x,b=p.z
 s.move(p,p.vx*dt,p.vz*dt)
 const dx=p.x-a,dz=p.z-b
 // Cancel only the component stopped by the wall. Keep tangent steering.
 if(dt>0&&abs(dx)<abs(p.vx*dt)*.15)p.vx=dx/dt
 if(dt>0&&abs(dz)<abs(p.vz*dt)*.15)p.vz=dz/dt
 return hypot(dx,dz)
}
// Only a fresh press crosses a dash. Holding or releasing a repeat key must
// never create an extra shot. A new attack replaces the pending trigger.
export function queueActions(s,i){
 const b=s.buffer,t=s.t,p=s.p
 if(i.dash)b.dash={until:t+.13,x:i.x||0,z:i.z||0}
 const starts=b.dash?.until>=t&&p.dashCd<=Math.min(.115,b.dash.until-t)&&!p.dash
 const slip=starts ? .21+p.dashCd : p.dash||0
 if(starts&&(i.skill||i.res||i.tapFire||i.tapAlt))b.dash.combo=true
 const through=slip>0?slip+.052:0
 if(i.skill)b.skill=t+max(.14,through)
 if(i.res)b.res=t+max(.13,through)
 if(b.point&&!(b.fire>=t||b.alt>=t))delete b.point
 if(i.tapFire||i.tapAlt){
  // A tap can outlive a short hit pause or a recovery animation.
  // Remember a point, never a live enemy reference or a changing ray.
  if(i.pointerTap&&i.aim&&!i.auto)b.point={x:i.aim.x,z:i.aim.z}
  else delete b.point
  if(!i.tapAlt)delete b.alt
  if(!i.tapFire)delete b.fire
  if(i.tapFire)b.fire=t+max(.125,through)
  if(i.tapAlt)b.alt=t+max(.125,through)
 }
 if(i.tapUse)b.use=t+.14
 if(i.reload)b.reload=t+.12
}
export function readyText(s,id){
 const p=s.p,active=!s.peaceful&&!s.complete
 if(id!=='dash'&&!active)return ['Путь','travel']
 const skill=id==='skill',dash=id==='dash',key=dash?'dash':skill?'skill':'res'
 const pending=(dash?s.buffer.dash?.until:s.buffer[key])>=s.t
 const cd=dash?p.dashCd:skill?p.cd:p.res
 if(!dash&&(p.dash||s.buffer.dash?.combo&&s.buffer.dash.until>=s.t)&&pending)return ['В очереди','queued']
 if(cd>0)return [pending&&id!=='ultimate'?'В очереди':max(.1,cd).toFixed(1)+' с',pending&&id!=='ultimate'?'queued':'cool']
 if(skill&&p.energy<28)return ['Ещё '+Math.ceil(28-p.energy)+' эн.','cool']
 if(id==='ultimate'&&p.charge<100)return [Math.floor(p.charge)+'%','cool']
 return [dash?'':skill?'28 эн.':'Готов','ready']
}
