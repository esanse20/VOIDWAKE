// Bake the Eos relief library offline. Each tile is a 4 × 2 m surface.
// RG = tangent normal. B = coated metal exposure. A = pigment or bare alloy.
// No in-game canvas rasterisation. No external image files or dependencies.
import {deflateSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
const S=1024,W=512,H=256,end=W*H
const image=Buffer.alloc(S*(S*4+1))
const {abs,min,max,sqrt,floor,cos,sin,PI}=Math
let seed=7010316
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const clamp=(v,l=0,h=1)=>max(l,min(h,v))
const height=new Float32Array(end),tone=new Float32Array(end),coat=new Uint8ClampedArray(end)
const raw=128,paint=235,nickel=56
function plot(x,y,h,t,c){
 const i=x+y*W
 height[i]=h;tone[i]=t;coat[i]=c
}
// Chamfered sheet with a recessed rubber gasket, shadow bevel and worn edge.
function plate(x,y,w,b,r=3,h=4,f=167,c=raw,g=2){
 for(let v=0;v<b;v++)for(let u=0;u<w;u++){
  const X=x+u,Y=y+v
  if(X<0||Y<0||X>=W||Y>=H)continue
  const dx=min(u,w-u-1),dy=min(v,b-v-1),d=min(dx,dy,(dx+dy-r)*.707)
  if(d<0)continue
  const t=clamp((d-.55)/g),wear=d>g*.5&&d<g+1&&rand()<.26
  plot(X,Y,h*t,wear?214:(.33+.67*t)*f*(1-.12*clamp(1-(d-g)*.15)),wear?nickel:c)
 }
}
function rect(x,y,w,b,h,f,c=raw){
 for(let j=max(0,y);j<min(H,y+b);j++)for(let i=max(0,x);i<min(W,x+w);i++)plot(i,j,h,f,c)
}
function button(x,y,r=5,z=4){
 for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
  const q=(i*i+j*j)/(r*r)
  if(q>1||x+i<0||y+j<0||x+i>=W||y+j>=H)continue
  if(q>.58)plot(x+i,y+j,z-3,56,raw)
  else if(q>.33)plot(x+i,y+j,z-1,211,nickel)
  else if(q<.089||abs(i-j)<1&&q<.25)plot(x+i,y+j,z-3,47,raw)
  else plot(x+i,y+j,z,161,nickel)
 }
}
function hatch(x,y,w,b,r,f,t=raw){
 plate(x,y,w,b,r,6,f,t,4)
 const k=8+floor(r/2)
 for(let i of [x+k,x+w-k])for(let j of [y+k,y+b-k])button(i,j,5,6)
}
function fan(x,y,w,h,n){
 plate(x,y,w,h,7,5,117)
 const a=floor((h-12)/n)
 for(let j=0;j<n;j++){
  const Y=y+6+j*a
  rect(x+7,Y,w-14,a-1,1,38)
  rect(x+7,Y,w-14,2,6,157,nickel)
 }
}
function decal(x,y,w){
 rect(x,y,w,12,6,224,paint)
 rect(x+3,y+3,4,6,6,32)
 for(let i=11;i<w-3;i+=4)rect(x+i,y+3,2,rand()<.4?4:6,6,62)
 rect(x,y+15,w-5,2,6,219,nickel)
}
function warning(x,y,w,h){
 rect(x,y,w,h,5,76)
 for(let u=0;u<w;u++)for(let v=0;v<h;v++)if(((u+v)%24)<13)plot(x+u,y+v,5,202,paint)
}
function wire(points,r,c,f){
 for(let j=1;j<points.length;j++){
  const [a,b]=points[j-1],[x,y]=points[j],u=x-a,v=y-b
  for(let Y=max(min(y,b)-r-3,0);Y<=min(max(y,b)+r+3,H-1);Y++)for(let X=max(min(x,a)-r-3,0);X<=min(max(x,a)+r+3,W-1);X++){
   const k=clamp(((X-a)*u+(Y-b)*v)/(u*u+v*v)),dx=X-a-k*u,dy=Y-b-k*v,d=dx*dx+dy*dy
   if(d<r*r){
    const w=sqrt(1-d/(r*r))
    plot(X,Y,6+3*w,f*(.47+.53*w),c)
   }else if(d<(r+3)**2&&height[X+Y*W]<6)tone[X+Y*W]*=.7
  }
 }
}
function gasket(x,y,w,h){
 plate(x,y,w,h,8,2,65)
 for(let k=x+11;k<x+w-5;k+=16)rect(k,y+5,7,h-10,4,134,nickel)
}
function hardware(n){
 height.fill(0);tone.fill(65);coat.fill(raw)
 switch(n){
 case 0: // Isolation. Porcelain doors, sterile handles, air manifold.
  for(let j=0;j<2;j++){
   const x=j*256
   hatch(x+2,2,252,205,18,j?171:195)
   plate(x+35,17,178,38,10,5,122)
   rect(x+52,28,144,14,2,38)
   rect(x+63,36,122,4,6,168,nickel)
   rect(x+8,139,236,14,6,201,paint)
   rect(x+8,156,236,4,6,174,paint)
   decal(x+25,110,56)
   fan(x+158,99,69,32,3)
   for(let k=0;k<3;k++)button(x+126+k*10,183,4)
  }
  for(let i=0;i<2;i++)wire([[0,218+i*22],[171,218+i*22],[190,229+i*16],[333,229+i*16],[367,218+i*22],[511,218+i*22]],6,i?paint:nickel,152)
  for(const x of [30,110,249,407])plate(x,208,26,47,2,12,146,nickel)
  break
 case 1: // Refrigerant trunk. Fins, brushed heat exchangers and frost guards.
  for(let k=0;k<4;k++){
   const x=k*128
   hatch(x+2,2,124,201,14,172)
   fan(x+19,22,90,132,12)
   plate(x+30,164,68,31,5,8,194,k===2?paint:nickel)
   button(x+62,178,9,10)
   rect(x+7,80,8,63,7,222,paint)
  }
  gasket(6,206,500,45)
  for(let j=0;j<8;j++)button(j*64+25,229,9,7)
  break
 case 2: // Nursery. Vein channels taper around nested organic reservoirs.
  for(let k=0;k<3;k++){
   const x=k*170
   hatch(x+2,2,165,251,43,138)
   plate(x+19,24,128,209,38,4,100,raw,8)
   plate(x+44,46,79,165,30,7,171,paint,6)
   for(let q of [-1,1]){
    wire([[x+82+q*60,60],[x+82+q*29,122],[x+82+q*51,188]],5,nickel,165)
    wire([[x+82+q*22,4],[x+82+q*44,38],[x+82+q*44,64]],4,paint,192)
   }
   for(let j=0;j<4;j++)button(x+82,72+j*35,12,6)
  }
  break
 case 3: // Smelter. Rib stiffeners, battered inspection plate, safety band.
  hatch(2,2,508,252,18,143)
  for(const x of [28,380])fan(x,28,101,179,12)
  hatch(138,15,236,195,27,178)
  for(let j=0;j<4;j++){
   const x=171+j*46
   plate(x,25,31,154,12,10,j===0?122:161,raw,5)
   rect(x+13,45,5,112,10,205,nickel)
  }
  warning(29,220,455,19);decal(182,185,69)
  break
 case 4: // Horizon. Faceted black ceramic and paired gold circuit traces.
  for(let x=0;x<512;x+=256){
   plate(x+2,2,252,252,70,6,170,raw,8)
   plate(x+26,26,204,204,54,4,120)
   plate(x+51,51,154,154,47,6,190,raw,9)
   for(const q of [-1,1]){
    wire([[x+128+q*107,0],[x+128+q*107,81],[x+128+q*63,126],[x+128+q*107,172],[x+128+q*107,255]],3,paint,229)
    button(x+128+q*84,128,10)
    plate(x+128+q*18-7,71,14,115,5,7,165,nickel)
   }
   button(x+128,128,32,8)
  }
  break
 case 5: // Retracting locks. Recessed latch carrier and striped access strip.
  for(let x=0;x<512;x+=256){
   hatch(x+1,2,253,251,25,154)
   plate(x+17,30,143,199,21,4,114,raw,4)
   for(const k of [50,178]){
    plate(x+28,k,122,35,5,7,199,nickel)
    button(x+49,k+18,10,8);button(x+129,k+18,10,8)
   }
   fan(x+32,97,111,72,6)
   plate(x+164,44,74,170,18,6,173)
   for(let k=0;k<4;k++)button(x+201,69+k*40,13,7)
   warning(x+63,8,133,14)
  }
  break
 case 6: // Consoles, tool lockers, cover. Service hatch and bolted inlet.
  hatch(2,2,306,252,25,181)
  decal(24,194,61)
  rect(23,178,254,10,6,209,paint)
  plate(34,30,240,136,18,4,101)
  for(let j=0;j<3;j++){
   plate(43+76*j,41,71,111,9,6,188,raw,5);button(77+76*j,75,15,7)
   rect(56+76*j,114,45,23,2,48)
  }
  hatch(309,2,202,252,15,155)
  fan(335,31,147,107,9)
  for(let j=0;j<4;j++)button(340+44*j,184,16,6)
  decal(367,221,81)
  break
 case 7: // Exterior ceramic shield, replacement panels and orbital thruster grilles.
  for(let i=0;i<3;i++){
   const x=i*149
   hatch(x+1,1,146,153,16,[175,209,143][i])
   plate(x+17,32,113,41,9,8,132)
   for(let k=0;k<4;k++)button(x+34+k*25,53,7)
   if(i===2)fan(x+17,80,113,62,5)
   else decal(x+43,114,63)
  }
  for(let i=0;i<5;i++){
   hatch(i*89+2,155,87,99,6,rand()*70+126,i===3?paint:raw)
   rect(i*89+21,173,46,4,6,208,nickel)
  }
  fan(448,2,62,251,18)
  break
 }
}
for(let n=0;n<8;n++){
 hardware(n)
 // Scores in the paint follow the polishing direction. Scuffs collect near lips.
 for(let k=0;k<325;k++){
  const x=rand()*W,y=rand()*H,dx=rand()-.5,dy=rand()-.5,len=rand()*59+1
  for(let i=0;i<len;i++){
   const X=floor(x+i*dx),Y=floor(y+i*dy)
   if(X>=0&&X<W&&Y>=0&&Y<H&&rand()>.21){
    const j=X+W*Y
    tone[j]+=rand()*54-10;coat[j]=nickel
   }
  }
 }
 for(let y=0;y<H;y++){
  const brush=rand()*10-5
  for(let x=0;x<W;x++){
   const j=y*W+x,Y=(n>>1)*H+y,X=(n%2)*W+x,t=1+Y*(1+4*S)+X*4
   const nx=height[y*W+max(x-1,0)]-height[y*W+min(x+1,W-1)]
   const ny=height[max(y-1,0)*W+x]-height[min(y+1,H-1)*W+x]
   const f=123/sqrt(nx*nx+ny*ny+19)
   image[t]=128+Math.round(nx*f)
   image[t+1]=128+Math.round(ny*f)
   image[t+2]=clamp(Math.round((tone[j]+brush+(rand()-.5)*8+nx*4+ny*5)/4)*4,30,255)
   image[t+3]=coat[j]
  }
 }
}
const uint=n=>{const out=Buffer.alloc(4);out.writeUInt32BE(n>>>0);return out}
function chunk(type,data){
 const b=Buffer.concat([Buffer.from(type),data])
 let crc=-1
 for(const x of b){
  crc^=x
  for(let j=0;j<8;j++)crc=(crc>>>1)^(-(crc&1)&0xedb88320)
 }
 return Buffer.concat([uint(data.length),b,uint(~crc)])
}
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',Buffer.concat([uint(S),uint(S),Buffer.from([8,6,0,0,0])])),chunk('IDAT',deflateSync(image,{level:9})),chunk('IEND',Buffer.alloc(0))])
writeFileSync(new URL('../assets/plates/alloys9.png',import.meta.url),png)
console.log('8 панелей Эос',png.length)
