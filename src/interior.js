// Interior wall modules are modelled in a local right / up / inward basis.
// Only the two camera-facing elevations are cut down to the cable sill.
import * as T from '../vendor/three.module.min.js'
import {frame,ink,seal,steel,nickel,bone,copper,bronze,rust,glass,graphite,honey,ivory,teal,ice,shade,sides} from './stationHull.js'
import {light,kit,cutaway} from './deckKit.js'
import {landmarkSteps} from './landmarks.js'
import {goals} from './stationGoals.js'
import {equipmentCover,wear,guide,lineState} from './fittings7.js'
import {customObstacle} from './biomes.js'
import {stationMaterial,stationPattern} from './stationFinish.js'
import {roomStore} from './roomPrep7.js'
import {roomOf,doorNames} from './compartments.js'
import {stamps} from './deckMarks.js'
import {decking} from './plating.js'
import {lightRig} from './lightRig.js'
import {sectors} from '../data/world.js'
const PI=Math.PI
const hues=[0xffcf84,0xff8949,0x6efbcf,0x4beced,0x68caff,0xffac45,0x8de2ff,0xff673a,0x90b9da,0x44caff,0x79ffcb,0xe68ec0,0xffde9d,0xfab669,0xff6544]
function sign(parent,side,legend,tint,top=3.12,len=3.68,dy=.59){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=112
 const ctx=canvas.getContext('2d')
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.userData.ward=true
 const mesh=new T.Mesh(new T.PlaneGeometry(len,dy),new T.MeshBasicMaterial({map}))
 mesh.position.set(side.x-side.di*.18,side.level+top,side.z-side.dj*.18)
 mesh.rotation.y=Math.atan2(-side.di,-side.dj);parent.add(mesh)
 let previous
 function write(word,light){
  if(previous===word)return
  previous=word
  const color='#'+light.toString(16).padStart(6,'0')
  ctx.fillStyle='#061320';ctx.fillRect(0,0,768,112)
  ctx.fillStyle=color;ctx.fillRect(5,6,9,100);ctx.fillRect(750,6,9,100)
  ctx.font='bold 64px Helvetica Neue, Arial';ctx.textAlign='center'
  ctx.fillText(word.toUpperCase(),384,79,686)
  map.needsUpdate=true
 }
 write(legend,tint)
 return write
}
function equipment(F,id,p,L,j){
 const {box,plate,rod,axle,path}=F
 plate(ink,0,1.76,-.28,5.48,2.77,.34,.31,graphite,.099)
 if(id===1||id===7||id===9||id===14){
  for(const a of [-1,0,1]){
   const x=a*1.66
   for(const [z,r,c] of [[-.132,.782,steel],[-.029,.674,seal],[.034,.559,L],[.072,.42,p.body],[.136,.256,graphite]])axle(c,x,1.71,z,r,.107,r,12)
   for(let k=0;k<8;k++){
    const a=PI*k/4
    rod(id===7?copper:nickel,[x+.41*Math.sin(a),1.71+.41*Math.cos(a),.128],[x+.67*Math.sin(a+.27),1.71+.67*Math.cos(a+.27),.127],.046,.048,4)
   }
  }
  for(const y of [.7,2.74])rod(id===1?bronze:steel,[-2.65,y,.02],[2.65,y,.02],.114)
 }else if(id===2||id===4||id===3){
  for(let k=-1;k<=1;k++){
   const x=k*1.58
   plate(p.pale,x,1.72,-.021,1.41,2.42,.3,.26,p.body,.097)
   plate(glass,x,1.91,.158,1.11,1.52,.1,.23,steel,.037)
   box(L,x,2.52,.225,.66,.054,.043)
   for(const a of sides)box(nickel,x+a*.443,1.84,.22,.038,1,.04)
   if(id===2){box(teal,x,1.89,.231,.58,.164,.02);box(teal,x,1.89,.232,.164,.58,.02)}
   else if(id===3){for(let u=-1;u<=1;u++)rod(u?teal:L,[x+.22*u,1.26,.231],[x+.22*u,1.97+.16*u,.231],.087)}
   else{plate(steel,x,1.34,.235,.52,.49,.06,.13);axle(nickel,x,1.83,.23,.245,.097,.2,9)}
  }
 }else if(id===6||id===10||id===13){
  for(let k=-2;k<=2;k++){
   const x=k
   box(p.body,x,1.74,-.059,.909,2.39,.206)
   for(let h=0;h<5;h++){
    box(ink,x,.849+h*.438,.072,.816,.327,.127)
    box(h===2?ivory:L,x-.244,.838+h*.438,.149,.153,.045,.02)
    box(id===13?bronze:steel,x+.136,.898+h*.438,.149,.321,.112,.02)
   }
  }
  if(id===10){
   plate(steel,0,2,.223,3.55,1.76,.12,.19)
   box(glass,0,2,.31,3.25,1.51,.06)
   for(let k=0;k<11;k++)box(L,k*.249-1.23,1.64,.36,.15,.25+.33*Math.cos(k*1.2)**2,.038)
   box(ice,0,2.52,.35,2.94,.054,.022)
  }
 }else if(id===0||id===12||id===5){
  for(const a of sides)for(const y of [1.08,2.34]){
   const x=a*1.233
   plate(id===5?p.mark:graphite,x,y,-.02,2.343,1.164,.194,.134,steel,.04)
   if(id===5){
    for(const n of sides)rod(steel,[x-.94,y+n*.411,.124],[x+.94,y-n*.411,.124],.054,.05,4)
    box(honey,x+.682,y+.223,.182,.293,.142,.038)
   }else{
    plate(id===12?rust:p.pale,x,y-.251,.1,2.14,.42,.18,.106)
    box(bone,x-.69,y-.101,.196,.52,.249,.145)
    box(L,x+.665,y+.361,.147,.411,.052,.049)
   }
  }
 }else{
  for(let k=0;k<5;k++){
   const y=.86+k*.41,c=id===11?[rust,bronze,0x572a43][k%3]:k%2?copper:steel
   path(c,[[-2.8,y,0],[-1.42+k*.32,y,.041],[-1+k*.32,y+.32,.1],[2.83,y+.32,.05]],.139,7)
   if(id===11)axle(k%2?L:rust,1.93*Math.sin(j+k*37),y,.192,.172,.181,.212,7)
  }
 }
}
// Profiles stay behind the rail, above the helmet and clear of all floor
// colliders. One profile shares the wall batch, including exposed fasteners.
function spine9(F,i,p,j){
 const {box,rod,path}=F
 const sign=j%2?1:-1
 if(i===0){
  // Riveted porcelain air return, medical air tubes and crimped collars.
  box(steel,0,3.019,.047,5.32,.148,.176)
  for(const a of sides){
   box(p.rim,1.66*a,3.033,.144,1.812,.139,.114)
   box(copper,1.66*a,3.033,.205,.157,.157,.074)
   box(ink,.633*a,3.028,.138,.117,.235,.154)
  }
  box(teal,0,3.035,.162,.683,.032,.032)
 }else if(i===1){
  // Paired cryogenic lines descend into the collector behind the drums.
  for(const a of sides){
   path(a<0?steel:p.pale,[[a*2.7,3.137,.145],[a*1.29,3.137,.145],
     [a*.983,2.966,.19],[a*.764,2.866,.137],[a*.764,2.717,.025]],.076,5)
   box(nickel,a*1.592,3.143,.158,.146,.269,.226)
  }
 }else if(i===2){
  // Vascular feed hose with wound ceramic clamps.
  path(0x743247,[[-2.65,3.219,.041],[-1.222,3.082,.166],[-.747,2.932,.107],
    [.551,3.188,.068],[2.65,3.152,.047]],.077,5)
  for(const a of sides)box(p.pale,1.222*a,3.143,.173,.153,.351,.117)
 }else if(i===3){
  // A pair of amber hanger cleats carries the hot drive bus.
  box(copper,0,3.096,.088,5.29,.116,.213)
  for(const a of sides){
   rod(steel,[a*1.76,3.35,.107],[a*2.282,2.897,.199],.13,.08,4)
   box(ink,a*1.201,3.071,.147,.31,.241,.186)
   box(p.pale,a*1.201,3.071,.25,.117,.191,.067)
  }
 }else{
  // Triangular waveguides and ceramic covers in the horizon galleries.
  for(const a of sides){
   rod(p.pale,[a*2.51,3.089,.018],[a*.349,3.142,.113],.138,.061,3)
   rod(bone,[a*2.027,3.273,.041],[a*2.214,2.843,.137],.081,.029,4)
  }
  box(light(0xc5acff),0,3.10,.137,.269,.059,.055)
 }
 // Recessed junction boxes in alternate uprights.
 const x=sign*2.407
 box(ink,x,3.319,.182,.331,.482,.127)
 box(i===3?rust:p.pale,x,3.332,.251,.274,.375,.073)
 box(steel,x,3.382,.29,.212,.126,.024)
 box(i===1?ice:i===0?teal:honey,x,3.226,.29,.132,.04,.027)
}
// A leaf is forged in local coordinates. Its dimensions and paint only
// depend on the model, side and sector enamel. Keep an immutable CPU
// original. Each moving half owns its own vertex attributes and GPU buffers.
const originals=new Map()
function panelGeometry(a,p,d,L,heavy,freight,raised){
  const key=d.kind+'/'+a+'/'+(d.kind===0?p.body:d.kind===4?p.pale:0)
  if(originals.has(key))return originals.get(key)
  const leaf=new T.Group(),B=kit(leaf),f=frame(B)
  const width=raised?5.39:2.687,X=raised?0:a*1.345
  f.box(seal,X,1.62,0,width,3.24,.148)
  const panels=raised?5:freight?3:1
  for(let b=0;b<panels;b++){
   const Y=(b+.5)*3.16/panels
   f.plate([p.body,steel,bronze,rust,p.pale,0x853331][d.kind],X,Y,.093,width-.097,3.16/panels-.05,.141,.184,graphite,.044)
   if(panels!==1)f.box(ink,X,Y,.19,width*.776,.072,.07)
  }
  if(!raised){
   f.plate(ink,X,1.69,.2,1.882,1.38,.054,.221)
   for(const n of sides){
    f.rod(d.kind===4?graphite:nickel,[X+.81*n,1.149,.236],[X+.61*n,2.263,.236],.06,.06,5)
    f.rod(L,[X-.246*a,1.69,.269],[X+.151*a,1.69+n*.317,.269],.053)
   }
   f.box(L,a*.131,1.69,.221,.058,2.71,.033)
   // Sliding keeper shoes and flush seals remain attached to their own leaf.
   for(const y of [.72,2.58]){
    f.box(steel,X+.77*a,y,.202,.711,.189,.086)
    f.box(ink,X+.763*a,y,.253,.581,.072,.062)
    f.box(copper,X+.909*a,y,.298,.191,.144,.069)
    f.box(nickel,X+.592*a,y,.284,.091,.102,.049)
   }
   f.box(ink,X-.862*a,.658,.171,.392,.291,.039)
   for(let j=0;j<3;j++)f.box(j===1?honey:nickel,X+a*(-.974+j*.111),.656,.205,.055,.173,.026)
  }else for(let k=-3;k<=3;k++)f.rod(d.kind===3?honey:nickel,[k*.58-.15,.72,.24],[k*.58+.15,1.22,.24],.091,.091,4)
  if(heavy){
   for(const v of [.43,2.77]){
    f.box(ink,X,v,.208,width-.052,.191,.116)
    f.box(steel,X+.33*a,v,.277,1.52,.083,.061)
    f.box(nickel,a*.282,v,.298,.437,.116,.067)
    f.box(L,a*.188,v,.337,.098,.039,.025)
   }
  }
  B.finish()
  const template=leaf.children[0].geometry
  originals.set(key,template)
  return template
}
function gate(stat,F,side,p,current,animated){
 const {door:d,di,dj,x,z,level}=side,{box,plate}=F
 const boss=d.kind===5,freight=d.kind===2,raised=d.kind===1||d.kind===3
 const L=boss?light(0xff6342):freight?honey:ice
 const heavy=boss||freight||d.kind===4
 const cut=di>0||dj>0
 const top=cut?.49:3.34
 const group=new T.Group();stat.add(group);group.position.set(x,level,z);group.rotation.y=Math.atan2(-di,-dj)
 group.name=doorNames[d.kind];group.userData.seal=d.id
 const halves=[]
 for(const a of sides){
  box(steel,a*2.85,top*.5,0,.309,top,.64)
  box(L,a*2.69,top*.5,.221,.067,top*.91,.104)
  box(ink,a*2.82,.198,.38,.32,.396,.32)
  if(!cut)plate(p.pale,a*2.8,2.98,.32,.385,.91,.27,.12,graphite,.04)
  if(raised&&a===1)continue
  const leaf=new T.Group(),template=panelGeometry(a,p,d,L,heavy,freight,raised)
  const mesh=new T.Mesh(template.clone(),stationMaterial(5))
  leaf.add(mesh);group.add(leaf)
  leaf.scale.y=top/3.34
  const attr=mesh.geometry.attributes.position
  attr.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  halves.push({leaf,a,attr,home:template.attributes.position.array,prior:-1})
 }
 if(!cut){
  // A sealed return is part of this wall. Opening it never submits
  // meshes from the room beyond the threshold.
  box(ink,0,1.66,-.566,5.51,3.43,.107)
  for(const a of sides){
   box(steel,2.52*a,1.596,-.412,.133,3.19,.189)
   box(graphite,2.35*a,1.596,-.476,.171,3.19,.101)
   for(let j=0;j<4;j++)box(j<2?steel:graphite,2.163*a,.34+.601*j,-.484,.167,.064,.046)
  }
  box(steel,0,3.194,-.347,5.077,.113,.191)
  box(graphite,0,.026,-.197,5.31,.044,.533)
  plate(graphite,0,3.571,-.064,6,.83,.451,.212,steel,.067)
  box(L,0,3.981,.016,3.87,.051,.056)
 }
 box(ink,0,.024,.17,5.41,.039,.672)
 for(let n=-6;n<=6;n++)box(n%2?L:bronze,n*.383,.053,.349,.22,.023,.174,-.36)
 const write=cut?null:sign(stat,side,doorNames[d.kind],0x78edfa,3.56,4.61,.585)
 animated.push(()=>{
  // A leaf releases its locking dogs and slides bodily into the jamb.
  // Stop hidden vertices behind the sill. The pilaster hides the cut,
  // so plates keep their thickness and chevrons never get squeezed.
  const part=heavy?.134:.066
  const u=Math.min(1,Math.max(0,(d.q-part)/(.984-part)))
  const q=u*u*(3-2*u)
  for(const part7 of halves){
   const {leaf,a,attr,home,prior}=part7
   leaf.visible=d.q<.98
   if(!leaf.visible||prior===d.q)continue
   part7.prior=d.q
   leaf.position.z=-(heavy?.213:.146)*Math.min(1,d.q/part)
   if(raised){
    for(let i=1;i<home.length;i+=3)attr.array[i]=Math.min(3.258,home[i]+q*3.258)
   }else{
    for(let i=0;i<home.length;i+=3)attr.array[i]=a*Math.min(2.708,home[i]*a+q*2.708)
   }
   attr.needsUpdate=true
  }
  if(write){
   const closed=d.jammed||d.requires
   const label=closed?'Стоп · '+closed:d.state==='open'?'Проход открыт':d.passages?doorNames[d.kind]:doorNames[d.kind]+' · Авто'
   write(label,closed?0xffab5b:d.q>.94?0x72ffbc:0x9bdcff)
  }
 })
}

function* bulkheads(stat,B,cell,i,animated,s){
 const line=s.run?.edition>=7?s.run.contour:null
 const p=shade[i],tint=hues[cell.style],L=light(line?.grid<0?0xd08653:tint)
 let signed=false,j=0
 for(const side of cell.sides){
  yield
  const {x,z,di,dj,level,tile,door}=side,cut=di>0||dj>0
  const F=frame(B,x,level,z,Math.atan2(-di,-dj),tile?.gx,tile?.gz)
  const {box,plate,rod}=F
  box(ink,0,-.397,0,6,.86,1)
  // A cut hull has depth. Below the sill, dark plenum channels and cable
  // brackets belong to this wall, with no view into a neighbouring volume.
  box(0x0b121e,0,-1.47,-.82,6,1.18,1.74)
  if(cut){
   box(0x141f2b,0,-.489,-.474,6,.746,.611)
   for(let j=0;j<3;j++){
    const c=j===1?0x243b4b:0x101a22
    rod(c,[-3,-.54,-.84-j*.219],[3,-.54,-.84-j*.219],.089,.089,5)
   }
   for(const u of [-2.46,0,2.46]){
    box(0x1e2b34,u,-.437,-.971,.311,.237,1.039)
    box(0x45535d,u,-.3,-1.25,.214,.062,.243)
    box(0x335365,u,-.351,-.071,.743,.344,.705)
   }
   for(const u of [-1.23,1.23])box(0x1f555b,u,-.306,-.611,1.591,.063,.17)
  }
  if(door){
   const trace=s.world?.trace
   if(trace?.marks.get(cell)===door){
    guide(frame(B,x-di*1.152,level-(di*tile.gx+dj*tile.gz)*1.152,z-dj*1.152,Math.atan2(-di,-dj),tile.gx,tile.gz),trace.id)
   }
   gate(stat,F,side,p,cell,animated)
   continue
  }
  if(cell.k==='out'&&dj<0&&!s.world.port){
   sign(stat,side,'Выход • '+(s.run.node.depth===6?'Контур стража':'Шлюз'),0x8cffe6,3.98,3.94,.545)
   continue
  }
  box(ink,0,.149,-.07,6,.413,.682)
  box(p.pale,0,.29,.145,5.97,.103,.15)
  box(L,0,.236,.227,3.54,.047,.049)
  if(cut){
   for(const a of sides)box(steel,a*2.412,.275,.12,.17,.224,.438)
   continue
  }
  box(p.body,0,1.959,-.576,6.003,4.27,.61)
  box(graphite,0,3.662,-.072,6.01,.908,.51)
  for(const a of sides){
   const u=2.829*a
   plate(p.body,u,1.93,.017,.452,3.68,.514,.189,steel,.068)
   box(p.pale,u,1.974,.283,.11,2.1,.051)
   plate(steel,u,.692,.159,.537,.92,.598,.102,graphite,.057)
   box(ink,u,2.824,.351,.251,.378,.097)
   box(ivory,u,2.842,.411,.124,.236,.026)
  }
  // Narrow opaque canopy and overhead cable trays. Their lip faces inward.
  box(ink,0,4.063,-.192,6.01,.221,1.517)
  box(p.pale,0,4.081,.564,5.941,.091,.068)
  for(const a of sides){
   rod(a===1?bronze:steel,[-3,3.84,.186+a*.172],[3,3.84,.186+a*.172],.098,.098,6)
   box(p.mark,a*2.371,3.903,.075,.193,.516,1.43)
   box(L,a*2.322,3.453,.275,.877,.094,.093)
  }
  if(!(s.world?.port&&cell.k==='out'&&dj<0))equipment(F,cell.style,p,L,j++)
  spine9(F,i,p,j)
  if(line&&(line.grid||line.spores>=2))lineState(F,line.grid,line.spores>=2&&j%2===1)
  if(i===2&&j%2===1){
   for(const a of sides){
    const u=2.58*a
    // Keep roots in their wall channel. The old lower stem extended
    // 0.54 m over the walkable perimeter at helmet height.
    F.path(0x703148,[[u,3.69,.303],[u*.82,3.25,.272],[u*.91,2.83,.21],[u*.79,2.28,.166],[u*.91,1.85,.125]],.083)
    for(let n=0;n<3;n++)F.axle(n?0x963b69:light(0xff9989),u*(.87+.04*n),2.5+.162*n,.222,.122,.112,.071,7)
   }
  }else if(i===1){
   for(let k=0;k<6;k++){
    const u=Math.cos(k*11+j)*2.235
    rod(k%2?p.pale:0x65b7d9,[u,3.902,.553],[u+.034,3.62-(k*.51%1)*.52,.557],.085,.009,5)
   }
  }else if(i===3||i===4){
   for(const u of [-1.5,1.5])box(i===3?copper:bronze,u,3.994,.639,.208,.37,.118)
  }
  if(!signed&&dj<0&&!tile?.gx){
    sign(stat,side,'0'+(i+1)+'  /  '+cell.title,tint,3.415,4.21,.52)
    signed=true
  }else{
   box(p.body,0,3.408,.208,3.17,.347,.079)
   box(ivory,0,3.424,.262,2.83,.083,.045)
  }
 }
}
export function arenaHull(stat,s,animated){
 const {w,h,sector:i}=s,boss=s.kind==='boss',sides=[]
 for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1]]){
  const wide=di?h:w,n=Math.ceil(wide/3)
  for(let j=0;j<n;j++){
   const shift=(j+.5)*2*wide/n-wide
   const x=di?di*w:shift,z=dj?dj*h:shift
   const side={x,z,di,dj,level:0}
   if(dj===-1&&Math.abs(shift)<2.95)continue
   sides.push(side)
  }
 }
 const B=kit(stat)
 for(const _ of bulkheads(stat,B,{sides,title:boss?'Контур стража':'Арсенал',style:boss?14:13},i,animated,s)){}
 stationPattern(B.finish(),i)
}
function* build(cell,s,batch,disc){
 const i=s.sector,stat=new T.Group(),animated=[],faders=[],pilot=new T.Vector3(),w=s.world
 stat.name='Интерьер / '+cell.id
 stat.userData.room=cell.id
 const here=o=>roomOf(s,o)===cell
 const proxy=Object.create(s);proxy.renderCell=cell
 proxy.world=Object.assign(Object.create(w),{sites:w.sites.filter(here)})
 proxy.items=s.items.filter(o=>here(o)||o.kind==='lifeboat')
 proxy.secret=s.secret&&here(s.secret)?s.secret:null
 const {piece,end}=batch(stat),floor=decking(i),B=kit(stat),tint=hues[cell.style]
 const overlay=new T.MeshBasicMaterial({color:0x010409,transparent:true,map:disc(),opacity:.93,depthWrite:false})
 function ao(x,z,r,d=r){piece(overlay,new T.PlaneGeometry(r,d),x,w.floor(x,z)+.023,z,-PI/2)}
 function glow(x,y,z,color,size){
  const o=new T.Sprite(new T.SpriteMaterial({map:disc(true),color,transparent:true,opacity:.49,blending:T.AdditiveBlending,depthWrite:false}))
  o.position.set(x,y,z);o.scale.set(size,size,1);stat.add(o);return o
 }
 let committed=false
 try{
  for(const tile of cell.tiles){
   yield
   const {x,y,z,gx,gz}=tile
   const plane=new T.PlaneGeometry(6,6).rotateX(-PI/2)
   const {position,uv}=plane.attributes
   for(let k=0;k<4;k++){
    const X=position.getX(k),Z=position.getZ(k)
    position.setY(k,gx*X+gz*Z);uv.setXY(k,(x+X)/8,-(z+Z)/8)
   }
   plane.computeVertexNormals();piece(floor,plane,x,y,z)
   B.box(ink,x,y-.47,z,6,.913,6,0,gx,gz)
   const F=frame(B,x,y,z,gx?PI/2:0,gx,gz)
   for(const a of sides){
    const u=a*2.49
    F.box(graphite,u,.01,0,.176,.018,5.87)
    F.box(steel,u,.021,0,.07,.009,5.53)
    for(const d of sides){
     F.box(light(tint),u,.031,2.161*d,.081,.013,.43)
     F.box(ink,2.85*a,.016,1.575*d,.273,.022,2.09)
     for(let k=0;k<5;k++)F.box(steel,2.85*a,.033,(.816+k*.371)*d,.219,.013,.043)
    }
   }
  }
  if(cell.k==='core'&&!w.ring){
   const badge=stamps({s,i,accent:tint,piece},pilot,true)
   badge(0,0,.011,0,7.89)
  }
  if(w.trace?.cell===cell){
   const {x,z}=w.trace.point
   guide(frame(B,x,w.floor(x,z),z),w.trace.id,true)
  }
  for(const [j,o] of s.obstacles.entries())if(o.style!=null&&here(o)&&!o.wall)wear(B,o,w.floor(o.x,o.z),j,s.run.contour)
  yield* bulkheads(stat,B,cell,i,animated,s)
  yield
  stationPattern(B.finish(),i)
  yield
  // Turning a corner in a concave corridor can put an opposite wall
  // between the lens and the feet, even with camera-facing sills.
  stat.traverse(o=>{if(o.isMesh&&(o.material.vertexColors||o.material.map?.userData.ward))cutaway(o.material,pilot)})
  cutaway(floor,pilot)
  yield
  yield* landmarkSteps({stat,s:proxy,i,animated,pilot,glow,cell,accent:tint})
  yield
  goals({s:proxy,i,stat,animated,ao})
  for(const [j,o] of s.obstacles.entries()){
   if(o.fixture||!here(o))continue
   yield
   const {x,z,r}=o
   ao(x,z,r*4,r*3.4)
   const holder=new T.Group();holder.position.set(x,w.floor(x,z),z);stat.add(holder)
   const H=o.style!=null?equipmentCover(holder,o,j,Math.min(2,s.run.contour?.spores||0)):customObstacle({s,stat,animated,i,j,o,holder,accent:sectors[i][2]})
   holder.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
   faders.push({holder,x,z,r,H})
  }
  yield
  end()
  for(const o of stat.children)if(o.material===floor)o.receiveShadow=true
  committed=true
 }finally{
  if(!committed){B.cancel();discard({stat})}
 }
 return {stat,serial:cell.ports.length,frame(t,p,cam,quality,dt,reduced,busy){
  pilot.set(p.x,w.floor(p.x,p.z)+.89,p.z)
  const dx=cam.position.x-p.x,dz=cam.position.z-p.z
  for(const o of faders){
   const ratio=((o.x-p.x)*dx+(o.z-p.z)*dz)/(dx*dx+dz*dz)
   const mask=ratio>0&&ratio*(cam.position.y-pilot.y)<o.H+.85&&Math.hypot(o.x-p.x-dx*ratio,o.z-p.z-dz*ratio)<o.r+.4
   o.holder.scale.y+=((mask?.14:1)-o.holder.scale.y)*Math.min(1,dt*19)
  }
  for(const f of animated)f(t,p,dt,reduced,quality,busy,cam)
 }}
}
function drop(group,mats){
 group.removeFromParent()
 group.traverse(o=>{
  if(o.isInstancedMesh)o.dispose()
  if(o.isMesh||o.isPoints)o.geometry.dispose()
  if(o.material)mats.add(o.material)
  if(o.material?.map?.userData.ward)o.material.map.dispose()
 })
}
function discard({stat}){
 const mats=new Set()
 drop(stat,mats)
 for(const m of mats)m.dispose()
}
export function inside(root,s,batch,disc){
 const {cache,requireRoom,approach,abandon}=roomStore(cell=>build(cell,s,batch,disc),discard)
 const stat=new T.Group(),rig=lightRig(root,stat,s,hues[0])
 root.background=new T.Color(0x040a12);root.add(stat)
 let active
 return {cache,update(t,p,cam,quality,dt,reduced){
   const c=s.world.complex.current
   const item=requireRoom(c)
   if(active!==item){
    active?.stat.removeFromParent()
    stat.add(item.stat);active=item
    const light=stat.children.find(o=>o.isPointLight)
    light.color.set(hues[c.style])
    const x=(c.maxX+c.minX)/2,z=(c.maxZ+c.minZ)/2
    light.position.set(x,s.world.floor(x,z)+3,z)
   }
   const busy=Math.min(1,Math.max(0,(s.warns.length*4+s.effects.length+s.bullets.length*.68+s.enemies.length-6)/23))
   rig.update(t,p,quality,dt,reduced,busy)
   active.frame(t,p,cam,quality,dt,reduced,busy)
   approach(c,p,dt)
  },dispose(defer=false){
   abandon()
   const mats=new Set()
   for(const entry of cache.values())drop(entry.stat,mats)
   cache.clear();drop(stat,mats);rig.key.shadow.dispose()
   if(defer)return mats
   for(const m of mats)m.dispose()
  }}
}
