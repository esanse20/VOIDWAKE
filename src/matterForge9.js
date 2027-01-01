// Dark matter collection. All dimensions in the common 100 mm drawing frame.
// The studio can orbit the source cast; the HUD uses a single baked atlas.
import {forgeRelic} from './relicForge.js'
export function darkRelic(m){
 const {cast,tile,disk,arc,gem,tube,stud,eye,band,local,repeat,finish}=forgeRelic(m)
 const vent=(x,y,n=3,a=0)=>local(x,y,a,1,()=>{
  for(let i=0;i<n;i++)tile(i?'steel':'hot',0,5*i-(n-1)*2.5,12,2.1,10,1,.65,0,.24)
 })
 const plate=(x,y,r,z=3)=>{
  disk('graphite',x,y,r,z,9,8,1.3);disk('paint',x,y,r*.89,z+1,3,8,.75)
  arc('lamp',x,y,r*.72,2,z+2,130,220)
 }
 const pod=(x,y,a=0,f='paint')=>local(x,y,a,1,()=>{
  tile('metal',0,0,20,47,3,10,6)
  tile(f,0,-6,18,32,6,6,5)
  tile('gold',0,14,16,6,7)
  tile('lamp',0,20,11,3,5);stud(0,-14,3,8)
  tile('black',0,-2,9,13,7);tile('hot',0,-2,4,9,8)
 })
 const prism=(x,y,r,z=12)=>local(x,y,0,r/10,()=>{
  cast('gold','0,-15 11,0 0,15 -11,0',z-1,5,.9)
  cast('lamp','0,-12 8,0 0,12 -8,0',z,3,.44)
  cast('hot','0,-12 0,6 -8,0',z+1,2,.26)
 })
 const blade=(x,y,a,c='blade')=>local(x,y,a,1,()=>{
  cast(c,'-10,15 -8,-16 4,-34 11,14 5,22 -6,21',4,8,1)
  cast('paint','-2,-15 4,-22 9,11 -4,17',6,3,.6)
  band('lamp',-3,13,0,-10,2,8)
  stud(2,14,3.8,9)
 })
 const rotor=(n,r,c='paint')=>repeat(n,0,j=>{
  cast(j%2?c:'steel','-7,-11 -14,-31 4,-44 12,-41 12,-22 2,-11',4,7)
  band('hot',-7,-31,5,-37,2.9,6)
  stud(3,-23,3,7)
 })
 const housing=(w,h)=>{tile('graphite',50,50,w,h,4,10,10);tile('paint',50,50,w-6,h-6,6,5,8)}
 const orbit=(x,y,r)=>{arc('metal',x,y,r,8,4,0,360,7);arc('gold',x,y,r,2.4,6);arc('lamp',x,y,r-5,2.4,6,55,155)}
 const pin=(x,y,r=5,z=9)=>{disk('metal',x,y,r+2,z,4,8);gem('hot',x,y,r,z+1)}
 const brace=(x,y,a=0)=>local(x,y,a,1,()=>{
  tile('steel',0,0,23,49,6,10,6);tile('paint',0,3,17,28,8)
  for(const n of [-18,18])stud(0,n,3,9)
  vent(0,0)
 })
 switch(m.id){
 case 'pommel':
  local(49,50,37,1,()=>{
   tile('copper',0,0,21,59,2,8,4)
   for(let j=0;j<4;j++)tile('metal',0,-17+j*9,24,5,6)
   cast('gold','-39,-36 -10,-29 9,-29 39,-36 30,-19 1,-14 -29,-19',7,9)
   plate(0,26,17,8);prism(0,26,7,13);eye(0,-22,11,11)
  });break
 case 'gouge':
  local(54,48,33,1,()=>{
   cast('blade','-18,23 -14,-23 15,-48 21,-24 8,24',4,10,1.2)
   cast('steel','-6,-23 16,-43 4,21 -9,21',6,3)
   band('lamp',-4,-20,-6,12,3,7)
   tile('graphite',-5,27,48,22,10,11,5);tile('copper',-5,28,45,9,12)
   for(const i of [-20,10])stud(i,27,4,14)
  });break
 case 'bevel':
  cast('metal','8,69 15,28 85,28 92,69 75,85 25,85',3,10,2)
  cast('blade','6,17 94,17 74,48 26,48',6,7)
  cast('steel','26,46 74,46 83,32 17,32',8)
  for(const i of [25,75])vent(i,64,3,i<40?-40:40)
  prism(50,56,16)
  break
 case 'talon':
  for(let i=-1;i<=1;i++)blade(50+i*25,39+Math.abs(i)*10,i*17)
  cast('graphite','9,64 45,51 57,51 91,64 76,84 23,84',9,9)
  band('gold',20,73,81,73,6,12);eye(50,70,15,14)
  break
 case 'cleave':
  local(49,50,29,1,()=>{
   tile('steel',0,4,12,87,1,10)
   cast('frost','-42,-39 Q0,-17 42,-39 31,1 9,9 -9,9 -31,1',6,10,2)
   cast('metal','-35,-28 Q0,-13 35,-28 27,-6 0,8 -27,-6',9)
   prism(0,-14,13,12);tile('paint',0,29,17,27,6);vent(0,31)
  });break
 case 'parallax':
  orbit(50,50,39);arc('lamp',50,50,24,4,4,6,260)
  repeat(4,0,()=>{tile('white',0,-34,8,22,8);stud(0,-36,3.1,10)})
  eye(50,50,13,9);break
 case 'tripod':
  repeat(3,180,()=>{tile('steel',0,-28,13,36,3,9,3);tile('gold',0,-39,19,10,6);band('lamp',0,-16,0,-33,3,7)})
  plate(50,50,25);eye(50,50,16,10);break
 case 'axis':
  local(50,50,-37,1,()=>{
   tile('graphite',0,0,85,31,2,10,5);tile('steel',0,-5,75,14,5)
   for(const i of [-31,0,31])tile(i?'paint':'copper',i,0,14,45,9,9,4)
   tile('black',0,0,87,13,11,4);tile('hot',0,0,83,4,13);eye(0,0,11,14)
  });break
 case 'detent':
  arc('steel',50,46,34,11,2,0,360,9)
  for(let i=0;i<6;i++)arc(i===4?'hot':'paint',50,46,39,7,6,i*60,42)
  tile('copper',50,74,21,36,7,10);cast('white','55,13 61,54 37,47',9,6)
  eye(49,49,15,11);break
 case 'asterism':
  plate(50,50,29)
  repeat(5,14,()=>{band('gold',0,-39,22,-9,4,7);band('lamp',0,0,0,-31,2,9);pin(0,-36,6,11)})
  prism(50,50,14,13);break
 case 'billow':
  rotor(5,42);arc('lamp',50,50,31,3,7,21,300)
  eye(50,50,18,10);break
 case 'skid':
  local(50,51,30,1,()=>{tile('gold',0,1,42,18,3)
   for(const i of [-18,18]){
    tile('steel',i,-6,18,62,4,9,7);tile('paint',i,-7,14,42,7)
    band('hot',i,-20,i,9,3,8);tile('amber',i,34,6,16,6)
    stud(i,20,4,10)
   }
  });break
 case 'gust':
  for(let i=0;i<3;i++)local(50,24+i*24,0,1-i*.05,()=>{
   cast(i===1?'paint':'shell','-39,7 0,-17 39,7 31,13 0,-1 -31,13',4+i*3,8)
   band('hot',0,-11,25,4,2.6,6+i*3);stud(-24,4,3.4,7+i*3)
  });break
 case 'feint':
  for(let i=0;i<2;i++)local(33+32*i,56-i*14,22,1,()=>{
   tile(i?'paint':'steel',0,0,31,64,3+i*8,9,9)
   band('gold',0,-19,0,19,6,6+i*8);eye(0,-5,12,8+i*8)
  });break
 case 'crosswind':
  repeat(4,35,()=>{cast('shell','0,-5 -21,-26 1,-43 13,-35 6,-10',4,8)
   cast('paint','-15,-25 1,-37 7,-33 3,-15',6);band('hot',1,-32,-1,-18,3,8)})
  prism(50,50,12);break
 case 'inlay':
  housing(63,77)
  for(let i=-1;i<=1;i++){
   tile(i?'white':'copper',50+i*17,50,14,50,9,5,4)
   if(i){stud(50+i*17,34,3,11);stud(50+i*17,66,3,11)}
  }
  prism(50,50,11);break
 case 'bandage':
  housing(73,64);tile('white',50,50,42,48,9,7,7)
  for(let i of [0,90])tile('lamp',50,50,11,34,12,5,2,i)
  for(let i of [20,80]){stud(i,31,3,10);stud(i,69,3,10);tile('gold',i,50,7,24,9)}
  break
 case 'canopy':
  cast('metal','8,24 50,7 92,24 83,65 50,93 17,65',4,11,2)
  cast('paint','14,28 50,14 86,28 78,60 50,84 22,60',7)
  cast('frost','18,30 48,18 49,77 25,57',10)
  tile('gold',50,43,9,60,11);eye(50,43,14,14);break
 case 'oasis':
  arc('steel',50,57,35,9,1,34,292);arc('lamp',50,57,29,3,5,100,191)
  cast('green','50,5 71,44 Q75,72 50,74 Q25,72 29,44',7,12)
  prism(50,46,11);pin(50,85,5);break
 case 'lattice':
  orbit(50,50,42)
  for(const i of [-1,0,1])for(const a of [-29,29])local(50,50,a,1,()=>{
   tile(a<0?'steel':'gold',i*19,0,6,76-Math.abs(i)*9,a<0?5:10,5)
  })
  eye(50,50,13,14);break
 case 'dynamo':
  rotor(6,40,'gold');orbit(50,50,30)
  disk('metal',50,50,21,8,8,6);prism(50,50,12);break
 case 'overflow':
  for(let j=0;j<3;j++)local(50,23+27*j,0,1,()=>{
   tile('graphite',0,0,70,20,4,10,4)
   tile('gold',-8*j,0,60-16*j,12,8,5)
   band('hot',-24,0,23-j*15,0,3,10)
   stud(28,0,3,11)
  });break
 case 'cellar':
  local(52,52,15,1,()=>{
   tile('steel',0,-34,22,16,3);tile('metal',0,2,47,71,5,14,8)
   tile('lamp',0,2,31,57,7,7)
   for(let i=0;i<4;i++)tile('gold',0,-17+i*13,44,6,11,6)
   eye(0,2,10,14)
  });break
 case 'inductor':
  for(const i of [-24,24]){pod(50+i,48,0,'steel');stud(50+i,82,6,6)}
  for(let i=0;i<4;i++)tube(i%2?'copper':'lamp',[[23,23+i*11,8],[39,32+i*11,12],[61,22+i*11,12],[76,31+i*11,8]],3.2)
  break
 case 'supercell':
  plate(50,50,36)
  repeat(3,0,()=>{tile('steel',0,-34,28,17,8,7,4);tile('hot',0,-34,17,4,11)})
  arc('gold',50,50,25,4,10)
  cast('hot','61,21 31,55 48,55 40,78 72,40 55,40',14,6,1)
  break
 case 'entrance':
  local(49,50,27,1,()=>{
   tile('copper',0,24,12,44,2,7)
   arc('steel',0,0,23,11,6,90,180,6)
   for(const i of [-18,18]){tile('paint',i,-17,13,45,7,10,3);band('hot',i,-31,i,-6,4,9)}
   gem('pink',0,-10,9,10);stud(0,28,4,6)
  });break
 case 'spire':
  plate(50,66,25)
  cast('pearl','50,4 69,65 50,88 31,65',7,10,1.2)
  cast('violet','50,13 64,63 50,79',9)
  for(const radius of [28,39])arc('lamp',50,50,radius,3,6,45,69)
  prism(50,60,10);break
 case 'governor':
  arc('gold',50,50,39,7,3,0,360,7)
  repeat(3,17,()=>{band('steel',0,-34,0,0,11,6);eye(0,-32,10,10)})
  disk('violet',50,50,18,9,9,8);vent(50,50,3,0);pin(50,50,5,12);break
 case 'beads':
  tube('gold',[[26,12,1],[73,27,6],[46,46,3],[21,64,2],[63,85,6]],3.5)
  for(const [x,y,s] of [[25,15,9],[48,18,7],[73,27,10],[48,46,13],[25,65,12],[63,83,8]])eye(x,y,s,10)
  break
 case 'syzygy':
  orbit(50,50,43)
  arc('lamp',50,50,28,2,6)
  local(50,50,-42,1,()=>{
   band('gold',-42,0,42,0,5,9)
   eye(-31,0,10,11);eye(31,0,10,11);gem('violet',0,0,18,10);prism(0,0,10,20)
  });break
 case 'rime':
  repeat(6,0,()=>{band('frost',0,0,0,-40,8,7)
   for(let i of [-1,1])band('steel',0,-19,i*11,-29,5,9)
   pin(0,-39,3,10)})
  disk('white',50,50,12,11,5,6);gem('lamp',50,50,8,13);break
 case 'viscosity':
  for(let i of [-1,0,1]){tile(i?'steel':'paint',50+i*23,50,21,77-Math.abs(i)*24,4,9,8)
   tile('frost',50+i*23,50,13,66-Math.abs(i)*24,7)
   stud(50+i*23,24+Math.abs(i)*10,3,11)}
  tube('copper',[[21,36,10],[39,47,12],[48,38,10],[69,57,11],[78,42,10]],3.4)
  tube('lamp',[[21,48,10],[39,59,12],[48,50,10],[69,69,11],[78,54,10]],2.4)
  break
 case 'fungus':
  repeat(3,13,()=>{band('green',0,0,0,-26,13,1);disk('metal',0,-28,16,4,10,8)
   gem('green',0,-28,13,6);gem('lamp',-3,-31,6,11);pin(6,-26,3,13)})
  eye(50,50,13,12);break
 case 'tongs':
  for(let i of [-1,1])local(50,50,0,1,()=>{
   cast('steel',i<0?'-3,35 -33,1 -28,-28 -12,-41 -15,-8 8,26':'3,35 33,1 28,-28 12,-41 15,-8 -8,26',6,11)
   band('lamp',i*24,-21,i*23,1,4,9)
  })
  eye(50,75,14,12);prism(50,38,11);break
 case 'plume':
  cast('red','13,81 29,37 38,50 50,3 66,42 77,24 85,76 50,92',4,9)
  cast('amber','21,74 42,44 48,58 60,29 75,75 49,85',7)
  tile('metal',50,76,71,17,10,8,5);prism(50,61,13,14);stud(23,76,4,13);stud(77,76,4,13)
  break
 case 'socket':
  tile('steel',50,60,77,34,2,11,6)
  for(let i=0;i<3;i++){tile('gold',31+i*19,30,10,39,3,6);tile('lamp',31+i*19,20,5,12,7)}
  tile('paint',50,62,62,23,6,6);vent(31,63);vent(69,63);eye(50,62,13,13)
  break
 case 'caretaker':
  for(const i of [-1,1])pod(50+31*i,50,i*14,'shell')
  plate(50,50,28)
  for(const i of [0,90])tile('mint',50,50,12,36,10,5,2,i)
  pin(50,50,4,12);break
 case 'flare':
  local(51,48,35,1,()=>{
   cast('steel','-16,23 -12,-20 0,-44 12,-20 16,23 29,34 -29,34',6,11)
   tile('paint',0,0,21,42,9);tile('copper',0,25,27,12,12)
   eye(0,-5,9,13);tile('hot',0,40,9,12,8)
  });break
 case 'airlift':
  for(let i of [-1,1]){pod(50+30*i,48,i*14);band('gold',50,38,50+28*i,44,6,4);band('steel',50,59,50+28*i,54,7,6)}
  tile('white',50,50,32,68,8,12,9);eye(50,46,15,12);vent(50,70,2)
  break
 case 'pincer':
  arc('gold',50,52,33,8,2,48,256,7)
  for(const i of [-1,1]){blade(50+i*27,45,-i*14,'steel');eye(50+i*21,67,13,13)}
  prism(50,30,13,13);tile('lamp',50,85,16,6,8);break
 default:throw Error('Missing dark matter cast '+m.id)
 }
 return finish()
}
