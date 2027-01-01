// Original tiled material authoring. Run via plates.mjs, never during play.
// One periodic sheet covers 8 × 8 m. The motor wells, fasteners, non-slip
// ribs, coatings and the height field share the same drawing commands.
import {random} from '../../src/map.js'
const n=1024,tau=Math.PI*2
function canvas(){
 const c=document.createElement('canvas');c.width=n;c.height=n
 return c.getContext('2d',{alpha:false,willReadFrequently:true})
}
const substrate=['#38484e','#436177','#49394a','#523d35','#302e46']
const accent=['#b6935c','#b2d8e2','#93b9a2','#df9349','#c8ae7b']
const enamel=['#637780','#80a6b0','#745b6b','#93654a','#605478']
const alloy=['#39444b','#465369','#433f4a','#50453d','#3a3647']
const carbon='#0b1319',dark='#172127',edge='#a9b5b4',oxide='#713e27'
const groove='#41e066',rim='#c09ccd',rubber='#83eb25',metal='#99b8d2',die='#7d92da'
const plate=['#96d887','#97b591','#95c275','#99cfb0','#9494bc']
const tone=(v,a,b)=>Math.max(a,Math.min(v,b))
export function paintSector(i){
 const rng=random('VOIDWAKE 4 / caisson '+i)
 const c=canvas(),p=canvas(),norm=canvas()
 const base=substrate[i],mark=accent[i],paint=enamel[i],steel=alloy[i]
 const draw=(shape,albedo,material,alpha=1,depth=1,width=0)=>{
  for(let pass=0;pass<2;pass++){
   const k=pass?p:c,ink=pass?material:albedo
   if(!ink)continue
   k.globalAlpha=pass?depth:alpha
   k.beginPath();shape(k)
   if(width){k.strokeStyle=ink;k.lineWidth=width;k.stroke()}
   else{k.fillStyle=ink;k.fill()}
   k.globalAlpha=1
  }
 }
 const rect=(x,y,w,h,...a)=>draw(k=>k.rect(x,y,w,h),...a)
 const dot=(x,y,r,...a)=>draw(k=>k.arc(x,y,r,0,tau),...a)
 const ring=(x,y,r,a,b,d,ink,pack,A=1,B=1)=>draw(k=>k.arc(x,y,r,a,b),ink,pack,A,B,d)
 const seg=(x,y,u,v,d,ink,pack,A=1,B=1)=>draw(k=>{k.moveTo(x,y);k.lineTo(u,v)},ink,pack,A,B,d)
 const facet=(x,y,w,h,b,ink,pack,a=1,d=1,stroke=0)=>draw(k=>{
  const corner=Math.min(h*.4,w*.4,b)
  k.moveTo(x+corner,y);k.lineTo(x+w-corner*.28,y)
  k.lineTo(x+w,y+corner*.28);k.lineTo(x+w,y+h-corner)
  k.lineTo(x+w-corner,y+h);k.lineTo(x+corner*.28,y+h)
  k.lineTo(x,y+h-corner*.28);k.lineTo(x,y+corner);k.closePath()
 },ink,pack,a,d,stroke)
 const local=(x,y,a,f)=>{for(const t of [c,p]){t.save();t.translate(x,y);t.rotate(a)};f();for(const t of [c,p])t.restore()}
 function stain(x,y,r,color,a,wet=false){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00')
  rect(x-r,y-r,2*r,2*r,g,null,a)
  if(wet)dot(x,y,r*.54,null,'#968c47',1,.29)
 }
 function screw(x,y,r=5){
  dot(x,y,r+3,'#0c1118',groove,.46,.39)
  dot(x,y,r+1.4,edge,rim,.19)
  dot(x,y,r+.4,carbon,groove)
  draw(k=>{for(let j=0;j<6;j++)k.lineTo(x+r*.71*Math.cos(j*tau/6),y+r*.71*Math.sin(j*tau/6))},'#66747a',metal)
  dot(x,y,r*.26,carbon,die)
 }
 function latch(x,y,a=0,w=50){
  local(x,y,a,()=>{
   facet(-w/2,-8,w,16,6,'#20272b',die)
   facet(-w/2+2,-6,w-4,12,4,carbon,groove)
   rect(-w/2+8,-1,w-16,3,steel,metal)
   rect(-w/2+8,-2,w-16,1.3,edge,rim,.6)
   for(let v of [-1,1])rect(v*(w/2-9)-3,-5,6,10,paint,rim)
  })
 }
 function grate(x,y,w,h,n){
  facet(x-6,y-6,w+12,h+12,9,'#171c20',die)
  facet(x-1,y-1,w+2,h+2,5,carbon,groove)
  for(let j=0;j<n;j++){
   const v=y+h*(j+.5)/n,d=h/n*.67
   rect(x+2,v-d*.5,w-4,d,steel,metal)
   seg(x+2,v-d*.5,x+w-2,v-d*.5,1.36,edge,rim,.61)
   seg(x+2,v+.3*d,x+w-2,v+.3*d,1.51,carbon,die,.62)
  }
  for(const s of [.19,.76])rect(x+w*s,y,5,h,dark,die,.72)
 }
 function hazard(x,y,w,h){
  rect(x,y,w,h,carbon,rubber,.47)
  const d=h*.65
  for(let k=x+1;k<x+w-h;k+=d*2)
   seg(k,y+h-.2,k+d*.89,y+.3,d*.81,mark,'#92d160',.64,.55)
  for(let j=0;j<88;j++){
    const u=x+w*rng(),v=y+h*rng()
    seg(u,v,u+rng()*6,v-rng()*3,.8+rng(),steel,die,.4+rng()*.49,.3)
  }
 }
 function rack(x,y,w,h,step=12){
  for(let j=1;j<h/step;j++){
    seg(x,y+step*j,x+w,y+step*j,2.1,dark,die,.53)
    seg(x,y+step*j+1.8,x+w,y+step*j+1.8,1.3,edge,rim,.29)
  }
 }
 function lens(x,y,r){
  for(const [d,ink,m] of [[1,dark,die],[.968,steel,metal],[.899,carbon,groove],[.86,paint,rim],[.823,steel,plate[i]]])dot(x,y,d*r,ink,m)
  for(let j=0;j<8;j++){
    const a=j*tau/8+.17
    screw(x+.932*r*Math.cos(a),y+.932*r*Math.sin(a),3.7)
    ring(x,y,r*.735,a+.06,a+.66,2,j%2?edge:mark,die,.37)
  }
  ring(x,y,r*.56,0,tau,2.45,carbon,die,.53)
  facet(x-.24*r,y-.26*r,.48*r,.52*r,.1*r,carbon,groove)
  for(const q of [-1,1])rect(x-.17*r,y+q*.17*r-3,.34*r,6,steel,metal)
  rect(x-6,y-.17*r,12,.34*r,paint,rim)
 }
 // Decorations terminate inside their metal flange. Ice, dirt and veins cross
 // the tile boundary below, in a periodic pass.
 function panel(x,y,W,H,type,coating=false,rot=0){
  local(x+W*.5,y+H*.5,rot*Math.PI/2,()=>{
   const w=rot%2?H:W,h=rot%2?W:H
   local(-w/2,-h/2,0,()=>{
    const k=[14,31,24,14,39][i],d=Math.min(k,Math.min(w,h)*.13)
    const col=coating?steel:base
    facet(1.7,1.7,w-3.4,h-3.4,d,carbon,groove)
    facet(2,2,w-4,h-4,d,edge,metal,.49)
    facet(4,4,w-8,h-8,d-2,col,plate[i])
    facet(6,6,w-12,h-12,d-2,dark,die,.58,1,1.75)
    const g=c.createLinearGradient(0,0,w,h)
    g.addColorStop(0,'#e1efff29');g.addColorStop(.31,'#afccde06');g.addColorStop(1,'#020a1259')
    facet(6,6,w-12,h-12,d-1,g,null)
    if(rng()<.5)facet(9,9,w-18,h-18,d-4,carbon,null,rng()*.14)
    for(const a of [24,w-24])for(const b of [21,h-21])screw(a,b,4.3)
    if(h>260)for(const a of [18,w-18])screw(a,h/2)
    if(w>260)for(const u of [18,h-18])latch(w*.5,u)
    if(type==='vent'){
     grate(34,37,w-68,h-74,Math.floor((h-74)/10))
     if(h>190)for(let j of [-1,1])rect(w*.5+j*w*.16-4,29,8,h-58,paint,metal)
    }
    if(type==='rib'){
     const span=Math.min(145,(w-88)*.5)
     rack(33,28,span,h-54,9);rack(w-33-span,28,span,h-54,9)
     if(w>174)latch(w/2,h/2,Math.PI/2,46)
    }
    if(type==='cover'){
     facet(34,24,w-68,h-48,20,dark,die,.84,1,4)
     facet(37,27,w-74,h-54,19,edge,metal,.23,.55,2)
     for(const a of [46,w-46]){
       latch(a,h*.5,Math.PI/2)
       if(h>205)hazard(a-14,32,49,10)
     }
     if(h>200)for(const a of [18,w-18])rack(a-5,43,10,49,7)
    }
    if(type==='hub')lens(w/2,h/2,Math.min(w,h)*.37)
    if(type==='service'){
      const u=w*.66
      facet(34,38,u-48,h-76,20,dark,die)
      facet(37,41,u-54,h-82,18,paint,metal,.64)
      const span=Math.min(83,(h-100)*.36)
      grate(u+7,49,w-u-43,span,7)
      if(h>=168)latch((u+20)/2,h/2)
      if(h>=250)for(let j=0;j<3;j++)seg(u+7,h-53-10*j,w-36,h-53-10*j,3,carbon,groove,.68)
    }
    if(type==='grip'){
     for(let v=51;v<h-31;v+=26)for(let u=49;u<w-35;u+=29){
       const left=(((v-51)/26+(u-49)/29)%2?-1:1)*6
       seg(u-left,v+7,u+left,v-7,4,carbon,die,.48)
       seg(u-left+2,v+5,u+left+1,v-8,3,edge,rim,.23)
     }
    }
    if(type==='blank'&&w>184)for(const x of [41,w-41])latch(x,h*.5,Math.PI/2)
    if(type==='seal'){
      facet(34,34,w-68,h-68,24,dark,die,.44,1,4)
      for(let j=0;j<3;j++)ring(w/2,h/2,Math.min(w,h)*(.22+j*.039),.25+j*1.6,4.9+j*1.6,j===2?3:1.9,j===1?edge:mark,metal,.48)
      for(let j=0;j<6;j++)screw(w/2+Math.cos(j*tau/6)*.27*w,h/2+Math.sin(j*tau/6)*.27*h,3)
    }
    if(i===3&&type!=='vent'&&w>=237)hazard(45,10,Math.min(96,w-90),11)
    if(i===0&&type!=='vent'&&w>177){
      for(const b of [0,1])rect(41+b*6,11,3,8,mark,plate[i],.82)
      for(let b=0;b<10;b++)rect(57+b*3,11,1.1+rng(),8,edge,plate[i],.5)
    }
    if(i!==4)for(let k=0;k<12;k++){
      const y=9+rng()*(h-18),x=(k%2?12:w-12)+(rng()-.5)*8
      stain(x,y,5+rng()*34,k%4===0?oxide:carbon,.24)
    }
   })
  })
 }
 rect(0,0,n,n,carbon,'#4fed51')
 // The four sectors of the sheet differ in panel size and assembly. Visible
 // repetitions line up with deck screws, not the centre of every 2 m square.
 if(i===0){
   panel(0,0,384,256,'cover');panel(384,0,128,512,'rib',true,1)
   panel(512,0,512,256,'service')
   panel(0,256,384,256,'blank',true,2)
   panel(512,256,256,256,'hub');panel(768,256,256,256,'blank')
   panel(0,512,256,512,'cover',false,1)
   panel(256,512,256,128,'vent',true)
   panel(256,640,256,384,'blank')
   panel(512,512,512,384,'cover',false,2);panel(512,896,512,128,'rib',true)
 }
 if(i===1){
  for(let v=0;v<4;v++){
   const y=v*256,x=v%2?512:0
   panel(x,y,512,256,v===1?'service':v===3?'grip':'cover',!!(v%2),v%2?2:0)
   panel(512-x,y,256,256,v===3?'seal':'blank')
   panel(768-x,y,256,256,v===0?'hub':v===2?'grip':'cover',false,1)
  }
 }
 if(i===2){
  for(let j=0;j<4;j++){
   let x=j%2*512,y=(j>>1)*512
   panel(x,y,384,384,j===2?'hub':'seal',false,j)
   panel(x+384,y,128,384,j%2?'grip':'blank',true,1)
   panel(x,y+384,512,128,j===3?'rib':'blank',true)
  }
 }
 if(i===3){
  for(let j=0;j<2;j++){
   const y=j*512
   for(let k=0;k<4;k++)panel(k*256,y,256,128,(k+j)%2?'vent':'rib',true)
   panel(j*384,y+128,640,384,j?'grip':'cover',false,2*j)
   panel((1-j)*640,y+128,384,384,j?'hub':'service',false,j)
  }
 }
 if(i===4){
  for(let j=0;j<4;j++){
   const x=j%2*512,y=(j>>1)*512
   panel(x,y,512,512,j===3?'seal':'blank',false,j)
   for(let k=0;k<4;k++){
    const d=k*9
    local(x+256,y+256,k*Math.PI/2,()=>{
     seg(-187,0,0,-187,4,carbon,groove,.78)
     seg(-183,0,0,-183,1.8,mark,metal,.7)
     seg(-183,0,-120,-63,3.8,mark,metal,.48)
     seg(-100,0,0,-100,1.5,paint,rim,.54)
     seg(-24,-114,-24,-174-d,2,mark,metal,.38)
     screw(0,-201,4.3)
    })
   }
   for(let r=0;r<3;r++)ring(x+256,y+256,66+r*6,.21+r*2,4.5+r*2,2,r%2?edge:mark,die,.34)
  }
 }

 // Every mark that can cross the boundary gets a period-shifted copy.
 function wrapped(x,y,r,stroke){
  for(const u of [0,x<r?n:x>n-r?-n:0].filter((v,k)=>!k||v))
  for(const v of [0,y<r?n:y>n-r?-n:0].filter((v,k)=>!k||v))stroke(x+u,y+v)
 }
 function fracture(x,y,angle,d,count,organic){
  let a=angle
  for(let j=0;j<count;j++){
   a+=.98*(rng()-.5)
   const z=d*(.37+rng()*.66),dx=z*Math.cos(a),dy=z*Math.sin(a)
   const b=.25+(1-j/count)*(organic?3.5:2)
   wrapped(x,y,Math.ceil(d+23),(h,k)=>{
     if(organic){
      stain(h,k,b*6,'#412739',.52,true)
      seg(h,k,h+dx,k+dy,b*2.7,'#34252d','#977a55',.67,.67)
      seg(h,k,h+dx,k+dy,b,'#95828d','#b49049',.52,.83)
     }else{
      stain(h,k,17,'#ade0ef',.16)
      seg(h,k,h+dx,k+dy,b*1.7,'#17324b','#628868',.48)
      seg(h+2,k,h+dx+2,k+dy,b*.91,'#b3d4e5','#a37d64',.66)
     }
   })
   if(j%4===0&&count>6)fracture(x,y,a+(rng()<.5?1.18:-1.08),d*.69,5,organic)
   x=(x+dx+n)%n;y=(y+dy+n)%n
  }
 }
 if(i===1||i===2)for(let k=0;k<(i===2?13:8);k++)fracture(rng()*n,rng()*n,tau*rng(),i===1?27:18,16,i===2)
 for(let k=0;k<(i===4?86:280);k++){
  const radius=7+rng()**2*71,x=n*rng(),y=n*rng(),alpha=.06+rng()*.16
  const ink=[carbon,k%3?carbon:'#b0dee5',k%3?'#172124':'#614050',k%3?'#141c20':'#83482a','#0d0e18'][i]
  wrapped(x,y,radius,(h,v)=>stain(h,v,radius,ink,alpha,i===2))
 }
 const grainAngle=(i===3?.5:.23)
 for(let j=0;j<(i===4?260:780);j++){
   const x=rng()*n,y=rng()*n,w=rng()**3*71+2,a=grainAngle+(rng()-.5)*(j%2?1:6),v=j%3
   wrapped(x,y,76,(h,k)=>{
     seg(h,k,h+w*Math.cos(a),k+w*Math.sin(a),.38+(j%8)*.16,v?edge:carbon,v?metal:die,.12+(j%8)*.014,.24)
   })
 }
 const col=c.getImageData(0,0,n,n),pack=p.getImageData(0,0,n,n),mat=pack.data
 const relief=norm.createImageData(n,n),t=relief.data
 const height=new Float32Array(n*n)
 for(let y=0;y<n;y++){
  const machining=(rng()-.5)*8
  for(let x=0;x<n;x++){
   const j=(y*n+x)*4
   const raw=rng()-.5
   const z=raw*12+machining*.36,stain=Math.sin(tau*x/512)*Math.sin(tau*y/128)*6
   for(let b=0;b<3;b++)col.data[j+b]+=z+stain*.37
   mat[j+1]+=z*1.5+machining+stain
   height[y*n+x]=mat[j]+z*.38
  }
 }
 // The central difference and the two AO samples wrap on both axes.
 const H=(x,y)=>height[(y&1023)*1024+(x&1023)]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const j=(y*n+x)*4,h=H(x,y)
   let dx=0,dy=0,well=0
   for(const a of [1,3,7]){
     const l=H(x-a,y),r=H(x+a,y),b=H(x,y+a),u=H(x,y-a)
     dx+=(l-r)/a;dy+=(b-u)/a
     well+=Math.max(0,l+r+b+u-4*h)*(a===1?.36:.32)
   }
   dx*=.0098;dy*=.0098
   const v=127/Math.hypot(dx,dy,1)
   t[j]=128+v*dx;t[j+1]=128+v*dy;t[j+2]=128+v;t[j+3]=255
   const ao=tone(1-well*.00147,.55,1)
   for(let q=0;q<3;q++)col.data[j+q]*=ao
   mat[j]=ao*255
 }
 // A WebP encoder sees a hard edge at the canvas boundary and treats
 // its chroma differently from the matching panel joint in the middle.
 // Place the boundary on the flat instead. A 32 px cyclic translation
 // aligns codec blocks and mip levels. The deck shader reverses the UV
 // translation for all three maps, including the flipped image Y axis.
 const cut=32
 for(const [context,field]of [[c,col],[p,pack],[norm,relief]]){
  for(const x of [-cut,n-cut])for(const y of [-cut,n-cut])context.putImageData(field,x,y)
 }
 return [c,p,norm].map((v,n)=>v.canvas.toDataURL('image/webp',[.931,.868,.927][n]).split(',')[1])
}
