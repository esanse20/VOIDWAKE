// Shared hardware for deck instruments, service pedestals and the express lift.
import * as T from '../vendor/three.module.min.js'
import {kit} from './deckKit.js'
import {frame,sides,tau,ink,seal,graphite,steel,nickel,copper,glass} from './stationHull.js'
const {cos,sin}=Math

export function motor(ctx,x,y,z,draw,step){
 const g=new T.Group()
 ctx.stat.add(g);g.position.set(x,y,z)
 const b=kit(g)
 draw(frame(b))
 const material=b.finish(ctx.pilot)
 ctx.animated.push((t,p,dt,reduced,quality,busy=0)=>step(g,material,reduced?0:t,dt,reduced,busy))
 return g
}
export function stand(F,r,c){
 F.turn(0,0,0,[[.016,r],[.079,r,seal],[.136,r*.854,steel],[.139,r*.77,copper],
  [.181,.72*r,graphite],[.213,.68*r,c],[.214,0,ink]],10)
}
export function pad(F,signal,express=false){
 const kind=express?copper:steel
 F.turn(0,0,0,[[.012,1.19],[.036,1.216,ink],[.089,1.097,kind],[.089,.95,seal],
   [.112,.854,graphite],[.114,.816,signal],[.109,.71,nickel],[.104,.614,glass],[.104,0,glass]],16)
 for(let k=0;k<6;k++){
  const a=k*tau/6,U=sin(a)*1.092,D=cos(a)*1.092
  F.rim(nickel,0,.119,0,.694,.058,0,a+.104,.782,5)
  F.rim(signal,0,.124,0,1.24,.043,0,a+.14,.614,5)
  F.box(graphite,U,.147,D,.321,.171,.318,a)
  F.box(kind,U,.223,D,.246,.128,.288,a)
  F.box(signal,U,.298,D,.146,.039,.183,a)
 }
 for(let q of sides){
  F.box(signal,q*.191,.123,express?.083:-.19,.47,0,.087,-q*.568)
  if(!express)F.box(signal,q*.191,.124,.189,.47,0,.087,q*.568)
 }
}
