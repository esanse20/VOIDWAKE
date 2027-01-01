import * as T from '../vendor/three.module.min.js'
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js'
import {coating} from '../data/coatings.js'
import {glaze} from './ceramic.js'
import {joint,palettes} from './suitForge.js'
import {patterns,buildSuit} from './suitHull.js'
import {armament,armDefinition} from './suitArms.js'
import {equipment} from './suitKit.js'
import {prepareRig,poseSuit} from './suitMotion.js'

const rigs=new WeakMap(),enamels=new Map()
function finish(role,paint){
 const choice=coating(paint),id=role+':'+choice.id
 if(!enamels.has(id)){
  const m=new T.MeshStandardMaterial({vertexColors:true})
  const pulse={value:new T.Vector2()},feed={value:new T.Vector3()},cell={value:new T.Vector2(1,0)}
  const dye=choice.chips.map(value=>new T.Color(value))
  const halo=new T.Color(palettes[role][3])
  m.userData={pulse,feed,cell,suit:role,paint:choice.id}
  m.onBeforeCompile=shader=>glaze(shader,pulse,choice.id,dye,feed,cell,halo)
  m.customProgramCacheKey=()=>'station-enamel-4'
  enamels.set(id,m)
 }
 return enamels.get(id)
}

export {finish as suitMaterial}

// Руки и ноги строятся относительно одного центра таза. Ноль по Y на
// палубе, +Z направлено по прицелу, анатомическая правая рука по −X.
export function makeHero(role='vanguard',weapon='blade',mods=[],paint='base'){
 if(!Object.hasOwn(patterns,role))role='vanguard'
 if(!armDefinition(weapon))weapon='blade'
 const group=new T.Group(),fit=patterns[role]
 group.name='Экспедиционный костюм'
 const frame=joint(group,'bearing'),base=joint(frame,'root'),pelvis=joint(base,'pelvis')
 const body=joint(base,'thorax'),head=joint(body,'helmet',0,fit.neck,.017)
 const gun=!['blade','twins','hammer'].includes(weapon)
 base.scale.setScalar(1.065)
 const h={group,frame,base,pelvis,body,head,role,weapon,mods,gun,fit,m:finish(role,paint)}
 rigs.set(group,h)
 buildSuit(h);armament(h);equipment(h);prepareRig(h)
 poseSuit(h,{},0,0)
 return group
}

export function animateHero(group,p,dt,t,reduce=false,decks,kit,light=1){
 const h=rigs.get(group)
 if(h)poseSuit(h,p,dt,t,reduce,decks,kit,light)
}

export const heroClips=[
 ['idle','Стойка'],['walk','Ходьба'],['run','Бег'],['startStop','Старт и торможение'],
 ['turn','Поворот'],['strafe','Боковой шаг'],['aim','На ходу'],['attack','Основная атака'],
 ['heavy','Вторая атака'],['reload','Перезарядка'],['dash','Рывок'],['hit','Попадание'],
 ['cast','Навык'],['use','Взаимодействие'],['res','Резонанс'],['death','Падение'],['victory','Победа']
].map(([id,name])=>({id,name}))

// Изолированный проигрыватель поз. На вход рига идут только визуальные
// значения, здесь нет доступа к профилю, комнате или очереди действия.
export function previewHero(group,clip,dt,t,reduce=false){
 const h=rigs.get(group)
 if(!h)return
 clip=clip?.id||clip
 if(h.sample!==clip){
  prepareRig(h);h.sample=clip
 }
 const w=h.data,p={preview:true},speed=h.speed,run=t%2.46
 let kit
 if(clip==='walk')p.vz=speed*.36
 if(clip==='run')p.vz=speed
 if(clip==='startStop')p.vz=speed*Math.max(0,Math.min(1,run*3.9,(1.54-run)*4.6))
 if(clip==='turn')p.a=1.23*Math.sin(t*1.7)
 if(clip==='strafe')p.vx=speed*.83
 if(clip==='aim'){p.vx=speed*.81;p.vz=speed*.38;p.previewAim=true}
 if(clip==='attack'||clip==='heavy'||clip==='aim'){
   p.heavy=clip==='heavy'
   p.atkDur=w.rate*(p.heavy?1.58:1)
   const gap=p.heavy?.54:h.gun?.1:.036
   const cycle=p.atkDur+gap
   p.shoot=h.gun;p.combo=1+Math.floor(t/cycle)%3
   p.attack=Math.max(0,p.atkDur-t%cycle)
   if(w.cell){
     const n=Math.floor(t/cycle),used=(n*(p.heavy&&w.id==='rifle'?3:1))%w.cell
     kit={used}
     if(w.id==='plasma')p.heat=used/w.cell
   }
 }
 if(clip==='reload'&&w.cell){
   p.loading=Math.min(1,t%(w.reload+.61)/w.reload)
   kit={used:p.loading===1?0:Math.ceil(.78*w.cell)}
 }
 if(clip==='dash'){p.dir=.57;p.dash=Math.max(0,.21-t%.95)}
 if(clip==='hit')p.flash=Math.max(0,.23-t%1.17)
 if(clip==='cast')p.cast=Math.max(0,.55-t%1.16)
 if(clip==='use')p.interact=Math.max(0,.55-t%1.16)
 if(clip==='res')p.res=7-t%7
 if(clip==='death')p.death=Math.min(1.22,t%1.85)
 if(clip==='victory')p.victory=Math.min(1.3,t%1.97)
 poseSuit(h,p,dt,t,reduce,null,kit)
}

// Стойки и архив освобождают собственную копию буфера с залом. Общие
// детали костюмов, оружия и их материалы остаются в библиотеке.
function exhibit(source){
 source.updateWorldMatrix(true,true)
 const parts=[]
 source.traverse(m=>{
  if(!m.isMesh||!m.visible)return
  const g=m.geometry.clone().applyMatrix4(m.matrixWorld)
  g.deleteAttribute('surface');g.deleteAttribute('coatingLayer')
  parts.push(g)
 })
 const geometry=mergeGeometries(parts,false)
 return new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.43}))
}
export function emptyArmor(){
 const suit=makeHero('vanguard','blade')
 const {base,body,head,limbs,item}=rigs.get(suit)
 item.removeFromParent()
 base.position.set(0,0,0);base.rotation.set(0,0,0)
 body.rotation.set(.052,0,0);head.rotation.set(.21,0,0)
 for(const [j,l] of limbs.entries()){
   l.arm.rotation.set(.015,0,j?.15:-.15)
   l.fore.rotation.set(-.19,0,j?-.11:.11)
   l.wrist.rotation.set(0,0,0)
 }
 return exhibit(body)
}
export function displayWeapon(id){
 const group=new T.Group()
 armament({group,weapon:id,m:finish('vanguard'),limbs:[{hand:group},{hand:new T.Group()}]})
 if(id==='twins'){
  const second=group.children[0].clone()
  second.position.set(0,-.262,.074)
  group.add(second)
 }
 const model=exhibit(group)
 model.geometry.center()
 const b=model.geometry.boundingBox
 model.scale.setScalar(2.15/Math.max(.7,b.max.z-b.min.z))
 model.rotation.y=-Math.PI*.5;model.rotation.x=.16
 return model
}
