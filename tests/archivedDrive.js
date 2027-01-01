// Preserve the 5.0 sentinel movie's exact steering curve for the old
// frame-for-frame assertion. New close-range counters use the live controller.
export function archivedDrive(s,dx,dz,speed,dt){
 const p=s.p,q=1-Math.exp(-dt*(dx||dz?30:42))
 p.vx+=(dx*speed-p.vx)*q;p.vz+=(dz*speed-p.vz)*q
 const oldX=p.x,oldZ=p.z
 s.move(p,p.vx*dt,p.vz*dt)
 return Math.hypot(p.x-oldX,p.z-oldZ)
}
