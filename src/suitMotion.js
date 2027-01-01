import * as T from '../vendor/three.module.min.js'
import {roles,weapons} from '../data/gear.js'
import {recoil as profiles} from './contact.js'
import {animateKit} from './suitKit.js'
import {animateArmament} from './suitArms.js'

const {sin,cos,hypot,sqrt,min,max,exp,abs,atan2,PI}=Math,TAU=2*PI
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion()
const clamp=(v,l=0,r=1)=>max(l,min(r,v))
const mix=(a,b,u)=>a+(b-a)*u
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
const wrap=a=>atan2(sin(a),cos(a))
const mixAngle=(a,b,u)=>wrap(a+wrap(b-a)*u)
// Ровная скорость середины взмаха с коротким разгоном и торможением.
function sweep(x,ramp=.154){
 x=clamp(x)
 return (x<ramp?x*x/(2*ramp):x>1-ramp?1-ramp-(1-x)*(1-x)/(2*ramp):x-ramp*.5)/(1-ramp)
}
const up=V(0,1,0),down=V(0,-1,0),axis=V(),lateral=V(),bend=V(),dir=V(),goal=V(),pole=V()
const upper=Q(),lower=Q(),world=Q(),basis=Q(),attitude=Q(),euler=new T.Euler(0,0,0,'YXZ')
const handShift=V(),offShift=V()
const point=V(),support=V(),socket=V(),delta=V(),pad=V(),handOrigin=V(),handAngle=Q()

// Замкнутое решение для двух костей. Направление локтя/колена задаёт
// полюс, ориентация запястья или подошвы не зависит от угла сгибания.
function reach(a,b,c,target,guide,orientation){
 const origin=a.position,l=-b.position.y,r=-c.position.y
 axis.subVectors(target,origin)
 const d=clamp(axis.length(),.04,l+r-.0002)
 axis.normalize()
 lateral.copy(guide).addScaledVector(axis,-guide.dot(axis))
 if(lateral.lengthSq()<1e-8)lateral.set(1,0,0).addScaledVector(axis,-axis.x)
 lateral.normalize()
 const along=(l*l-r*r+d*d)/(2*d)
 bend.copy(origin).addScaledVector(axis,along).addScaledVector(lateral,sqrt(max(0,l*l-along*along)))
 target.copy(origin).addScaledVector(axis,d)
 upper.setFromUnitVectors(down,dir.subVectors(bend,origin).normalize())
 lower.setFromUnitVectors(down,dir.subVectors(target,bend).normalize())
 a.quaternion.copy(upper)
 b.quaternion.copy(upper).invert().multiply(lower)
 c.quaternion.copy(lower).invert().multiply(orientation)
}
// Нижняя точка накладки вдоль нормали палубы. Проверка нужна
// только вблизи поверхности при глубоком сгибе или смене уклона.
function clearanceAt(mesh,n,q,level){
 point.copy(n).applyQuaternion(basis.copy(q).invert()).multiply(mesh.scale)
 const v=mesh.geometry.attributes.position.array
 let low=1
 for(let j=0;j<v.length;j+=3)
  low=min(low,point.x*v[j]+point.y*v[j+1]+point.z*v[j+2])
 return level+low
}
function clearanceAtShin(h,mesh){
 const n=h.deckNormal,level=h.ground+n.dot(bend)
 return level>.437?1:clearanceAt(mesh,n,lower,level)
}
// Full cycle in rig units, support fraction, heel clearance, compression,
// drive pitch, axial rotation, roll, time constant for directional changes.
// These data are purely visual. World displacement and stance still come
// from the player, including upgrades, knockback and contact with walls.
function walkStyle(cycle,plant,heel,sink,drive,swing,rock,response){
 return {cycle,plant,heel,sink,drive,swing,rock,response}
}
const gaitStyles={
 vanguard:walkStyle(2.51,.355,.281,.076,.209,.191,.088,28),
 sniper:  walkStyle(2.64,.365,.238,.052,.132,.122,.054,29),
 titan:   walkStyle(2.29,.418,.213,.086,.164,.148,.096,18),
 ghost:   walkStyle(2.49,.314,.322,.058,.238,.228,.072,43),
 engineer:walkStyle(2.32,.391,.226,.069,.151,.166,.079,24),
 conduit: walkStyle(2.54,.359,.245,.051,.133,.137,.063,27),
 cryo:    walkStyle(2.58,.371,.262,.064,.157,.157,.067,31),
 marrow:  walkStyle(2.55,.342,.311,.091,.265,.243,.113,36),
 diver:   walkStyle(2.37,.401,.236,.081,.192,.172,.102,20),
 beacon:  walkStyle(2.44,.339,.288,.062,.177,.186,.077,35)
}
function foot(sign,f){
 return {sign,x:sign*f.stance,z:sign*f.lead,y:.111,angle:sign*.115,pitch:0,u:0,park:0,up:false}
}
export function prepareRig(h){
 const f=h.fit
 h.feet=[foot(-1,f),foot(1,f)]
 for(const leg of h.limbs){leg.contact=V();leg.slope=Q()}
 h.walking=false;h.wasLive=false;h.known=false;h.a=0;h.time=0;h.lag=0;h.inDash=false
 h.deckNormal=V(0,1,0);h.ground=0
 h.edges=[{normal:V()},{normal:V()}];h.edgeCount=0
 h.run=0;h.stride=.08;h.strafe=0;h.turn=0;h.dirX=0;h.dirZ=1
 h.brake=0;h.reaction=0;h.rest=0
 h.energy=0;h.guard=0;h.flutter=0;h.coilAngle=.18;h.field=.29;h.heat=0
 h.pose=new Float64Array(6);h.second=new Float64Array(6)
 h.from=new Float64Array(6);h.from2=new Float64Array(6)
 h.swinging=false;h.settled=false;h.useLong=false;h.recover=0;h.sweep=0;h.fromTwist=0
 h.gait=gaitStyles[h.role];h.side=0;h.back=0;h.bodyDrive=0;h.bodyBank=0;h.supportLoad=0
 h.speed=roles.find(r=>r.id===h.role).speed
 h.data=weapons.find(w=>w.id===h.weapon)
}

// Во время опоры храним положение подошвы предыдущего кадра. Обратный
// перенос и поворот корпуса оставляют точку контакта на месте в мире.
// При упоре в стену нет фактического перемещения и шаги прекращаются.
function walk(h,p,dt,t,active,die,dash){
 const f=h.fit,style=h.gait,size=h.base.scale.y,facing=p.a||0,vx=p.vx||0,vz=p.vz||0
 const position=Number.isFinite(p.x)&&Number.isFinite(p.z)
 const known=position&&h.known&&t>=(h.time||0)&&t-h.time<.22
 if(known&&h.time===t&&p.x===h.x&&p.z===h.z&&facing===h.facing)return
 let dx=known?p.x-h.x:position?0:dt*vx,dz=known?p.z-h.z:position?0:dt*vz
 // При резкой смене прицела грудная клетка уже повёрнута на цель,
 // но таз успевает переступить за ней за несколько кадров.
 const turn=h.wasLive?wrap(facing-h.a):0,limit=(6.4+.158*style.response+7.5*smooth(abs(turn)/1.52))*dt
 const da=clamp(turn,-limit,limit),a=h.wasLive?h.a+da:facing
 h.wasLive=position||!!p.preview;h.known=position;h.a=a;h.x=p.x;h.z=p.z;h.time=t
 h.facing=facing;h.lag=wrap(a-facing)
 const actual=hypot(dx,dz)
 if(actual>1.2||dash>0){dx=0;dz=0}
 const length=hypot(dx,dz),speed=dt>0?min(11,length/dt):0
 const x=(dx*cos(a)-dz*sin(a))/size,z=(dx*sin(a)+dz*cos(a))/size
 const smoothing=1-exp(-(.48*style.response+7)*dt),turnRate=dt>0?da/dt:0
 const moving=speed>.12&&active>.05
 h.turn=mix(h.turn,clamp(turnRate/6,-1,1),smoothing*.64)
 h.run=mix(h.run,clamp(speed/h.speed)*active,smoothing)
 if(moving){
  const k=h.walking?1-exp(-(style.response+6)*dt):1
  h.dirX=mix(h.dirX,x*size/length,k);h.dirZ=mix(h.dirZ,z*size/length,k)
 }
 // Backpedalling uses a short reverse roll. A sidestep turns the feet
 // outward and separates the two tracks in depth, including at the
 // transition through a purely lateral direction.
 const gait=h.run
 const kTurn=1-exp(-style.response*dt*.67)
 h.back=mix(h.back,max(0,-h.dirZ),kTurn)
 h.side=mix(h.side,abs(h.dirX),kTurn)
 const side=h.side*h.side
 const toe=h.dirX*(.69+.19*side)*(1-smooth((h.back-.08)/.65)*1.78)
 h.strafe=mix(h.strafe,toe*min(1,gait*3),kTurn)
 h.bodyDrive=mix(h.bodyDrive,h.dirZ*gait,kTurn)
 h.bodyBank=mix(h.bodyBank,h.dirX*gait,kTurn)
 const grade=h.tile?abs((h.tile.gx||0)*dx+(h.tile.gz||0)*dz)/max(.001,length):0
 const stride=mix(1.02,style.cycle,gait)*(1-.13*side-.105*h.back)*(1-min(.23,grade*.74))
 const stance=mix(.582,style.plant+.022*h.back-.026*side,gait)
 if(moving&&!h.walking){
  const first=h.dirX*f.stance+h.dirZ*f.lead
  h.stride=first>0?.58:.08
 }
 if(moving)h.stride=(h.stride+length/(size*stride))%1
 const spread=f.stance*(1-.27*gait)+.178*side*gait
 const lead=f.lead*(1-smooth(gait*3.1))
 const travel=stride*stance*.5
 let parking=h.feet[0].park>0||h.feet[1].park>0
 for(let j=0;j<2;j++){
  const leg=h.feet[j],s=leg.sign
  leg.released=leg.up||leg.park>0
  const localX=leg.x*cos(da)-leg.z*sin(da)-x
  const localZ=leg.x*sin(da)+leg.z*cos(da)-z
  const cx=s*spread*(1-.34*(1-cos(h.strafe))),cz=s*(lead-.127*sin(h.strafe))
  const neutral=s*.115+h.strafe
  leg.x=localX;leg.z=localZ
  if(da)leg.angle=wrap(leg.angle-da)
  if(p.dash>0){
    if(!h.inDash){
     leg.beginX=leg.x;leg.beginZ=leg.z;leg.beginAngle=leg.angle
     leg.beginY=leg.y;leg.beginPitch=leg.pitch
    }
    const depart=smooth((.21-p.dash)/.163)
    leg.x=mix(leg.beginX,cx,depart);leg.z=mix(leg.beginZ,cz,depart)
    leg.pitch=mix(leg.beginPitch,0,depart)
    leg.angle=mixAngle(leg.beginAngle,neutral,depart)
    leg.y=mix(leg.beginY,.111,depart)+.014*(1-depart)
    leg.up=false;leg.park=0
    continue
  }
  if(die>.02||actual>1.2){
    leg.x=cx;leg.z=cz;leg.pitch=0;leg.angle=neutral;leg.y=.111;leg.up=false;leg.park=0
    continue
  }
  if(moving){
    const u=(h.stride+.5*j)%1
    leg.park=0
    if(u>=stance){
     if(!leg.up){
      const offset=min(length/size,stride*(u-stance))
      leg.beginX=leg.x+h.dirX*offset
      leg.beginZ=leg.z+h.dirZ*offset
      leg.beginAngle=leg.angle
      leg.toX=cx+h.dirX*travel;leg.toZ=cz+h.dirZ*travel
      leg.toAngle=neutral
      leg.liftX=h.dirX;leg.liftZ=h.dirZ
     }else if(da){
      // A sharp aim change rotates the basis, not the take-off point.
      const lx=leg.beginX,lz=leg.beginZ,vx=leg.liftX,vz=leg.liftZ
      leg.beginX=lx*cos(da)-lz*sin(da)
      leg.beginZ=lx*sin(da)+lz*cos(da)
      leg.beginAngle=wrap(leg.beginAngle-da)
      leg.liftX=vx*cos(da)-vz*sin(da);leg.liftZ=vx*sin(da)+vz*cos(da)
     }
     leg.up=true
     const phase=(u-stance)/(1-stance)
     // Heel folding peaks early in a forward run, later when retreating.
     // Knee drive then straightens for contact. The horizontal tangent
     // at each endpoint cancels root velocity even with the phase bias.
     const arc=sin(PI*phase),fore=h.dirZ
     const phaseBias=arc*arc*(.105*fore+.025*side*s*h.dirX)*gait
     const lift=sin(PI*(phase+phaseBias))

     // Носок уже ищет опору в последней трети переноса. Новое
     // направление бега в этот момент принимает другая нога.
     const steer=(1-smooth((phase-.36)/.39))*(1-exp(-20*dt))
     leg.toX=mix(leg.toX,cx+h.dirX*travel,steer)
     leg.toZ=mix(leg.toZ,cz+h.dirZ*travel,steer)
     leg.toAngle=mixAngle(leg.toAngle,neutral,steer)
     const progress=smooth(phase-phaseBias*.44)
     // Касательная у отрыва пятки и касания носком гасит скорость
     // корпуса, чтобы и у границы опоры не возникало скольжения.
     const catchUp=(1-stance)*stride*phase*(1-phase)*(1-2*phase)
     const vx=mix(leg.liftX,h.dirX,progress),vz=mix(leg.liftZ,h.dirZ,progress)
     leg.x=mix(leg.beginX,leg.toX,progress)-vx*catchUp
     leg.z=mix(leg.beginZ,leg.toZ,progress)-vz*catchUp
     leg.angle=mixAngle(leg.beginAngle,leg.toAngle,progress)
     const clearance=mix(.075,style.heel,gait)*(1-.31*side-.21*h.back)
     const sweepSide=arc*arc*gait
     leg.x+=sweepSide*s*(.029+.056*side)
     leg.z-=sweepSide*(.045*fore+.049*s*h.dirX)
     leg.pitch=lift*(.109+gait*(.54*fore*cos(PI*phase)+.13*fore+.077*side))
     leg.y=.111+lift*clearance
    }else{
     if(leg.up){
      if(leg.y>.121){
       leg.x=leg.toX-x*size*stride*u/length
       leg.z=leg.toZ-z*size*stride*u/length
      }
      leg.angle=leg.toAngle
     }
     leg.up=false;leg.pitch=0;leg.y=.111
    }
    const offsetX=leg.x-s*f.hip,span=hypot(offsetX,leg.z),limit=1.293*f.leg
    if(span>limit){
      const lift=clamp((span-limit)/.091)
      leg.x=s*f.hip+offsetX*limit/span;leg.z*=limit/span
      leg.y=max(leg.y,.111+.084*lift)
    }
    leg.u=u
  }else{
    // На остановке возвращаем опоры по одной. При медленном развороте
    // первой переступает та нога, у которой закончился запас поворота.
    const off=hypot(leg.x-cx,leg.z-cz)
    if(!leg.park&&(!parking&&(off>.079||abs(leg.angle-neutral)>.34)||leg.up)){
     leg.duration=.09+1.35/style.response;leg.park=leg.duration;leg.beginX=leg.x;leg.beginZ=leg.z;leg.beginAngle=leg.angle
     leg.beginY=leg.y;leg.beginPitch=leg.pitch
     parking=true;leg.up=false
    }
    if(leg.park){
     if(leg.park<leg.duration){
      const startX=leg.beginX,startZ=leg.beginZ
      leg.beginX=startX*cos(da)-startZ*sin(da)
      leg.beginZ=startX*sin(da)+startZ*cos(da)
      leg.beginAngle=wrap(leg.beginAngle-da)
     }
     leg.park=max(0,leg.park-dt)
     const u=1-leg.park/leg.duration,k=smooth(u)
     leg.x=mix(leg.beginX,cx,k);leg.z=mix(leg.beginZ,cz,k)
     leg.angle=mixAngle(leg.beginAngle,neutral,k)
     leg.pitch=mix(leg.beginPitch,0,k)
     leg.y=mix(leg.beginY,.111,k)+sin(u*PI)*.066
    }
  }
 }
 // At a reversal, the landing track can run into the opposite boot.
 // Move only the unweighted leg around the planted one. During flight
 // share the correction, tapering it as the two soles clear one another.
 if(!die&&!dash){
  const right=h.feet[0],left=h.feet[1]
  const moveR=right.released||right.up||right.park>0,moveL=left.released||left.up||left.park>0
  if(moveR||moveL){
   const dx=left.x-right.x,dz=left.z-right.z,dy=left.y-right.y
   const gap=.233*f.wide
   const d=hypot(dx,dz*.85,dy)
   if(d<gap){
    const l=hypot(dx,dz),over=min(.117,gap-d)/max(.001,l)
    const ox=dx*over,oz=dz*over
    if(moveR){right.x-=ox*(moveL?.5:1);right.z-=oz*(moveL?.5:1)}
    if(moveL){left.x+=ox*(moveR?.5:1);left.z+=oz*(moveR?.5:1)}
   }
  }
 }
 h.walking=moving;h.inDash=p.dash>0
}
// Координаты контакта берём с того же наклонного участка, на котором
// стоит герой. На кромке недоступной соседней палубы продолжаем текущую
// плоскость. Длину шага и высоту игровой точки это не меняет.
function slope(h,limb,decks,center,dx,dz,turn){
 const {contact:p,slope:q}=limb
 q.identity()
 if(!center)return
 const size=h.base.scale.y,a=h.a+turn,c=cos(a),s=sin(a)
 const x=h.x+size*(dx*cos(h.a)+dz*sin(h.a)+p.x*c+p.z*s)
 const z=h.z+size*(dz*cos(h.a)-dx*sin(h.a)+p.z*c-p.x*s)
 const adjacent=decks.tileAt(x,z)
 const tile=adjacent&&(!decks.adjacent||adjacent===center||decks.adjacent(center,adjacent))?adjacent:center
 if(!tile.gx&&!tile.gz&&!center.gx&&!center.gz)return
 const floor=center.y+center.gx*(h.x-center.x)+center.gz*(h.z-center.z)
 const y=tile.y+tile.gx*(x-tile.x)+tile.gz*(z-tile.z)
 const gx=tile.gx,gz=tile.gz
 point.set(-gx*c+gz*s,1,-gx*s-gz*c)
 p.y+=(y-floor)/size+limb.sole*(point.length()-1)
 q.setFromUnitVectors(up,point.normalize())
}
// Во внутреннем углу перехода пол задают обе плоскости. Носок
// или клинок могут оказаться на пандусе раньше центра персонажа.
// Плоскость соседнего отсека учитываем только для проходимого стыка.
function rampPlanes(h,decks){
 h.edgeCount=0
 const tile=h.tile
 if(!tile||!decks.adjacent)return
 const reach=2.38
 for(let j=0;j<2;j++){
  const delta=j?h.z-tile.z:h.x-tile.x
  if(abs(delta)<(decks.size||6)*.5-reach)continue
  const side=delta>0?reach:-reach
  const other=decks.tileAt(h.x+(j?0:side),h.z+(j?side:0))
  if(!other||other===tile||!decks.adjacent(tile,other))continue
  const gx=other.gx-tile.gx,gz=other.gz-tile.gz
  if((j?gz:gx)*side<=0)continue
  const edge=h.edges[h.edgeCount++],n=edge.normal.set(-other.gx,1,-other.gz)
  const center=tile.y+tile.gx*(h.x-tile.x)+tile.gz*(h.z-tile.z)
  const next=other.y+other.gx*(h.x-other.x)+other.gz*(h.z-other.z)
  world.setFromAxisAngle(up,h.facing).multiply(h.frame.quaternion)
  point.copy(h.base.position).applyQuaternion(world)
  edge.height=(center-next+n.dot(point))/(n.length()*h.base.scale.y)
  n.normalize().applyQuaternion(world.multiply(h.base.quaternion).invert())
 }
}
function legs(h,die,dash,angle,spin,phase,rise,dx,dz,decks){
 const f=h.fit,{base}=h
 // The belt, the two hip sockets and the visible thigh joints now move
 // together. Solve reach from these updated origins before clamping roots.
 const style=h.gait,weight=h.run*(1-die)*(1-dash)*(spin?.27:1)
 const bearing=cos(TAU*(h.stride+.075))
 h.pelvis.rotation.set(.034*weight,
    weight*style.swing*bearing*h.dirZ+.31*h.strafe-.15*h.turn,
    weight*h.supportLoad*style.rock,'YXZ')
 for(const leg of h.limbs){
   const side=leg===h.limbs[0]?-1:1
   leg.thigh.position.set(side*f.hip,0,0).applyQuaternion(h.pelvis.quaternion)
 }
 const rotation=spin?(phase<.34?-.53*sin(PI*phase/.34):TAU*sweep((phase-.34)/.654,.108)):0
 // Если исход удара заморожен смертью, стопы завершают короткий
 // поворот к опоре. Игровое направление от этого не меняется.
 const turn=die?wrap(rotation)*(1-die):rotation
 const pivot=spin?clamp(1-2*h.run)*(1-die):0
 const sx=sin(angle),sz=cos(angle)
 dx+=pivot*(f.stance*(cos(turn)-1)+f.lead*sin(turn))
 dz+=pivot*(f.lead*(cos(turn)-1)-f.stance*sin(turn))
 dx=mix(dx,0,die);dz=mix(dz,0,die)
 base.rotation.y=turn+h.lag
 const grade=abs(h.tile?.gx||0)+abs(h.tile?.gz||0)
 const support=.738+.157*grade+max(0,f.wide-1)*.243
 const clearance=mix(support,f.fold,die)
 let height=max(mix(rise,f.fold,die),clearance)
 // На подъёмах таз опускается заранее. Часть разгибания остаётся
 // в запасе, чтобы колено не выпрямлялось рывком при каждом шаге.
 const traverse=min(1,2*grade)*h.run*(1-die)
 const limit=clearance+.035-.016*cos(TAU*2*(h.stride-.195))
 height=mix(height,min(height,limit),traverse)
 const lift=spin?sin(PI*phase):0
 const center=h.tile
 const c0=cos(h.a),s0=sin(h.a),normal=h.deckNormal
 const gx=center?.gx||0,gz=center?.gz||0
 normal.set(-gx*c0+gz*s0,1,-gx*s0-gz*c0).normalize()
 if(die>0&&normal.y<.99999){
   // В конце падения весь костюм опирается на тот же склон, что
   // и подошвы. Ладонь и наколенники остаются на поверхности.
   const c=cos(h.lag),s=sin(h.lag)
   point.set(normal.x*c+normal.z*s,normal.y,normal.z*c-normal.x*s)
   basis.setFromUnitVectors(up,point)
   h.frame.quaternion.identity().slerp(basis,die)
   const a=Math.acos(normal.y),scale=sin(a*(1-die))/sin(a)
   normal.set(normal.x*scale,cos(a*(1-die)),normal.z*scale)
 }
 h.ground=dx*normal.x+dz*normal.z
 if(spin)normal.set(normal.x*cos(turn)-normal.z*sin(turn),normal.y,normal.z*cos(turn)+normal.x*sin(turn))
 for(let j=0;j<2;j++){
  const foot=h.feet[j],s=foot.sign,limb=h.limbs[j]
  let x=foot.x-dx*(1-pivot),z=foot.z-dz*(1-pivot)
  x=mix(x,s*(f.stance*.67*sz+.372*sx),dash)
  z=mix(z,s*(.372*sz-f.stance*.67*sx),dash)
  if(spin&&pivot<1){
    const gather=lift*(1-pivot)
    x=mix(x,s*f.hip,gather*.81);z=mix(z,s*.103,gather*.78)
  }
  const px=mix(x,s*f.hip,die)
  const pz=mix(z,-.382,die)
  const liftY=(foot.y-.111+lift*(j?.162:.077*(1-pivot))+dash*(j?.085:.124))*(1-die)
  const pitch=limb.pitch=mix(foot.pitch+dash*(j?-.183:.441)+(j?lift*.31:0),f.toe,die)
  // Две нижние плоскости подошвы. При переходе на носок или пятку
  // меняется и высота голеностопа, и активная точка контакта.
  const c=cos(pitch),sine=sin(pitch)*f.wide
  const supportY=max(.111*c+(pitch>0?.209:-.105)*sine,.097*c+(pitch>0?.236:-.118)*sine)
  const py=max(.111+liftY,supportY+liftY*.52)
  limb.sole=supportY;limb.contact.set(px,py,pz)
  if(die>0){
   limb.slope.setFromUnitVectors(up,normal)
   limb.contact.y+=(supportY-h.ground-normal.x*px-normal.z*pz)/normal.y-supportY
  }else slope(h,limb,decks,center,dx,dz,turn)
  // Ограничиваем высоту таза до решения колена, чтобы в предельной
  // точке разгибания опорная стопа не поднималась над настилом.
  const hip=limb.thigh.position,side=px-hip.x,fore=pz-hip.z
  const extent=2*f.leg-.0005-.021*h.run*(1-die)
  const extension=sqrt(max(.18,extent*extent-side*side-fore*fore))-hip.y
  // При развороте на пандусе задняя нога отрывается чуть раньше.
  // Иначе попытка удержать обе стопы утягивает колено под настил.
  limb.contact.y=max(limb.contact.y,clearance-extension)
  height=min(height,limb.contact.y+extension)
 }
 h.ground+=height*normal.y
 const c=cos(h.lag),s=sin(h.lag)
 base.position.set(dx*c+dz*s,height,dz*c-dx*s).multiplyScalar(base.scale.y)
 rampPlanes(h,decks)
 // На переломе две ноги опираются на разную высоту. Сохраняем
 // место для коленей в конце падения, не приподнимая подошвы.
 if(die&&h.edgeCount){
  let extra=0
  for(let k=0;k<h.edgeCount;k++){
   const edge=h.edges[k],distance=edge.height-height*edge.normal.y
   extra=max(extra,.178-max(0,distance)*.72)
  }
  extra*=die
  height+=extra;h.ground+=extra*normal.y
  base.position.y+=extra*base.scale.y
  for(let k=0;k<h.edgeCount;k++)h.edges[k].height+=extra*h.edges[k].normal.y
 }
 for(let j=0;j<2;j++){
  const foot=h.feet[j],s=foot.sign,limb=h.limbs[j]
  goal.copy(limb.contact);goal.y-=height
  const yaw=mixAngle(foot.angle,angle+s*.19,dash)
  let pitch=limb.pitch
  pole.set(s*.214+sin(yaw),0,cos(yaw)+.22)
  // При глубоком сгибе пятка отрывается чуть раньше и ботинок
  // перекатывается на носок. Повторный расчёт нужен лишь у пола.
  const corner=die>.07&&h.edgeCount
  const attempts=3
  for(let trial=0;trial<=attempts;trial++){
   attitude.setFromEuler(euler.set(pitch,mix(yaw,s*.135,die),0)).premultiply(limb.slope)
   if(h.edgeCount)for(let k=-1;k<h.edgeCount;k++){
    const n=k<0?normal:h.edges[k].normal,offset=k<0?h.ground:h.edges[k].height
    const level=offset+n.dot(goal)
    if(level<.323){
     const under=clearanceAt(limb.shoe,n,attitude,level)
     if(under<0)goal.y-=under/n.y
    }
   }
   reach(limb.thigh,limb.shin,limb.boot,goal,pole,attitude)
   if(trial===attempts)break
   let gap=clearanceAtShin(h,limb.greave)
   for(let k=0;k<h.edgeCount;k++){
    const {normal:n,height:offset}=h.edges[k],level=offset+n.dot(bend)
    if(level<.437)gap=min(gap,clearanceAt(limb.greave,n,lower,level))
   }
   if(gap>-.0002)break
   if(corner){
    goal.z+=min(.084,(.003-gap)*2.8)
   }else{
    const lift=min(.045,(.002-gap)*2)
    goal.y+=lift/normal.y
    pitch+=min(.14,lift/(.245*f.wide))*(pitch<-.03?-1:1)
   }
  }
 }
}

// Метры и углы кисти для замаха, контакта, проводки и окончания.
// Момент контакта повторяет attack <= atkDur * .66 из sim.js. Каждая
// запись задаёт положение [x,y,z] и поворот [рыскание, тангаж, крен].
const guards={
 blade:[-.418,.123,.261,-.884,.298,-.656],
 twins:[-.375,.177,.281,-1.09,.176,-.62],
 left:[.384,.139,.243,.966,.845,.34],
 hammer:[-.158,.217,.343,-1.24,-.382,.183]
}
const cuts=[
 [
  [-.601,.543,.182,-1.202,-.342,.083],[-.12,.364,.543,.018,.036,.14],
  [.149,.261,.429,1.25,.192,.33],[-.083,.236,.412,.616,.188,.35]
 ],[
  [.082,.481,.42,1.449,-.249,.493],[-.136,.415,.544,.143,.09,.133],
  [-.65,.325,.28,-.945,.139,-.289],[-.441,.278,.268,-.819,.116,-.629]
 ],[
  [-.531,.562,.24,-1.2,-.469,-.746],[-.136,.437,.601,.039,.037,-1.24],
  [.088,.21,.439,1.271,.272,-.92],[-.352,.166,.312,-.416,.244,-.97]
 ],[
  [-.509,.487,.249,-1.333,-.191,.006],[-.128,.391,.577,.069,.061,.084],
  [-.213,.374,.551,.349,.102,.056],[-.43,.156,.286,-.722,.145,-.452]
 ]
]
// После паузы между первым и вторым ударом меч успевает опуститься.
// Обратный рез тогда начинается снизу, без скачка через весь корпус.
const upswing=[
 [-.544,.208,.27,-1.286,.372,.14],[-.137,.38,.552,.047,.031,.641],
 [.058,.544,.43,1.187,-.344,.671],[-.409,.281,.259,-.798,.046,-.481]
]
const overhead=[
 [
  [-.247,.793,.422,-.426,-1.358,.014],[-.161,.34,.534,.142,.625,0],
  [-.198,.209,.499,.441,.686,-.12],[-.196,.177,.372,-.911,-.079,.153]
 ],[
  [-.277,.872,.371,-.474,-1.62,.24],[-.166,.294,.54,.128,.825,.015],
  [-.22,.202,.465,.356,.714,-.118],[-.137,.196,.411,-.772,.072,.097]
 ]
]
// Парные серпы чередуют ведущую кисть, на третьем движении сходятся
// в разных плоскостях. Перед круговым ударом расходятся по сторонам.
const rightCuts=[
 [
  [-.43,.261,.287,-1.076,.051,-.362],[-.166,.341,.542,.173,.08,.031],
  [.028,.225,.491,.706,.147,.471],[-.146,.21,.376,.052,.227,.221]
 ],[
  [-.318,.214,.276,-.486,.109,-.241],[-.451,.199,.135,-1.222,.253,-.61],
  [-.499,.173,.035,-1.691,.293,-.536],[-.378,.219,.258,-.932,.067,-.441]
 ],[
  [-.317,.321,.214,-.523,-.092,-.493],[-.193,.477,.581,.201,.064,-.244],
  [-.274,.393,.493,-.416,-.094,-.093],[-.432,.282,.299,-1.107,-.014,-.443]
 ],[
  [-.486,.391,.302,-1.197,-.037,-.37],[-.161,.362,.568,.116,.096,-.047],
  [-.618,.377,.173,-1.355,.018,-.097],[-.412,.228,.243,-1.148,.265,-.447]
 ]
]
const leftCuts=[
 [
  [.407,.23,.197,1.13,.599,.36],[.471,.383,.236,1.332,.079,.253],
  [.409,.324,.213,1.244,.228,.34],[.389,.29,.315,.859,.193,.292]
 ],[
  [.412,.372,.314,.94,.066,.247],[.151,.418,.542,-.145,-.027,-.134],
  [.019,.307,.443,-.719,.149,-.33],[.169,.184,.324,.144,.461,-.163]
 ],[
  [.286,.205,.251,.482,.328,.016],[.164,.242,.566,-.139,.059,.079],
  [.247,.23,.471,.364,.252,.334],[.396,.194,.287,.946,.591,.201]
 ],[
  [.442,.292,.174,1.107,.488,.313],[.396,.348,.372,.495,.161,.157],
  [.621,.378,.181,1.429,.043,.039],[.454,.194,.249,1.134,.517,.29]
 ]
]

function blend(to,a,b,k){
 for(let i=0;i<6;i++)to[i]=mix(a[i],b[i],k)
}
function samplePath(hand,start,path,u,wind){
 if(u<wind)blend(hand,start,path[0],smooth(u/wind))
 else if(u<.34)blend(hand,path[0],path[1],sweep((u-wind)/(.34-wind),.241))
 else if(u<.586)blend(hand,path[1],path[2],smooth((u-.34)/.246))
 else blend(hand,path[2],path[3],smooth((u-.586)/.414))
}
function bladePose(h,p,u,wave,breath,dt){
 const hand=h.pose,left=h.second,guard=guards[h.weapon]
 const hammer=h.weapon==='hammer',dual=h.weapon==='twins'
 const attack=u<1,index=p.heavy?3:((p.combo||1)-1)%3
 if(attack){
   if(!h.swinging||u<h.lastCut||index!==h.cutIndex){
    // Серия продолжается из фактической позиции предыдущего кадра.
    // Возврат обеих кистей в исходную стойку нужен лишь после серии.
    h.from.set(h.settled?hand:guard);h.from2.set(h.settled?left:guards.left)
    h.fromTwist=h.sweep
    h.upswing=!hammer&&!dual&&index===1&&(p.edgeReverse==null?h.from[3]<-.144:!p.edgeReverse)
   }
   const wind=hammer?.19:dual?.122:.166
   const path=hammer?overhead[p.heavy?1:0]:dual?rightCuts[index]:h.upswing?upswing:cuts[index]
   samplePath(hand,h.from,path,u,wind)
   if(dual)samplePath(left,h.from2,leftCuts[index],u,wind)
   const arc=hammer?.27:h.upswing?1:dual?(index===1?-.53:index===2?.073:.542):index===1?-1:index===2?1.04:index===3?.661:1
   const draw=(h.weapon==='blade'?-.451:-.332)*arc
   h.sweep=u<wind?mix(h.fromTwist,draw,smooth(u/wind)):
     u<.34?mix(draw,0,sweep((u-wind)/(.34-wind),.241)):
     u<.586?.529*arc*smooth((u-.34)/.246):
     arc*mix(.529,.172,smooth((u-.586)/.414))
   h.cutIndex=index;h.lastCut=u
 }else{
   if(h.swinging){
     h.from.set(hand);h.from2.set(left);h.fromTwist=h.sweep
     h.recover=1
   }
   const end=hammer?.236:dual?.119:.169
   h.recover=max(0,h.recover-dt/end)
   const k=smooth(h.recover)
   blend(hand,guard,h.from,k)
   h.sweep=k*h.fromTwist
   const extra=h.fit.wide-1
   hand[1]+=(1-k)*(breath*.017+h.run*.054)
   hand[2]+=(1-k)*wave*(hammer?.068:.126)
   hand[4]+=(1-k)*(breath*.025+wave*.094)
   if(!hammer){
    hand[0]-=(1-k)*extra*.26
    hand[3]-=(1-k)*.113*h.run
   }
   if(dual){
    blend(left,guards.left,h.from2,k)
    left[0]+=(1-k)*extra*.23
    left[1]+=(1-k)*(.049*h.run-.011*breath)
    left[2]+=(1-k)*(.078*h.run-.151*wave)
    left[4]-=(1-k)*(.282*h.run+.099*wave)
   }
 }
 h.swinging=attack;h.settled=true
 return h.sweep
}

function rangedPose(h,p,recoil,load,wave,breath){
 const hand=h.pose,w=h.weapon
 const raised=w==='rail'||h.role==='sniper',low=w==='gravity'||w==='disc'
 hand[0]=-.169-.134*(h.fit.wide-1)
 hand[1]=(raised?.423:low?.323:.366)+.014*breath+recoil*.031+.011*wave
 hand[2]=.322-recoil*.043+.014*wave
 if(w==='rail')hand[2]+=.023
 if(w==='bio')hand[1]-=.021*wave
 // Снимаем крен и наклон корпуса с направления излучателя. На боковом
 // шаге линия прицела сохраняется, приклад движется вместе с плечом.
 let angle=-recoil*(p.heavy?.139:.081)+(p.attack||p.previewAim?0:.035)
 let roll=.019*breath-.034*wave
 if(w==='arc')roll+=.107*breath
 if(w==='disc')roll+=.42*recoil
 if(w==='scatter')angle-=.051*recoil
 if(w==='gravity')roll-=.117*breath
 if(load){
  hand[0]+=.019*load;hand[1]+=.078*load;hand[2]+=.021*load
  angle-=.218*load;roll-=.691*load
 }
 world.setFromEuler(euler.set(angle,.457*load-h.lag,roll))
 basis.copy(h.body.quaternion).invert().multiply(world)
 euler.setFromQuaternion(basis)
 hand[3]=euler.y;hand[4]=euler.x;hand[5]=euler.z
}

// Отделяемая ячейка проходит через хват левой кисти. К началу окна
// точного сброса она уже в гнезде, обе руки готовы к немедленному залпу.
function replaceCell(h,progress){
 const cell=h.drive,slot=h.tool.pivot
 cell.position.set(...slot);cell.quaternion.identity()
 if(!progress)return
 const carry=smooth(progress/.086)*(1-smooth((progress-.332)/.088))
 const seat=sin(PI*clamp((progress-.7)/.291))
 if(carry<=0&&seat<=0)return
 const out=sin(PI*smooth((progress-.086)/.246))
 cell.position.x+=.145*out
 cell.position.y-=.271*out
 cell.position.z+=.047*out
 cell.rotation.set(-.219*out,.26*out,-.497*out)
 const reach=Math.max(carry,seat*.512)
 pad.set(.052,-.038,.017).applyQuaternion(cell.quaternion).add(cell.position)
 pad.applyQuaternion(handAngle).add(handOrigin)
 goal.lerp(pad,reach)
 basis.setFromEuler(euler.set(-.029,.13,-.127)).premultiply(cell.quaternion).premultiply(handAngle)
 attitude.slerp(basis,reach)
}
// У каждой способности своя работа плеч, центра тяжести и свободной
// руки. Само действие и все его таймеры по-прежнему принадлежат sim.js.
const skills={
 cryo:{dip:.049,lean:.036,turn:-.253,look:-.136,free:[.37,.719,.433,-.943,.33,-.346]},
 marrow:{dip:.172,lean:.301,turn:-.131,look:.164,free:[.505,.224,.266,.17,.086,-.111]},
 diver:{dip:.159,lean:.121,turn:-.316,look:.039,free:[.192,.43,.619,-1.333,.166,-.334]},
 beacon:{dip:-.018,lean:-.089,turn:.232,look:-.087,free:[.267,.832,.138,.616,.012,-.816]},
 vanguard:{dip:.128,lean:.092,turn:-.169,look:-.052,free:[.197,.567,.563,-.648,.17,-.523]},
 sniper:{dip:.083,lean:.104,turn:-.084,look:-.041},
 titan:{dip:.168,lean:.221,turn:.116,look:.164},
 ghost:{dip:.147,lean:.327,turn:-.284,look:-.114,free:[.539,.274,-.062,-.457,.216,.13]},
 engineer:{dip:.112,lean:.221,turn:.187,look:.278,free:[.314,.149,.577,-1.207,-.232,-.324]},
 conduit:{dip:-.029,lean:-.105,turn:-.312,look:.074,free:[.221,.699,.557,.31,.192,-.712]}
}
const inspect=[.193,.376,.563,-.805,.16,-.537]
const brace=[-.186,.467,.412,-1.231,-.217,.097]
const puncture=[-.263,.263,.583,.104,.116,-.18]
const flank=[.482,.294,-.153,2.214,.274,.25]
function alignHand(h,main,die,dash,win,cast,use){

 const {body,base}=h
 const hand=main?h.pose:h.second,hammer=h.weapon==='hammer'
 const sign=main?-1:1
 let yaw=hand[3],pitch=hand[4],roll=hand[5]
 goal.set(hand[0],hand[1],hand[2])
 if(cast){
  const next=h.role==='ghost'&&!h.gun&&!hammer?(main?puncture:flank):h.role==='titan'&&hammer?brace:null
  if(next){
    goal.lerp(pad.fromArray(next),cast)
    yaw=mix(yaw,next[3],cast);pitch=mix(pitch,next[4],cast);roll=mix(roll,next[5],cast)
  }else if(h.gun&&h.role==='sniper'){
   goal.y+=.037*cast;goal.z+=.048*cast
  }
 }
 if(use&&h.weapon==='twins'&&!main){
   goal.lerp(pad.set(.192,.334,.493),use)
   yaw=mix(yaw,.21,use);pitch=mix(pitch,.284,use);roll=mix(roll,-.557,use)
 }
 if(dash>0){
  if(hammer)pad.set(-.191,.296,.303)
  else if(h.gun)pad.set(-.132,.347,.248)
  else pad.set(.505*sign,.278,-.041)
  goal.lerp(pad,dash)
  yaw=mix(yaw,h.gun?.81:hammer?-1.35:2.28*sign,dash)
  pitch=mix(pitch,h.gun?-.17:hammer?-.354:.187,dash)
 }
 if(win>0){
  goal.lerp(pad.set(hammer?-.223:.416*sign,hammer?.558:.754,.312),win)
  pitch=mix(pitch,hammer?-.74:-.984,win)
  yaw=mix(yaw,h.gun?-.484:sign*1.136,win)
  roll=mix(roll,sign*.166,win)
 }
 attitude.setFromEuler(euler.set(pitch,yaw,roll))
 if(die>0){
  basis.copy(body.quaternion).invert()
  const y=hammer?.378:h.gun?.249:.156
  pad.set(.393*sign,y-base.position.y/base.scale.y,.561).applyQuaternion(basis)
  goal.lerp(pad,die)
  world.setFromEuler(euler.set(.004,sign*1.131,0))
  attitude.slerp(basis.multiply(world),die)
 }
}
function palmAtRamp(h,free=false){
 // В конце падения ладонь и пятка рукояти могут опираться на
 // соседний участок. Переносим опору, не меняя положение персонажа.
 const radius=free?.131:h.weapon==='hammer'?.387:h.gun?.306:.215
 for(let k=0;k<h.edgeCount;k++){
  const {normal,height}=h.edges[k]
  point.copy(normal).applyQuaternion(basis.copy(h.body.quaternion).invert())
  const lift=radius-height-point.dot(goal)
  if(lift>0)goal.addScaledVector(point,lift)
 }
}
function keepClear(h){
 guard(h,h.deckNormal,h.ground)
 for(let i=0;i<h.edgeCount;i++)guard(h,h.edges[i].normal,h.edges[i].height)
}
function guard(h,normal,height){
 // Ограничение касается только ориентации запястья. Рабочий конец
 // не уходит под пол при резком наклоне, падении или смене предмета.
 const {body,tool}=h
 const y=point.copy(goal).applyQuaternion(body.quaternion).dot(normal)+height
 world.copy(body.quaternion).multiply(attitude)
 point.set(0,0,1).applyQuaternion(world)
 const threshold=clamp((tool.radius-y)/tool.muzzle[2],-.999,.999)
 const dot=point.dot(normal)
 if(dot>=threshold)return
 axis.crossVectors(point,normal).normalize()
 if(axis.lengthSq()<.5)axis.set(1,0,0)
 basis.setFromAxisAngle(axis,Math.asin(threshold)-Math.asin(clamp(dot,-1,1)))
 attitude.copy(body.quaternion).invert().multiply(basis).multiply(world)
}
function grasp(limb){
 handShift.copy(limb.hand.position).applyQuaternion(attitude)
 goal.sub(handShift)
 reach(limb.arm,limb.fore,limb.wrist,goal,pole,attitude)
 goal.add(handShift)
}
function arms(h,dash,cast,use,loading,die,win,wave,cut){
 const dual=h.weapon==='twins',hammer=h.weapon==='hammer'
 const main=h.limbs[0],off=h.limbs[1]
 const skill=skills[h.role],two=!!h.support
 const free=skill.free&&!loading?cast:0,activate=max(free,use)
 alignHand(h,true,die,dash,win,cast,use)
 if(die)palmAtRamp(h)
 keepClear(h)
 // Пересечение двух сфер досягаемости. Если второй руке не хватает
 // длины, оружие сдвигается целиком, не отрывая первую руку от хвата.
 if(two){
   socket.copy(h.support.position).applyQuaternion(attitude)
   const radius=2*h.fit.arm-.001
   handShift.copy(main.hand.position).applyQuaternion(attitude).add(main.arm.position)
   offShift.copy(off.hand.position).applyQuaternion(attitude).add(off.arm.position).sub(socket)
   pad.copy(goal)
   for(let i=0;i<2;i++){
    delta.subVectors(goal,handShift).clampLength(0,radius)
    goal.copy(handShift).add(delta)
    delta.subVectors(goal,offShift).clampLength(0,radius)
    goal.copy(offShift).add(delta)
   }
   if(die||activate)goal.lerp(pad,max(die,activate))
 }
 pole.set(-.54,-1,-.497)
 grasp(main)
 if(two){
   handOrigin.copy(goal);handAngle.copy(attitude)
   support.copy(goal).add(socket)
   goal.copy(support)
   if(h.data.cell)replaceCell(h,loading)
 }else if(dual){
   alignHand(h,false,die,dash,win*.84,cast,use)
   if(die)palmAtRamp(h)
   keepClear(h)
 }else{
   goal.set(.34+.03*h.fit.wide,.082+.111*h.run,.173-wave*.326-cut*.243)
   goal.lerp(pad.set(.255,.412,.541),dash)
   attitude.setFromEuler(euler.set(-.119+wave*.34,.11,.08))
 }
 if(!dual){
  if(activate){
   const next=free>use?skill.free:inspect
   goal.lerp(pad.fromArray(next),activate)
   attitude.slerp(basis.setFromEuler(euler.set(next[3],next[4],next[5])),activate)
  }
  if(die){
   basis.copy(h.body.quaternion).invert()
   pad.set(.35,.113-h.base.position.y/h.base.scale.y,.612).applyQuaternion(basis)
   goal.lerp(pad,die)
   attitude.slerp(basis.multiply(world.setFromEuler(euler.set(.23,.36,.19))),die)
   palmAtRamp(h,true)
  }
 }
 pole.set(.596,-1,hammer?-.368:-.475)
 grasp(off)

}

// Кромки хвостового стабилизатора «Призрака» изгибаются в последнем
// шарнире при сближении с полом, в том числе в круговой атаке.
function drift(h,normal,height){
 for(const {s,upper,tip} of h.fins){
  basis.copy(h.pelvis.quaternion).multiply(upper.quaternion).invert()
  const n=point.copy(normal).applyQuaternion(basis)
  pad.copy(upper.position).applyQuaternion(h.pelvis.quaternion)
  const level=height+pad.dot(normal)+tip.position.dot(n)
  if(level>.508)continue
  dir.set(.057*s,-.427,0).applyQuaternion(tip.quaternion)
  const threshold=clamp((.057-level)/dir.length(),-.999,.999)
  const dot=dir.normalize().dot(n)
  if(dot>=threshold)continue
  axis.crossVectors(dir,n).normalize()
  if(axis.lengthSq()<.5)axis.set(1,0,0)
  tip.quaternion.premultiply(basis.setFromAxisAngle(axis,Math.asin(threshold)-Math.asin(clamp(dot,-1,1))))
 }
}
export function poseSuit(h,p,dt,t,reduce=false,decks,kit,light=1){
 const f=h.fit,{body,head}=h,weapon=h.weapon
 const die=smooth((p.death||0)/.91),win=p.victory?smooth(p.victory/.66)*(1-smooth((p.victory-.95)/.35)):0
 const dash=p.dash>0?sin(PI*clamp(p.dash/.21))*(1-die):0
 const angle=wrap((p.dir??p.a??0)-(p.a||0))
 const cast=p.cast>0?sin(PI*clamp(p.cast/.55)):0
 h.useLong=p.interact>0&&(p.interact>.42||h.useLong)
 const useTime=h.useLong ? .55 : .42
 const use=p.interact>0?sin(PI*clamp(p.interact/useTime)):0
 const res=p.res>0?clamp(p.res*4)*(reduce?.8:.89+.11*sin(5*t)):0
 const hit=clamp((p.flash||0)/.23)
 const flash=hit*smooth(.28+(1-hit)*5.3)*(reduce?.56:1)
 const phase=p.attack>0?1-clamp(p.attack/(p.atkDur||h.data.rate)):1
 const active=phase<1,heavy=!!p.heavy,hammer=weapon==='hammer'
 const spin=active&&!h.gun&&heavy&&!hammer
 const action=active?0:cast*(1-die),skill=skills[h.role]
 if(h.known&&Number.isFinite(p.x)){
  if(t<h.time||t-h.time>.22||hypot(p.x-h.x,p.z-h.z)>1.2)prepareRig(h)
  else dt=t-h.time
 }
 dt=clamp(dt||0,0,.1)
 const recoil=h.gun&&active?smooth(phase/.128)*(1-phase)**2*(profiles[weapon]?.rise||1):0
 const loading=h.data.cell?clamp(p.loading||0):0
 const load=loading?sin(PI*clamp(loading/.42))**.91+.216*sin(PI*clamp((loading-.7)/.3)):0
 const pulse=active?(h.gun?(1-phase)**2:sin(PI*clamp((phase-.208)/.294))):0
 h.m.userData.pulse.value.set(hit*(reduce?.108:.35)*light,res)
 const used=h.data.cell&&kit?clamp((kit.used||0)/h.data.cell):clamp(p.heat||0)
 const open=loading>=.42&&loading<=.7&&!kit?.attempt
 h.heat=weapon==='plasma'?used:0
 h.m.userData.cell.value.set(1-used,kit?.boost?1:open?.5:0)
 h.m.userData.feed.value.set(pulse*(reduce?.34:1)*light,loading?sin(PI*loading):0,h.heat)
 h.frame.rotation.set(0,p.preview?p.a||0:0,0)
 h.tile=decks&&Number.isFinite(p.x)&&Number.isFinite(p.z)?decks.tileAt(p.x,p.z):null
 const previous=h.run
 walk(h,p,dt,t,(1-die)*(1-win),die,dash)
 // A planted foot absorbs the impulse first. The clavicles and visor
 // settle at different rates, without shifting contact points or grips.
 const style=h.gait
 const decay=exp(-(.26*style.response+5)*dt)
 h.brake=reduce?0:h.brake*decay+(h.run-previous)*.252
 h.reaction=reduce?0:mix(h.reaction,recoil*.141+flash*.202+dash*.172,1-exp(-27*dt))
 h.rest=reduce?0:mix(h.rest,h.reaction,1-exp(-12*dt))
 const gait=h.run,breath=sin(t*2.85+.22)+.16*sin(t*5.7)
 // Right contact at stride 0. Load the support side and compress early,
 // release into flight and let shoulders trail the counter-turn of the hips.
 const strike=h.stride%.5
 const compression=style.plant*.41
 const loaded=strike<compression?
  mix(.39,1,smooth(strike/compression)):
  strike<style.plant+.048?1-smooth((strike-compression)/(style.plant+.048-compression)):
  .39*smooth((strike-style.plant-.048)/(.5-style.plant-.048))
 h.supportLoad=cos(TAU*(h.stride-compression))
 const swing=cos(TAU*(h.stride+.041))*gait
 const wave=swing*(h.dirZ+.22*h.dirX)
 const prep=active&&!h.gun?sin(phase*PI):0
 const crouch=(heavy?.102:.052)*prep*prep
 const y=f.rise-(.048+.025*h.side+style.sink*loaded)*gait-.181*dash-skill.dip*action-.066*use-.036*flash-crouch+.005*breath
 const dx=-.045*f.sway*h.supportLoad*gait+.022*h.bodyBank+.08*dash*sin(angle)-.016*flash
 const dz=.036*h.bodyDrive+.029*prep+.026*dash*cos(angle)
 legs(h,die,dash,angle,spin,phase,y,dx,dz,decks)
 h.tile=null
 const cut=h.gun?0:bladePose(h,p,phase,-wave,breath,dt)
 const steady=h.gun&&active?.51:hammer?.67:1
 const twist=(h.gun?-.386:hammer?-.136:0)+cut-style.swing*(.8*wave+.15*swing*h.dirX)*steady-.093*h.turn+skill.turn*action
 const lean=f.lean+.013*breath-(h.reaction-h.rest)*.37+h.brake*h.dirZ*.65+style.drive*h.bodyDrive*(1-.48*h.back)+style.sink*.58*(loaded-.5)*gait+prep*(heavy?.197:.142)+.44*dash*cos(angle)-.217*flash-.093*recoil+.228*use-.089*win+skill.lean*action
 // Aim is still resolved after the torso, from the actual support socket.
 const roll=(h.weapon==='blade'?cut*.155:0)-.185*h.bodyBank+.43*style.rock*gait*h.supportLoad-.114*flash+.086*die-.41*dash*sin(angle)-.065*h.turn
 body.rotation.set(mix(lean,1.09,die),twist*(1-die)-h.lag,roll,'YXZ')
 head.rotation.set(-.047-.66*lean+.146*flash+.097*load+.172*use+h.rest*.36-h.brake*.21+skill.look*action+.41*die-.102*win,-twist*.79+.052*sin(t*1.357)*(1-gait)+.13*h.turn,-.033*breath+.088*gait*h.dirX-.053*load-.043*action,'YXZ')
 if(h.gun)rangedPose(h,p,recoil,load,wave,breath)
 arms(h,dash,action,use,loading,die,win,-wave,cut)
 animateArmament(h,p,dt,phase,pulse,reduce)
 animateKit(h,t,dt,dash,cast,res,reduce,p,die)
 if(h.fins){
  drift(h,h.deckNormal,h.ground)
  for(let k=0;k<h.edgeCount;k++)drift(h,h.edges[k].normal,h.edges[k].height)
 }
}
