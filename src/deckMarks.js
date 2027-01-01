import * as T from '../vendor/three.module.min.js'
import {random} from './map.js'
import {cutaway} from './deckKit.js'
const {cos,sin,PI}=Math
const TAU=2*PI
// One small decal sheet per installation. The same paint also marks lift grades
// and edge lighting. Texture disposal shares the ward atlas lifecycle.
export function stamps({s,i,accent,piece},pilot,badgeOnly=false){
 const can=document.createElement('canvas'),N=512
 can.width=can.height=badgeOnly?.75*N:3*N
 const c=can.getContext('2d'),rand=random([s.run.seed,s.run.node.id,'floor'])
 const tone='#'+accent.toString(16).padStart(6,'0')
 const ink='#03111b',salt='#f1eddb',rust='#ffa353'
 function tile(id){
  c.restore();c.save();c.translate((id%4+.5)*N,(Math.floor(id/4)+.5)*N)
  c.beginPath();c.rect(-252,-252,504,504);c.clip()
 }
 function rect(x,y,w,h,fill,alpha=1){c.globalAlpha=alpha;c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function type(str,x,y,size,fill,alpha=1){
  c.globalAlpha=alpha;c.font=size+'px VOIDGLYPH, sans-serif';c.fillStyle=fill
  c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y,460)
 }
 function line(points,width,stroke,alpha=1){
  c.globalAlpha=alpha;c.strokeStyle=stroke;c.lineWidth=width;c.beginPath();for(const p of points)c.lineTo(...p);c.stroke()
 }
 function ring(r,w,col,a=0,len=TAU,o=1){
  c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=o;c.beginPath();c.arc(0,0,r,a,a+len);c.stroke()
 }
 function glow(x,y,r,colour,o){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colour);g.addColorStop(1,colour+'00')
  rect(x-r,y-r,2*r,2*r,g,o)
 }
 c.scale(.75,.75);c.save();tile(0)
 // The orientation of the insignia on the landing is fixed in world space.
 glow(0,0,254,ink,.88);ring(231,10,ink,0,TAU,.72);ring(232,1.3,salt,0,TAU,.46)
 ring(171,16,ink,0,TAU,.42)
 for(let k=0;k<8;k++){
  const a=TAU*k/8
  ring(190,3,tone,a+.09,.61,.45);ring(244,5,k%2?tone:rust,a+.24,.31,.59)
  ring(208,1,salt,a+.03,.73,.32)
 }
 for(let k=0;k<120;k++){
  c.rotate(TAU/120)
  rect(-1,165,2,k%5===0?13:6,salt,k%5===0?.75:.27)
 }
 type('0'+(i+1),0,-5,172,salt,.41)
 type(['КАРАНТИН','КРИОЛИНИЯ','БИОСФЕРА','ЛИТЕЙНАЯ','РАЗЛОМ'][i],0,81,27,tone,.84)
 type('Э О С   /   0'+(s.run.depth+1),0,-121,17,salt,.57)
 if(!badgeOnly){
 tile(1)
 for(let n=0;n<3;n++)line([[-105,-40+60*n],[0,-90+60*n],[105,-40+60*n]],25,tone,.8-.18*n)
 tile(2)
 rect(-250,-122,500,244,ink,.88)
 rect(-250,-122,500,12,tone);rect(-250,112,500,10,tone)
 type((s.world.name||'МОДУЛЬ').toUpperCase(),0,-19,80,salt)
 type('С Е К Т О Р   0'+(i+1)+'   /   0'+(s.run.depth+1),0,59,25,tone)
 tile(3)
 for(let j=0;j<9;j++){
  const a=rand()*TAU,r=70+rand()*172
  let x=0,y=0
  for(let k=0;k<6;k++){
   const h=a+(rand()-.5)*.8,X=x+r*cos(h)/6,Y=y+r*sin(h)/6
   line([[x,y],[X,Y]],5-k*.71,i===1?tone:ink,.85)
   line([[x,y+2],[X,Y+2]],2,salt,.42)
   if(k===2||k===4)line([[X,Y],[X+.22*r*cos(h+.71),Y+.22*r*sin(h+.71)]],2,salt,.34)
   x=X;y=Y
  }
 }
 glow(0,0,64,ink,.72);glow(0,0,32,tone,.77)
 tile(4)
 // Manufacturing marks on disconnected cargo pads.
 for(let q of [-1,1]){
  for(let d of [-1,1]){
   rect(218*q,218*d,-71*q,-6*d,salt,.7)
   rect(218*q,218*d,-6*q,-71*d,salt,.7)
  }
 }
 type('Э О С',0,1,77,salt,.47)
 type('П Р И Ё М   Г Р У З А',0,64,21,rust,.88)
 for(let j=0;j<39;j++)rect(-96+j*5.13,-71,1+rand()*2.68,16,tone,.62)
 tile(5)
 for(let j=0;j<5;j++){
  c.rotate(TAU/5)
  ring(194,5,'#c89af1',.11,.99,.7)
  line([[-45,138],[0,62],[45,138]],7,'#c89af1',.9)
  rect(-7,213,14,14,salt,.78)
 }
 glow(0,0,130,'#cc82fb',.38)
 tile(6)
 for(let j=0;j<8;j++){
  c.rotate(TAU/8)
  for(let k=0;k<3;k++){
   const a=35+rand()*85
   line([[0,0],[a,115],[-a*.55,155],[0,242]],1.5+rand()*4,tone,.44)
  }
  rect(-3,197,6,6,salt,.72)
 }
 tile(7)
 for(let k=0;k<17;k++){
  const x=-230+28*k
  line([[x-12,68],[x+14,-68]],13,k%4===0?salt:rust,.85)
 }
 tile(8)
 for(let q of [-1,1]){
  rect(q*209,-229,6,458,salt,.63)
  for(let k=0;k<24;k++)rect(q*194,-229+19*k,k%3?6:-q*13,3,salt,.52)
 }
 type(s.world.port?({shop:'О Б М Е Н',repair:'М Е Д',anomaly:'К А М Е Р А',cache:'С К Л А Д',signal:'С В Я З Ь',ruin:'А Р Х И В'})[s.kind]:'Ш Л Ю З',0,108,48,salt,.78)
 line([[-125,25],[0,-94],[125,25]],29,rust,.82)
 line([[-94,-69],[0,-159],[94,-69]],18,rust,.57)
 for(let n=0;n<5;n++){
  tile(9+n)
  const floor=n-2
  for(let d of [-1,1]){
   rect(d*168,-118,-d*30,238,ink,.45)
   for(let j=0;j<6;j++)rect(d*165,-109+j*39,-d*21,34,j<=n?tone:salt,j<=n?.67:.21)
  }
  type((floor===0?'':floor>0?'+':'−')+Math.abs(floor),0,-28,159,salt,.61)
  type('Я Р У С',0,75,37,tone,.73)
 }
 tile(14)
 type('В Х О Д',0,-32,45,salt,.79)
 for(let dy of [-1,1])line([[-128,dy*84],[-102,dy*103],[102,dy*103],[128,dy*84]],5,tone,.88)
 type('07   /   ДОК',0,35,34,rust,.95)
 tile(15)
 for(let j=0;j<18;j++){
  const a=TAU*j/18+.012,u=a+.28
  ring(215,7,salt,a,u-a,.56)
  ring(196,15,j%3?ink:rust,a+.07,.096,.68)
 }
 for(let m of [-1,1])for(let n of [-1,1]){
   line([[m*82,n*154],[m*130,n*130],[m*154,n*82]],14,tone)
 }
 }
 c.restore()
 const map=new T.CanvasTexture(can)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.userData.ward=true
 const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.88,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 cutaway(mat,pilot)
 return (id,x,y,z,w,d=w,angle=0,gx=0,gz=0,vertical=false)=>{
  const g=new T.PlaneGeometry(w,d)
  const {uv}=g.attributes
  if(!badgeOnly)for(let j=0;j<uv.count;j++)uv.setXY(j,(id%4+.002+.996*uv.getX(j))/4,(3-Math.floor(id/4)+.002+.996*uv.getY(j))/4)
  if(!vertical){
   g.rotateX(-PI/2);g.rotateY(angle)
   const p=g.attributes.position
   for(let j=0;j<4;j++)p.setY(j,gx*p.getX(j)+gz*p.getZ(j))
   piece(mat,g,x,y+.015,z)
  }else piece(mat,g,x,y,z,0,angle)
 }
}
