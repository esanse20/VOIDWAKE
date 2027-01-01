// «Карантин». Одна карта на зал с разметкой пола, табличками, треснувшим стеклом и паром.
import * as T from '../vendor/three.module.min.js';
import {random} from './map.js';
import {machinery} from './stationStage.js'
import {frame,shade,ink,seal,graphite,steel,nickel,copper,bronze,teal,honey,ivory,pivot,vents,carrier} from './stationHull.js'
const {sin,cos,PI,min,max}=Math,tau=PI*2,sides=[-1,1];
const N=1536,top=256,H=N+top;


function atlas({w,h,layout,obstacles,s}){
  const ink='#06141c',bone='#d5e6db',amber='#ffab49',ice='#6ae5d2';
  const rand=random([s.run.seed,'шлюз',layout,s.run.node.id]),boss=layout===5;
  const canvas=document.createElement('canvas');
  canvas.width=N;canvas.height=H;
  const c=canvas.getContext('2d');
  function path(points,color,width,alpha=1,closed=false){
    c.globalAlpha=alpha;c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    if(closed)c.closePath();
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
    else {c.fillStyle=color;c.fill()}
  }
  function rect(x,y,a,b,color,alpha=1){
    c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(x,y,a,b);
  }
  function spin(x,y,a,fn){
    c.save();c.translate(x,y);c.rotate(a);fn();c.restore();
  }
  function label(msg,x,y,size,color,alpha=1){
    c.save();c.translate(x,y);c.scale(size/100,size/100);
    c.font='100px VOIDGLYPH, sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.globalAlpha=alpha;c.fillStyle=color;c.fillText(msg,0,4);c.restore();
  }
  function disc(x,z,r,col,alpha=1){
    c.globalAlpha=alpha;c.fillStyle=col;c.beginPath();c.arc(x,z,r,0,tau);c.fill();
  }
  function glow(x,y,r,color,a){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);
    g.addColorStop(1,color+'00');rect(x-r,y-r,r*2,r*2,g,a);
  }
  function band(x,y,len,h,alpha=1){
    rect(x,y,len,h,ink,.65*alpha);
    const n=max(1,Math.floor(len/(1.46*h))),step=len/n;
    for(let i=0;i<n;i++){
      const u=x+i*step;
      path([[u,y+h],[u+step*.52,y+h],[u+step,y],[u+step*.48,y]],amber,0,.92*alpha);
    }
  }
  function crack(x,y,r,pale){
    for(let k=0;k<8;k++){
      const pts=[[x,y]],a=k*tau/8+.4*rand(),l=r*(.33+rand()*.65);
      for(let j=1;j<=6;j++){
        const d=a+.29*(rand()-.5);
        pts.push([x+l*j*sin(d)/6,y+l*j*cos(d)/6]);
      }
      const col=pale?bone:ink;
      if(!pale)path(pts.map(([xx,yy])=>[xx,yy+.023]),bone,.029,.42);
      path(pts,col,pale?1.7:.036,.81);
      const [u,v]=pts[3];
      path([[u,v],[u+.11*l*sin(a+.84),v+.12*l*cos(a+.84)],[u+.25*l*sin(a+.65),v+.28*l*cos(a+.65)]],col,pale?1:.018,.74);
    }
  }
  // Неподвижные надписи на металле в верхней полосе атласа.
  rect(0,0,802,126,ink);rect(6,7,128,112,amber);
  label('01',70,63,90,ink);
  label(boss?'БЛОКИРОВКА':'ИЗОЛЯТОР',465,65,boss?75:88,bone);
  rect(150,106,628,5,boss?amber:ice);
  // One extra stencil fits between the lock tag and the fractured glass.
  rect(806,0,295,126,ink);
  c.save();c.translate(953,65);c.scale(295/662,1);
  label('ШЛЮЗ',0,0,88,ice);c.restore();
  rect(814,106,279,5,ice);
  for(let j=0;j<4;j++){
    const x=275*j,msg=j===3?'АВАРИЯ':'ПРОБА '+(j+1);
    rect(x,135,270,102,ink);
    label(msg,x+136,185,54,j===3?amber:bone);
    rect(x+11,223,248,5,j===3?amber:ice);
  }
  c.save();c.beginPath();c.rect(1108,0,226,250);c.clip();crack(1214,143,195,true);c.restore();
  glow(1436,116,94,'#d0ebeb',.75);glow(1439,100,66,'#c3d8e6',.37);

  c.save();c.beginPath();c.rect(0,top,N,N);c.clip();
  c.translate(N/2,top+N/2);c.scale(N/(2*w),N/(2*h));
  // Рельефные канавки и полосы лака на старой разметке.
  function groove(pts,thickness=.05){
    path(pts.map(([x,z])=>[x,z+.036]),bone,thickness,.32);
    path(pts,ink,thickness,.86);
  }
  function stamped(msg,x,z,r,alpha=.53){
    label(msg,x,z+.04,r,ink,alpha+.13);label(msg,x,z,r,bone,alpha);
  }
  const dial=boss?4.8:layout===2?2.45:3.3;
  if(layout!==1){
    disc(0,0,dial-.28,'#0e2429',.169);
    const l=boss?2.33:1.55;
    spin(0,boss?-.5:0,0,()=>{
      // Пиктограмма изолирующей камеры, разделённая тремя затворами.
      for(let i=0;i<3;i++)spin(0,0,i*tau/3,()=>{
        path([[-.47*l,.42*l],[0,.66*l],[.47*l,.42*l],[.47*l,.19*l],[0,.41*l],[-.47*l,.19*l]],bone,0,boss?.19:.14);
        rect(-.038*l,.74*l,.076*l,.16*l,amber,.32);
      });
      disc(0,0,.17*l,ink,.47);disc(0,0,.129*l,bone,.21);
    });
    if(layout!==2){
      const inlay=boss?2.25:1.69;
      stamped(boss?'КАРАНТИН':'01',0,inlay,boss?.53:.57,.4);
      for(const q of sides)rect(q*(boss?2.15:.99)-.29,inlay-.04,.58,.08,amber,.51);
    }
  }
  for(const q of sides){
    const x=(w-1.6)*q;
    spin(x,0,PI/2*q,()=>{
      groove([[-h+.45,.15],[h-.45,.15]],.09);
      for(let z=-h+.69;z<h-1.8;z+=2.21){
        band(z,-.119,1.14,.206,.61);
        rect(z+1.23,-.072,.43,.111,ice,.38);
      }
    });
    const sx=q*(w>9?5.8:3.28);
    // Врезанные в пол сервисные люки с прорезями и запорными штифтами.
    for(const z of [-h+1.31,h-1.18]){
      const x=w<8?3.34*q:sx;
      spin(x,z,q===1?PI:0,()=>{
        const a=w<8?1.25:1.86;
        const shell=[[-a,-.54],[-a+.2,-.74],[a,-.74],[a,.524],[a-.216,.74],[-a,.74],[-a,-.54]];
        path(shell,'#03141e',0,.32);groove(shell);
        for(const y of sides){
          groove([[-a+.21,y*.56],[a-.25,y*.56]],.038);
          for(const j of sides)disc(j*(a-.31),y*.42,.056,ink,.81);
        }
        for(let j=0;j<20;j++){
          const u=(j-9.5)*(a-.49)/10;
          rect(u,.27,.059,.18,bone,.26);rect(u,-.41,.059,.82,ink,.7);
        }
        for(let k=0;k<3;k++)rect(a-.15,-.239+k*.172,.085,.097,k?amber:ink,.64);
      });
    }
    for(const z of [-h+.99,h-1.04]){
      const ax=2.1*q;
      path([[ax,z-.29],[ax+.31*q,z],[ax,z+.29]],bone,.047,.57);
    }
    const x0=q*min(w-2.82,dial+1.87);
    groove([[x0,-h+2.25],[x0,-2.16],[x0+q*.53,-1.62],[x0+q*.53,1.46],[x0,2],[x0,h-2.12]],.063);
    for(let j=0;j<5;j++)rect(q*.981-.09,-h+2.23+j*.17,.18,.051,bone,.53);
  }
  // Маркировка аварийного поста и полосы, которыми помечены пути тележек.
  const col=(s.run.node.depth+1).toString().padStart(2,'0');
  if(w>8){
    const x=w-(layout===0?3.2:3.59);
    spin(-x,.09,0,()=>{
      stamped('01',0,-.17,1.4,.51);
      band(-.787,.57,1.57,.156,.58);
      stamped('КАРАНТИН',0,.984,.296,.59);
    });
    spin(x,layout===0?-.086:.285,0,()=>{
      const tri=[[0,-.91],[-.817,.538],[.817,.538],[0,-.91]];
      path(tri,ink,0,.44);path(tri,amber,.088,.63,true);
      rect(-.071,-.433,.142,.49,amber,.74);disc(0,.248,.085,amber,.74);
      stamped('СЕКЦИЯ '+col,0,.96,.29,.58);
    });
  }
  stamped('ШЛЮЗ',0,-h+2.54,.314,.54);
  for(const o of obstacles){
    const v=o.r+.31;
    const oct=Array.from({length:9},(_,j)=>[o.x+v*sin((j+.5)*PI/4),o.z+v*cos((j+.5)*PI/4)]);
    path(oct,ink,.28,.7);path(oct,amber,.036,.6);
    for(let n=0;n<8;n++)spin(o.x,o.z,n*PI/4,()=>{
      rect(-.17,.92*v-.06,.34,.12,n%2?bone:amber,.7);
    });
  }

  // Копоть, лёд и следы протечки ведут от разбитого изолятора к шлюзу.
  const sign=layout%2?1:-1;
  glow(sign*6.08,-h+1.04,3.8,'#ff912a',.28);
  glow(-sign*4.06,-h+.61,2.77,'#54ffdb',.25);
  glow(-w+1.21,.38,3.77,'#ff8b38',.23);
  glow(w-.69,-2,3.24,'#ffc156',.24);
  const ax=sign*min(w-2.03,5.98);
  const spill=[[ax,-h+.21],[ax-.38*sign,-h+1.8],[ax-1.41*sign,-h+3.4],[ax-2.87*sign,-h+3.58]];
  path(spill,ink,.19,.64);path(spill,'#46837f',.046,.55);
  path([[ax-2.87*sign,-h+3.58],[ax-3.13*sign,-h+3.46],[ax-3.33*sign,-h+3.82]],ink,.064,.63);
  for(let i=0;i<48;i++){
    const z=-h+.28+rand()*2.68,x=ax+(rand()-.68)*1.78;
    const r=rand()**3*.47+.021;
    spin(x,z,-.11,()=>{c.scale(1.7,1);disc(0,0,r,ink,.46);disc(0,0,r*.85,'#21786b',.26)});
  }
  for(let i=0;i<14;i++){
    spin(ax-sign*(.097*i+.42*sin(i*.36)), -h+.54+i*.368,.17+sin(i*.33)*.33,()=>{
      const d=(i%2?.15:-.15);
      for(let j=0;j<3;j++)rect(d,-.111+j*.106,.166,.081,ink,.67-i*.035);
    });
  }
  for(const [x,z,r] of [[ax,-h+2.01,1.55],[-sign*(w-2.94),h*.27,1.18],[sign*2.7,h-1.02,1.47]]){
    glow(x,z,r,ink,.78);crack(x,z,r,false);disc(x,z,.118,ink);
    for(let i=0;i<23;i++){
      spin(x+rand()*1.85-.92,z+rand()*1.74-.87,rand()*tau,()=>{
        const d=.023+rand()*.127;
        path([[-d,0],[d,d*.27],[0,d*.64]],i%2?bone:ice,0,.19+.21*rand());
      });
    }
  }
  for(let j=0;j<4;j++)spin(-w*.54+.083*j,2.14+j*.13,-.78,()=>{
    path([[0,0],[2.67,.01],[2.86,-.027]],ink,.064,.42);
    path([[.15,.036],[2.51,.039]],bone,.026,.29);
  });
  // Сколы краски. Стирается только напечатанный слой, сквозь щели видна фактура настила.
  c.globalCompositeOperation='destination-out';
  for(let j=0;j<1700;j++)rect((rand()*2-1)*w,(rand()*2-1)*h,.03+rand()**4*.22,.013+rand()*.033,ink,rand()*.89);
  c.restore();
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.userData.ward=true;
  return map;
}

function patch(w,h,x,y,dx,dy){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setXY(j,(x+dx*uv.getX(j))/N,1-(y+dy*(1-uv.getY(j)))/H);
  return g;
}

// The outer race is fixed to four split bearings. An inner ring of inspection
// lamps rotates behind the sampling cabinets, clear of the service hatch.
function isolation(ctx,M,print){
 const {w,h,piece}=ctx,p=shade[0]
 const {B,joint,glow}=M
 const y=.38,z=-h-3.54,R=5.69
 const F=frame(B,0,y,z),{rim,plate,box,rod,path}=F
 rim(ink,0,0,0,R+.73,1.42,.97,0,tau,52,true,graphite)
 rim(p.body,0,0,.512,R+.64,.141,.184,0,tau,52,true,steel)
 rim(steel,0,0,.502,R-.477,.192,.151,0,tau,48,true,bronze)
 for(const q of sides){
  const u=q*(R+.53)
  F.face(steel,[[5.467,-3],[6.816,-3],[6.89,2.073],[5.86,3.226],[5.482,3.106]].map(([x,v])=>[q*x,v]),-.76,1.259,graphite)
  F.box(seal,u,-4.737,-.337,.774,6.028,.813)
  rod(steel,[u,-1.543,-.51],[u*1.499,-4.617,-.21],.24,.232,5)
  for(let n=0;n<3;n++){
   const v=n*1.173-1.433
   F.box(steel,u,v,.021,1.168,.369,1.212)
   F.box(copper,u,v+.028,.59,.729,.203,.241)
  }
  for(const a of [.62,.951]){
   const X=q*cos(a),Y=sin(a)
   const x=X*(R+.266),v=Y*(R+.266)
   F.rod(ink,[x,v,-.72],[x,v,.81],.457,.494,8)
   pivot(F,x,v,.779,.412,p.mark,bronze)
   F.rod(copper,[x,v,-.479],[X*(R+1.123),Y*(R+1.123),-.479],.213,.147,6)
  }
  for(let n=0;n<3;n++){
   const k=n*.257,a=2.139+k,d=3.492+k
   path(n===1?bronze:ink,[[a*q,d,1.113],[3.199*q,d+.621,1.674],
    [5.172*q,d+1.063,1.29],[7.713*q,d+.723,1.54],[9.393*q,2.859,2.039],
    [q*(w-1.254),.459,1.713],[q*(w-.92),-3.136,1.769]],.123,6)
  }
 }
 for(let j=0;j<20;j++){
  const a=j*tau/20
  rim(j%2?p.pale:steel,0,0,.56,R+.476,.337,.136,a+.036,.246,4,true,graphite)
  rim(j%3?honey:bronze,0,0,.638,R+.309,.074,.028,a+.059,.19,4,true)
 }
 joint('Ротор изолятора',0,y,z+.647,G=>{
  for(let j=0;j<12;j++){
   const a=j*PI/6
   G.rim(j%3?p.body:p.pale,0,0,.028,R+.116,.536,.309,a+.019,.487,5,true,steel)
   G.rim(j%2?honey:p.mark,0,0,.212,R-.039,.108,.086,a+.063,.38,5,true)
   const X=cos(a),Y=sin(a),A=[X*(R-.027),Y*(R-.027),.103]
   const b=a+.153
   G.rod(steel,A,[cos(b)*(R-1.09),sin(b)*(R-1.09),.136],.189,.071,4)
  }
 },(g,t,arrival,release,level)=>{g.rotation.z=t*.174+arrival*.674-release*.928+level*.179})
 // A bracket bridges the gap above the large iris. The existing atlas
 // supplies the physical inscription. The lowest flange sits at y=4.82.
 const S=frame(B,0,5.243,-h-.961)
 S.plate(steel,0,0,0,4.659,.832,1.114,.176,nickel,.046)
 S.plate(ink,0,0,.551,3.957,.737,.211,.098,copper,.042)
 piece(print,patch(.616,.562,1,1,136,124),-1.5,5.224,-h-.293)
 const tag=new T.Mesh(patch(3,.562,137,1,662,124),print)
 tag.name='Указатель изолятора';tag.position.set(.308,5.224,-h-.293);M.group.add(tag)
 let unlocked=false
 ctx.animated.push(()=>{
  if(unlocked===!!ctx.s.complete)return
  unlocked=!unlocked
  const uv=tag.geometry.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setX(j,((unlocked?807:137)+(j%2)*(unlocked?293:662))/N)
  uv.needsUpdate=true
 })
 for(const q of sides){
  S.rod(steel,[2.09*q,-.103,-.042],[3.098*q,-1.874,-.413],.165,.197,5)
  S.rod(ink,[1.807*q,.031,-.338],[2.114*q,-.145,-2.613],.143,.161,6)
  pivot(S,2.093*q,0,.49,.193)
  S.box(honey,q*1.363,.427,.088,.504,.039,.334)
 }
 glow(0,5.623,-h-1.91,0xf79635,3.9)
}

function labEquipment(ctx,M,print){
 const {w,h,layout,cyl,piece,ao}=ctx
 const {B,joint,glow}=M,p=shade[0]
 const z=-h-1.318,broken=(layout%2?1:-1)*6.183
 const solution=new T.MeshStandardMaterial({color:0xd9a044,emissive:0x9a420a,
  transparent:true,opacity:.32,roughness:.22,metalness:.079,depthWrite:false})
 const cells=[]
 function device(x,y,z,burst=false,side=false){
  const F=frame(B,x,y,z),{turn,rod,path,plate}=F
  turn(0,0,0,[[-.229,.853],[.027,.952,seal],[.136,.92,steel],[.191,.908,bronze],
    [.258,.864,p.pale],[.301,.792,honey],[.388,.782,p.body],[.429,.693,steel],[.467,0,ink]],12)
  cyl(solution,x,y+1.088,z,.646,1.421,12)
  if(!burst){
   turn(0,0,0,[[1.724,0],[1.724,.731,ink],[1.814,.816,copper],[2.017,.796,p.rim],
    [2.087,.676,steel],[2.199,.654,seal],[2.257,.464,bronze],[2.273,.379,honey],[2.28,0,steel]],12)
   // Apparent depth in the illuminated ampoule comes from a pair of wound
   // leads around an opaque sample. Only the outer wall uses transparency.
   turn(0,0,0,[[.463,.193],[.595,.128,bronze],[1.015,.332,0xd66a20],
    [1.328,.286,0xfe942a],[1.602,.097,honey],[1.767,.089,ivory]],7)
   for(const q of sides){
    path(q>0?bronze:0x8e4632,[[.16*q,.476,.089],[.383*q,.822,.103],
     [.228*q,1.398,.169],[.337*q,1.633,-.009],[.366*q,1.816,.033]],.048)
   }
   cells.push([x,y,z])
  }else{
   // Displaced metal halves, a torn hose and a crack in the chamber.
   F.rod(p.pale,[-.139,1.751,-.039],[.009,1.953,-.034],.757,.767,10)
   F.rod(graphite,[.009,1.953,-.034],[.172,2.127,-.041],.723,.639,10)
   rod(copper,[.051,2.127,-.026],[.161,2.267,.034],.212,.153)
   path(ink,[[.092,.452,.227],[.441,.927,.349],[.501,1.361,.291],[.317,1.416,.244]],.073)
   rod(copper,[.317,1.416,.244],[.267,1.338,.263],.071,.029)
   piece(print,patch(1.09,1.31,1112,8,211,235),x,y+1.071,z+.675)
  }
  for(const q of sides){
   const u=q*.637
   F.rod(seal,[u,.397,.296],[u,1.832,.302],.086,.096,6)
   F.rod(burst&&q>0?bronze:steel,[u,.476,.344],[u,1.667,.356],.073,.052,5)
   for(const v of [.473,1.63])F.box(nickel,u,v,.334,.199,.116,.21)
   if(!burst)F.rod(side?p.mark:honey,[u*.776,.495,-.239],[u*.828,1.726,-.234],.044,.051,5)
  }
  plate(seal,0,.164,.88,.976,.151,.078,.032)
  for(let j=-1;j<=1;j++)F.box(burst?bronze:j?p.pale:teal,j*.19,.169,.922,.128,.041,.018)
 }
 let index=0
 for(const q of sides){
  // Four specimen bays share a delivery rail. Deliberately leave room for
  // the counter-rotating bearing and its service hatch between left and right.
  const A=frame(B,5.061*q,0,z)
  A.lid(graphite,0,.02,0,4.479,1.51,2.483,.267,steel,.131)
  A.lid(p.body,0,.819,0,4.539,.239,2.369,.216,nickel,.07)
  A.plate(ink,0,.421,1.191,4.251,.714,.22,.141,steel,.045)
  A.plate(graphite,0,3.973,-.814,4.512,.684,.875,.148,steel,.061)
  A.box(copper,0,4.181,-.322,4.369,.098,.186)
  for(const edge of sides){
   const X=edge*2.091
   A.rod(steel,[X,.776,-.669],[X,4.171,-.669],.155,.178,5)
   pivot(A,X,3.865,-.336,.176,p.mark)
  }
  for(const a of q<0?[6.183,3.987]:[3.987,6.183]){
   const x=q*a,burst=x===broken,F=frame(B,x,0,z)
   const y=.914
   device(x,y,z,burst)
   for(const sign of sides){
    const u=sign*.419
    F.path(sign<0?graphite:bronze,[[.13*sign,2.998,.054],[u,3.492,.009],[u*1.264,3.84,-.61]],.106,6)
    F.box(steel,u*1.264,3.796,-.403,.347,.31,.491)
   }
   F.plate(p.pale,0,.715,1.179,1.918,.596,.307,.113,steel,.042)
   F.plate(ink,0,.714,1.348,1.716,.471,.054,.041)
   piece(print,patch(1.626,.408,275*(burst?3:index++),136,268,98),x,.715,z+1.381)
   for(let j=-2;j<=2;j++)F.box(burst&&j<0?honey:burst?steel:j===0?teal:p.mark,j*.271,.287,1.298,.162,.083,.05)
   ao(x,-h+.123,3.076,2.67)
   if(burst)glow(x,2.059,z+.509,0xfb7038,1.6)
  }
  const X=9.362*q
  const C=frame(B,X,0,z)
  C.lid(seal,0,-.415,0,3.934,1.421,2.562,.361,steel)
  C.lid(steel,0,.287,0,3.927,.157,2.363,.341,p.pale)
  C.plate(graphite,0,1.734,-.862,3.951,3.338,.552,.344,steel,.103)
  if(q<0){
   vents(C,-.294,2.762,-.541,2.276,.817,5,true)
   carrier(C,-.847,.362,.162,1.588,1.033,1.339,copper,honey)
   carrier(C,.952,.362,.138,1.553,1.427,1.326,p.mark,teal)
  }else{
   for(let j=-1;j<=1;j++){
    const u=j*1.036
    C.plate(j===1?bronze:p.body,u,1.63,-.173,.931,2.639,.882,.119,steel,.056)
    vents(C,u,2.189,.316,.704,.986,6,j===1)
    C.plate(ink,u,1.182,.306,.672,.727,.084,.093)
    C.box(j===1?honey:p.mark,u,1.339,.355,.447,.041,.059)
   }
   C.path(ink,[[1.027,1.118,.406],[.937,.657,.787],[.416,.434,.73],[.264,.561,.592]],.078,6)
  }
  ao(X,-h,5.016,2.788)
  // Two supply tanks in a saddle. The eastern pair is set lower to keep
  // silhouettes outside the camera sightline near the very edge of the deck.
  const side=q*(w+1.939),Y=q<0?.163:-.626,Z=-h*.168
  const S=frame(B,side,Y,Z,-q*PI*.5)
  S.lid(seal,0,-1.328,0,4.826,2.364,2.278,.293,steel)
  S.lid(p.body,0,-.057,0,4.969,.249,2.363,.273,nickel,.091)
  for(const j of sides)device(side,Y+.038,Z+1.061*j,false,true)
  for(let k=0;k<2;k++){
   const d=-1.118-.287*k
   S.path(k?bronze:graphite,[[-h+2.059,-2.489,d],[-3.716,.557,d],[-.743,1.91,d],
    [2.611,.286,d],[h-1.029,-1.712,d]],.151,6)
  }
  const rack=frame(B,side,-.612,h*.653,-q*PI*.5)
  rack.lid(graphite,0,-.605,0,4.137,1.034,2.271,.285,steel,.103)
  for(const j of sides)carrier(rack,j*.964,-.057,0,1.813,.983,1.451,j<0?steel:copper,j>0?honey:p.mark)
 }
 joint('Взвесь в колбах',0,0,0,G=>{
  for(const [x,y,z] of cells)for(let k=0;k<6;k++){
   const a=k*2.374
   G.stem(k%3?honey:ivory,x+.465*cos(a),y+.69+.179*k,z+.455*sin(a),.039,.042,.016,4)
  }
 },(g,t)=>{g.position.y=.127*sin(t*1.611);g.position.x=.043*sin(t*1.281)})
 const steam=new T.MeshBasicMaterial({map:print.map,transparent:true,opacity:.23,
  depthWrite:false,blending:T.AdditiveBlending})
 const cloud=new T.Group();ctx.stat.add(cloud)
 cloud.position.set(broken,2.945,z)
 const b=ctx.batch(cloud)
 for(let j=0;j<3;j++)b.piece(steam,patch(.929+.26*j,1.142+.258*j,1346,22,184,184),.123*j,j*.337,.163,0,.357)
 b.end()
 ctx.animated.push((t,p,dt,reduced,quality,busy=0)=>{
  cloud.visible=quality!==0&&busy<.83
  const u=reduced?0:t
  cloud.position.x=broken+.133*sin(u*1.413)
  cloud.position.y=3.113+.226*sin(u*1.762)
  steam.opacity=(.218+.048*sin(u*1.73))*(1-busy*.52)
 })
}
export function ward(ctx){
 const {piece,h,w}=ctx
 const M=machinery(ctx,'Карантин · галерея изоляторов')
 const print=new T.MeshBasicMaterial({map:atlas(ctx),transparent:true,depthWrite:false})
 piece(print,patch(w*2,h*2,0,top,N,N),0,.007,0,-PI/2)
 isolation(ctx,M,print)
 labEquipment(ctx,M,print)
 M.finish()
}
