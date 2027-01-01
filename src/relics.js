import {darkRelic} from './matterForge9.js'
import {forgeRelic} from './relicForge.js'

// Original 3D modules, one drawing per real entry in data/gear.
// The inventory atlas uses a common light rig and size, not rarity filters.
export function relic(m){
 if(m.nine)return darkRelic(m)
 const {cast,tile,disk,arc,gem,tube,stud,eye,band,local,repeat,finish}=forgeRelic(m)
 const screw=(x,y,r=3.12,z=7)=>stud(x,y,r,z)
 const stone=(c,x,y,r,z)=>disk(c,x,y,r,z,2,6,.47)
 const lamp=(x,y,d=2.1,z=9)=>disk('hot',x,y,d,z,1.43,10,.39)
 const spark=(x,y,s,a=0,z=7)=>local(x,y,a,s,()=>{
    cast('lamp','0,-11 3,-3 9,0 3,3 0,11 -3,3 -9,0 -3,-3',z,2,.53)
    gem('pilot',0,0,2.4,z,1.63)
 })
 const ring=(x,y,d,z=3)=>{
   arc('graphite',x,y,d,12,z,-30,360,7,1.22)
   arc('steel',x,y,d-.6,3,z+1)
   arc('gold',x,y,d-10,2.13,z+1)
   arc('lamp',x,y,d-5.7,2.02,z+.65)
 }
 const bolt=(x,y,s,a=0,z=9)=>local(x,y,a,s,()=>{
   cast('hot','6,-24 -13,3 -3,3 -7,24 14,-4 3,-4',z,3,.59)
   cast('lamp','4,-19 -9,0 -1,0 -3,11 6,-2 1,-2',z+.81,1,.29)
 })
 const cross=(x,y,s,c='white',z=7)=>local(x,y,0,s,()=>{
   cast(c,'-5,-16 5,-16 5,-5 16,-5 16,5 5,5 5,16 -5,16 -5,5 -16,5 -16,-5 -5,-5',z,3,.95)
 })
 const rivets=(x,y,d,n,a=0,z=7)=>repeat(n,a,()=>screw(0,-d,2.5,z),x,y)
 const feather=(n,x,y,s,a,z)=>local(x,y,a,s,()=>{
   cast('graphite','-6,-6 38,-6 54,-10 44,2 28,7 0,7 -9,2',z,6,1)
   cast(n?'shell':'steel','-5,-5 37,-5 49,-7 37,-1 9,3 -5,3',z+2,2,.61)
   band('lamp',0,4,26,4,2,z+2)
 })
 switch(m.id){
 case 'edge':
   cast('metal','10,78 44,20 93,5 76,54 21,90',3,8,2)
   cast('blade','16,77 47,23 90,8 55,46',6,3,1)
   cast('paint','89,9 73,52 22,85 51,48',6,3,1)
   cast('lamp','88,11 57,50 21,82 60,41',8,3,.72)
   cast('core','27,54 47,22 63,18 49,31',8,3,.63)
   band('copper',16,64,35,83,10,9,7)
   screw(26,73,4.2,11)
   for(let j=0;j<3;j++)band('gold',49+j*7,60-j*5,54+j*7,66-j*5,2.2,8)
   break
 case 'plate':
   cast('black','50,5 88,19 83,59 71,80 50,96 29,80 17,59 12,19',1,12,2)
   cast('gold','50,7 87,21 79,60 68,78 50,92 32,78 21,60 13,21',4,4,1.37)
   cast('paint','50,13 80,24 74,58 63,75 50,85 37,75 26,58 20,24',6,3,1)
   cast('shell','48,16 48,76 38,68 28,49 25,26',9,4,1.54)
   cast('steel','53,15 74,26 71,47 61,66 53,76',8,3,1.45)
   band('lamp',51,21,51,81,2.68,10)
   cast('graphite','21,23 50,11 79,23 76,32 50,23 23,32',11,4,.86)
   eye(50,41,11,13);screw(31,25);screw(70,25)
   break
 case 'wing':
   for(let j=3;j>=0;j--)feather(j%2,26+j*1.12,38+j*11,1.3-j*.17,-18+j*4,5-j)
   cast('paint','7,64 22,35 36,37 48,58 37,81 21,89 19,73',8,9,2)
   cast('vivid','11,63 21,42 27,43 22,66',11)
   eye(31,59,12,13)
   break
 case 'rapid':
   local(50,50,-37,1,()=>{
    for(let i=0;i<3;i++)band('lamp',-49-i*4,12*i-12,-19,12*i-12,3,2)
    tile('metal',3,0,62,43,4,12,8)
    tile('graphite',3,0,62,26,7,4,6)
    tile('paint',-18,0,13,39,9,7,3)
    for(let i=0;i<3;i++)band('blade',-14,i*10-10,17,i*10-10,3.8,11)
    tile('copper',21,0,9,32,12)
    cast('vivid','27,-15 40,-11 51,0 40,11 27,15',7,9,1.2)
    tile('gold',-23,0,5,39,12)
    for(let i=0;i<2;i++)lamp(22,9-i*18)
   })
   break
 case 'claw':
   for(let j=2;j>=0;j--)local(39+j*17,23+j*12,12-j*6,1-j*.07,()=>{
    cast('graphite','-10,-9 3,-12 10,0 6,12 Q-20,28 -23,62 Q-30,31 -10,7',4,7,1.36)
    cast('blade','0,9 Q-21,32 -23,60 Q-14,35 7,15 8,6',8,4,1.12)
    cast('vivid','-21,54 Q-19,32 -6,13 0,13',10,3,.54)
    tile('paint',0,0,19,16,9,6,4)
    screw(0,-1,4.11,12)
   })
   break
 case 'fang':
   cast('metal','22,14 44,5 74,12 86,31 73,49 59,53 37,44 23,34',6,13,2.19)
   cast('shell','32,34 73,28 C71,71 33,84 15,95 Q42,74 32,34',3,12,2.09)
   cast('blade','57,41 67,42 Q55,76 22,89 Q53,65 57,41',6,4,.94)
   cast('red','34,43 49,46 Q47,67 27,85 Q41,61 34,43',7,5,.83)
   band('copper',26,28,69,44,12,9,6)
   band('gold',28,32,68,46,3,12)
   band('steel',33,11,76,23,9,9)
   eye(65,27,13,13);screw(34,24,4,13)
   break
 case 'sweep':
   ring(50,50,37)
   repeat(3,-45,()=>{
     cast('vivid','-19,-29 Q8,-54 35,-38 Q4,-37 -8,-22',9,4,1)
     cast('blade','-18,-30 Q5,-53 29,-40 Q6,-43 -11,-28',11,2,.47)
     band('gold',-10,-29,-6,-17,5,7)
   })
   disk('graphite',50,50,14,5,7,10);spark(50,50,1.44,10,8)
   break
 case 'shatter':
   cast('metal','19,19 50,9 43,34 56,42 37,57 43,73 26,90 11,57',5,9,2)
   cast('metal','67,11 88,35 92,62 59,87 54,61 70,43 56,31',5,9,2)
   cast('white','24,22 47,13 38,37 48,44 16,54',8,4,1)
   cast('steel','80,30 86,57 59,78 58,61 75,45 61,30',8,4,1)
   cast('vivid','23,62 32,59 37,72 29,80',9)
   cast('lamp','57,7 50,32 63,41 45,58 49,77 32,94 42,75 40,57 57,42 45,34',7,4,.52)
   for(const [x,y,a] of [[11,34,32],[86,18,-32],[76,82,45]])tile('gold',x,y,6,11,9,4,2,a)
   break
 case 'impact':
   ring(45,50,30)
   repeat(4,45,()=>{
    tile('paint',0,-29,26,18,8,8,3);tile('gold',0,-25,19,6,10);screw(0,-32,3,12)
   },45,50)
   disk('graphite',45,50,18,5,9,12)
   cast('shell','29,41 60,41 58,52 52,57 50,66 39,66 36,55 29,51',10)
   band('black',33,50,55,50,3,12);band('black',41,60,48,60,3,12)
   spark(81,22,1.25,10,12);spark(84,58,.92,30,10)
   break
 case 'lava':
   cast('graphite','16,83 7,62 21,30 41,12 72,9 95,48 86,76 57,92',3,10,2)
   cast('paint','22,81 10,62 25,32 41,17 73,12 87,48 82,74 57,89',5,4,1)
   cast('hot','15,61 41,38 59,38 71,17 67,39 83,53 65,47 49,56 47,83 38,60',7,2,.63)
   for(const [x,y,r] of [[48,25,11],[27,44,10],[30,71,11],[60,68,13],[74,36,9],[78,60,7]]){
     disk('metal',x,y,r,9,5,5,1.21)
     disk('graphite',x+1,y+1,.78*r,10,4,5,.93)
   }
   for(const [x,y] of [[37,42],[55,49],[43,65],[68,47]])lamp(x,y,2.5,12)
   break
 case 'spark':
   band('metal',27,74,72,25,11,0,9)
   for(const [x,y,a] of [[73,22,44],[23,76,-139]]){
    local(x,y,a,1,()=>{
      tile('metal',0,1,35,23,4,8,7)
      tile('blade',0,-3,25,19,6,6,3)
      tile('paint',0,3,33,7,9)
      tile('gold',0,11,18,6,9)
      tile('lamp',0,15,12,4,10)
      for(const i of [-1,1])screw(12*i,1,2.7,11)
    })
   }
   bolt(48,50,1.16,22,12)
   spark(21,27,.88,-19);spark(78,75,1,8)
   break
 case 'relay':
   repeat(3,0,()=>{
    tile('steel',0,-20,13,35,2)
    disk('black',0,-32,14,5,8,6)
    disk('shell',0,-32,12,7,3,6)
    disk('paint',0,-32,8,9,3,8)
    lamp(0,-32,3.8,11)
    band('gold',0,-29,0,-12,4,9)
   })
   disk('graphite',50,50,20,7,9,6)
   arc('vivid',50,50,16,3,9)
   bolt(50,50,.6,6,10)
   break
 case 'coil':
   local(50,50,39,1,()=>{
     tile('steel',0,0,31,76,1,17,7)
     for(const i of [-1,1]){
       tile('graphite',0,i*31,45,15,5,11,4)
       tile('shell',0,i*33,35,8,8,5,3)
       for(const j of [-1,1])screw(14*j,i*32,3.15,10)
     }
     tile('paint',0,0,24,53,4,7)
     for(let j=0;j<5;j++){
       const y=(j-2)*9.1
       tube(j%2?'vivid':'copper',[[-19,y-3,1],[-18,y-3,8],[-11,y-2,10],[14,y+3,10],[19,y+3,2]],3.62)
     }
     for(const x of [-10,0,10])lamp(x,0,1.7,14)
   })
   bolt(13,42,.61,-28);bolt(84,58,.69,-23)
   break
 case 'frost':
   repeat(6,0,j=>{
     cast(j%2?'blade':'frost','-3,-9 -5,-33 0,-45 5,-31 3,-7',5,9,.71)
     cast('paint','0,-40 4,-30 1,-13 0,-15',7,3,.37)
     for(const i of [-1,1])band('shell',i*1,-16,i*11,-27,4.1,7)
   })
   disk('metal',50,50,13,9,6,6)
   disk('frost',50,50,10,11,4,6)
   spark(50,50,.9,0,13)
   break
 case 'anchor':
   gem('lens',50,50,21,0,17)
   gem('paint',50,50,14,4,15)
   arc('lamp',50,50,17,2,15,-58,121)
   gem('pilot',46,42,3.52,17.2,2.86)
   repeat(3,26,j=>{
     arc('steel',0,0,37,8,4,5,69,7)
     arc('gold',0,0,34,2,6,6,69)
     cast('vivid','-14,-41 12,-41 0,-24',8)
     screw(0,-36,3.28,10)
     disk('white',27,-27,7,8,3,10)
     lamp(27,-27,3,11)
   })
   break
 case 'wake':
   local(50,50,-31,1,()=>{
     for(let j=2;j>=0;j--){
       const x=18-21*j
       arc(j===0?'gold':j===1?'steel':'paint',x,0,24-j*2.7,7,4-j*2,0,360,5)
       arc('mint',x,0,17-j*2.7,1.9,6-j*2)
     }
     tile('metal',16,0,43,15,8,7,4)
     cast('blade','17,-17 48,0 17,17 23,6 8,6 8,-6 23,-6',10)
     for(let i=0;i<3;i++)band('lamp',-44,14*i-14,4,14*i-14,2.6,7)
   })
   break
 case 'needle':
   local(50,50,-43,1,()=>{
    cast('metal','-50,-4 -17,-15 26,-9 51,0 24,9 -16,15 -50,5 -32,0',4,7,1.22)
    cast('shell','-42,-4 -18,-12 24,-8 49,0 -10,-1',6,3,.48)
    cast('vivid','-42,4 -23,11 24,7 49,0 -10,2',7,2,.48)
    for(const s of [-1,1])cast('blade',`-1,${s*5} -31,${s*27} -22,${s*8}`,9,3,.71)
    tile('copper',-8,0,14,28,10,5,4)
    screw(-8,0,4.4,12)
    band('lamp',0,0,33,0,2.36,8)
   })
   break
 case 'phase':
   local(50,50,-39,1,()=>{
    tile('graphite',0,0,61,51,2,7,9)
    repeat(2,0,j=>{
     cast(j?'vivid':'blade','-41,-19 7,-19 1,-32 42,-13 1,3 7,-8 -41,-8',7,6,1.5)
     band(j?'gold':'paint',-33,-13,15,-13,3,10)
     screw(-28,-13,3,12)
    },0,0)
    eye(0,0,11,13)
   })
   break
 case 'flow':
   repeat(3,10,()=>{
    cast('metal','-5,0 Q-44,-21 -19,-46 Q-34,-19 2,-16 0,-4',3,8,1.4)
    cast('vivid','-5,-2 Q-34,-15 -25,-35 Q-26,-19 0,-11',6)
    band('white',-11,-9,-3,-5,2.8,7)
   })
   disk('black',50,50,15,8,6,8);bolt(50,50,.76,12,10)
   break
 case 'loop':
   arc('gold',50,50,40,9,5,28,295,9,1.17)
   arc('lamp',50,50,38,3,7,30,276)
   cast('shell','10,17 44,9 32,36',8)
   local(50,50,23,1,()=>{
     tile('graphite',0,0,31,42,3,7,4)
     for(const s of [-1,1]){
       tile('gold',0,s*21,39,7,10,4,3)
       for(const i of [-1,1])screw(i*14,s*21,2.33,12)
       cast('lamp',`-14,${17*s} 14,${17*s} 1,0 -1,0`,7)
     }
     disk('pilot',0,0,2.5,8)
   })
   break
 case 'battery':
   local(50,50,27,1,()=>{
     tile('metal',0,1,49,71,2,12,8)
     tile('graphite',0,-37,25,12,3,11)
     tile('gold',0,-42,17,6,6,6)
     tile('paint',0,0,38,53,4,5,4)
     tile('black',0,0,29,53,6)
     for(const i of [-1,1]){
       tile('shell',0,i*31,55,9,10,7,3)
       for(const j of [-1,1])screw(20*j,31*i,2.52,12)
       tile('vivid',i*19,0,4,43,9)
     }
     bolt(0,0,1.02,0,11)
   })
   break
 case 'saving':
   local(50,50,34,1,()=>{
     tile('metal',0,0,57,51,2,13,9)
     for(const i of [-1,1])tile('copper',i*27,0,6,67,6,9,2)
     for(let j=0;j<5;j++){
       tile(j%2?'steel':'blade',11*(j-2),-3*(j%2),6,67,8,7)
       tile('lamp',11*(j-2),-23,4,11,10)
     }
     band('graphite',-34,18,34,18,13,13,7)
     for(const k of [-1,1])screw(26*k,18,3.8,15)
     band('gold',-16,18,16,18,4,15)
     tube('gold',[[-27,-30,4],[-28,-41,5],[-40,-36,3],[-40,21,4],[-27,28,5]],3.43)
     tube('gold',[[26,-28,3],[38,-37,3],[39,-12,4],[32,-11,5]],3.1)
   })
   break
 case 'motor':
   for(const i of [-1,1]){
     const x=50+i*18,y=50-i*15,z=4+i*3
     repeat(8,21,()=>tile('steel',0,-23,10,11,z,7),x,y)
     disk('graphite',x,y,24,z+1,9,16)
     arc(i===1?'gold':'shell',x,y,22,6,z+3)
     arc('lamp',x,y,14,2.36,z+2)
     eye(x,y,10,z+4)
   }
   break
 case 'convert':
   cast('black','12,22 50,11 88,22 74,75 50,91 26,75',1,12,2)
   cast('gold','17,26 50,16 83,26 69,70 50,85 31,70',4,4,2)
   cast('graphite','22,27 50,20 78,27 65,67 50,79 35,67',7)
   arc('mint',50,46,19,3,9,16,300)
   bolt(50,48,1.25,2,11)
   for(const x of [26,74])screw(x,32,3.6,11)
   break
 case 'pulse':
   cast('metal','50,11 72,22 69,67 50,92 31,67 28,22',2,9,2)
   cast('shell','50,16 68,24 62,66 50,84 38,66 32,24',5)
   for(const s of [-1,1]){
     arc('vivid',50,45,43,5,4,s*90-36,71)
     arc('lamp',50,45,34,4,6,s*90-36,71)
   }
   cast('paint','34,49 41,49 46,31 54,61 60,41 63,48 66,48 66,54 58,54 55,69 51,69 45,49 43,55 34,55',9,4,.85)
   screw(50,23,3.6,8)
   break
 case 'guard':
   local(50,50,-31,1,()=>{
     tile('metal',0,0,65,56,1,8,8)
     for(const i of [-1,0,1]){
       tile('steel',16*i,0,10,69,4,6)
       tile('paint',0,16*i,69,10,5,5)
       for(const j of [-1,0,1]){
         if((i+j)%2===0)tile('blade',16*i,16*j,11,18,8,4,3)
         else tile('vivid',16*i,16*j,18,11,8,4,3)
       }
     }
     for(const i of [-1,1])for(const j of [-1,1])screw(i*28,j*25,3,5)
   })
   break
 case 'renew':
   for(const i of [-1,1]){
     const wave=[[-32,-23,4],[-12,-18,8],[0,0,5],[11,18,9],[31,23,4]]
     tube(i===1?'paint':'blade',wave.map(([x,y,z])=>[50+y*i,50+x,i===1?10-z:z]),4.78)
     arc('steel',50,50,40,4,3,90*i-46,92)
     arc('lamp',50,50,34,2,5,90*i-28,56)
   }
   for(const v of [-1,1])for(let j=0;j<3;j++)band('gold',32+j*5,50+v*(28-j*7),68-j*5,50+v*(28-j*7),2.7,3)
   cross(50,50,.81,'mint',12)
   break
 case 'mirror':
   cast('gold','50,3 81,22 83,61 50,95 17,61 19,22',4,10,2.22)
   cast('metal','50,7 76,24 78,60 50,89 22,60 24,24',7,6,1.74)
   cast('lens','50,10 73,26 75,59 50,85 25,59 27,26',10,7,1.21)
   cast('frost','50,12 69,25 28,52 29,32',11,2,.56)
   band('lamp',33,62,70,37,2,12)
   cast('core','30,57 40,51 65,63 50,79',12)
   spark(70,23,1.04,18,14)
   break
 case 'blood':
   cast('metal','50,4 C50,4 84,41 84,62 C84,103 16,103 16,62 Q16,46 50,4',1,10,2)
   cast('red','50,10 Q80,45 80,62 C80,97 20,97 20,62 Q20,47 50,10',4,6,1)
   cast('pink','50,16 Q24,49 26,66 Q30,47 55,24',6)
   cross(50,57,1.29,'shell',9)
   break
 case 'drone':
   local(50,50,-28,1,()=>{
     for(const i of [-1,1]){
       tile('steel',i*24,-2,31,14,2,8,4)
       ring(i*33,-5,18,6)
       gem('lens',i*33,-5,10,4,3)
       lamp(i*33,-5,4.1,10)
       tile('copper',i*31,-19,17,5,9)
       tile('mint',i*31,13,11,3,6)
     }
     tile('graphite',0,0,26,54,10,9,7)
     tile('shell',0,-6,32,37,12,9,6)
     tile('paint',1,-18,6,14,15)
     eye(0,9,13,16)
     for(const j of [-1,1])band('vivid',5*j,29,12*j,38,3,4)
   })
   break
 case 'nest':
   tile('green',50,50,73,71,2,8,7)
   tile('graphite',50,50,44,44,7,9,5)
   tile('steel',50,50,32,32,8,4,5)
   repeat(4,0,()=>{
     for(let j=0;j<4;j++){
       tile('copper',6*j-9,-26,3,11,7)
       tile('gold',6*j-9,-36,3,7,5)
     }
     screw(27,27,4,6)
     tile('lamp',24,10,3.8,12,5)
   })
   eye(50,50,13,12)
   break
 case 'link':
   repeat(3,60,()=>{
     arc('metal',0,0,36,6,3,19,80,6)
     arc('vivid',0,0,32,3,4,17,85)
     tile('steel',0,-32,23,20,7,7,5)
     tile('graphite',0,-33,17,15,8,3,3)
     lamp(0,-33,5.3,9)
     band('gold',0,-23,0,-12,5,4)
   })
   stone('shell',50,50,18,6);eye(50,50,12,8)
   break
 case 'auto':
   tile('metal',50,50,54,41,4,7,7)
   for(const j of [-1,1]){
    band('steel',49,56,50+j*29,84,10,6)
    tile('graphite',50+j*29,85,23,9,7)
    tile('shell',50+j*27,31,16,30,7,11,4)
    tile('paint',50+j*27,27,17,7,9)
    tile('black',50+j*27,13,12,6,6)
    lamp(50+j*27,13,2.2,8)
   }
   tile('gold',50,60,41,9,8,6)
   disk('graphite',50,39,19,9,7,10)
   disk('paint',50,39,14,10,6,10)
   cross(50,39,.63,'pilot',13)
   break
 case 'scope':
   arc('metal',50,50,33,12,5,0,360,12)
   gem('lens',50,50,27,4,9)
   arc('gold',50,50,30,3,7)
   arc('paint',50,50,22,2.6,12)
   repeat(4,0,()=>{
     tile('shell',0,-36,10,13,9,8,2)
     band('lamp',0,-28,0,-12,2.21,14)
   })
   lamp(50,50,3.3,15)
   gem('blade',38,35,3.2,12,1.42,1.52,33)
   break
 case 'twin':
   for(const j of [-1,0,1])local(39,66,34+j*35,j===0?1:.79,()=>{
    cast('metal','-9,3 -8,-32 0,-55 8,-32 9,3',5,9,1)
    cast(j?'vivid':'white','0,-50 5,-29 5,-4 -5,-4 -5,-29',9)
    tile('copper',0,-8,17,6,11)
    band('lamp',0,-34,0,-15,2.4,11)
   })
   disk('graphite',39,66,16,9,11,8)
   band('steel',17,86,39,66,16,4,8)
   eye(39,66,12,14)
   break
 case 'bomb':
   repeat(7,0,j=>{
     const h=j%2===0?-42:-33
     cast(j%2?'vivid':'gold',`-6,-18 -6,${h+9} 0,${h} 6,${h+8} 5,-17`,5,6)
     band('graphite',-5,h+9,4,h+9,3,7)
   })
   disk('metal',50,50,22,7,11,12)
   disk('red',50,50,17,8,5,12)
   spark(50,50,1.64,5,11)
   break
 case 'fire':
   cast('red','24,85 Q7,68 19,42 Q26,50 36,53 C20,25 61,24 52,4 Q76,25 68,40 79,26 C108,92 44,109 24,85',3,10,2)
   cast('vivid','31,85 Q13,70 23,54 41,63 Q32,37 58,23 Q66,35 62,62 80,45 Q88,91 51,92',6,6,1)
   cast('hot','47,86 Q32,78 40,68 48,71 Q45,62 55,49 Q59,61 68,73 Q68,89 47,86',10,5,1.2)
   spark(22,27,1.11,18,8)
   break
 case 'mine':
   repeat(4,38,()=>{
    tile('steel',0,-35,16,18,6,8,4)
    tile('red',0,-41,18,7,8)
    screw(0,-33,3,9)
   })
   disk('metal',50,50,35,5,12,12)
   disk('graphite',50,50,30,7,6,12)
   arc('vivid',50,50,28,5,9,0,275)
   band('white',50,47,50,22,6,11)
   band('white',50,48,64,59,6,11)
   eye(50,50,10,14)
   break
 case 'spore':
   repeat(7,2,j=>{
     const y=j%2?-36:-29
     band('green',0,-10,0,y,5,2)
     gem(j%2?'paint':'vivid',0,y,7,4,7,1.17)
     lamp(1,y-1,2.04,11)
   })
   gem('paint',50,50,25,4,16)
   repeat(3,0,j=>{
     gem('green',0,-14,9,14,5,1.03)
     gem('vivid',0,-14,6,17,4)
   })
   gem('hot',48,49,6,20,3)
   break
 case 'strain':
   cast('green','16,85 Q3,15 88,9 Q92,75 16,85',1,11,2)
   cast('vivid','21,77 Q16,24 84,13 Q42,31 21,77',4)
   cast('paint','29,81 Q76,70 84,15 45,56',4)
   band('gold',10,94,69,32,4,8)
   for(let j=0;j<4;j++){
     const x=29+j*10,y=73-j*11,b=j%2?1:-1
     tube('shell',[[x,y,6],[x+b*12,y+b*3,9],[x+b*15,y+b*10,8]],1.53)
     gem('hot',x+b*16,y+b*10,4,9,3)
   }
   gem('lamp',76,73,6,9,4);gem('green',84,86,4,7,3)
   break
 case 'capacitor':
   local(50,50,24,1,()=>{
    tile('metal',0,0,46,61,3,14,9)
    for(const i of [-1,1]){
     tile('steel',0,i*35,38,12,4,11,3)
     tile('gold',0,i*39,24,6,6,6)
     tile('pearl',0,i*26,45,11,8,7)
     tile('graphite',i*20,0,9,45,10,5)
     tile('lamp',i*20,0,4,32,12)
    }
    for(let i=0;i<3;i++)tile(i?'lamp':'paint',0,i*12-12,24,7,9,5,2)
    for(let j=0;j<2;j++)cast('vivid',`28,${j*15+7} 39,${j*15-8} 50,${j*15+7} 39,${j*15+2}`,9)
   })
   break
 case 'halo':
   ring(50,50,34)
   repeat(10,0,j=>{
    tile(j%2?'paint':'gold',0,-37,6,j%2?7:16,6)
    if(!(j%2))lamp(0,-37,1.63,9)
   })
   gem('lens',50,50,19,3,8)
   arc('pearl',50,50,15,2.1,10,0,288)
   band('pilot',50,50,50,36,2.8,13)
   band('pilot',50,50,60,54,2.8,13)
   lamp(50,50,3.54,16)
   break
 case 'prism':
   cast('metal','49,6 93,78 47,94 7,80',3,10,2.3)
   cast('gold','49,9 90,78 48,90 11,78',6,5,1.2)
   cast('paint','49,15 47,83 17,75',10,7,1)
   cast('pearl','54,19 83,75 51,84',8,6,1)
   cast('lamp','52,17 65,66 52,80',11)
   band('mint',6,51,46,62,3.7,13)
   for(let j=0;j<3;j++)band(j===1?'mint':j?'gold':'pink',47,62,94,29+15*j,3,14)
   spark(47,62,1.26,18,16)
   break
 case 'surge':
   local(50,50,-21,1,()=>{
    cast('metal','-35,-7 Q-35,-27 -20,-27 Q-7,-27 0,-14 Q25,-40 36,-16 Q41,-5 28,10 1,37 -31,10',2,9,2.47)
    cast('pink','-29,-5 Q-29,-31 -3,-12 -12,3 -4,3 -9,21 -28,5',5)
    cast('paint','7,-11 Q29,-32 32,-10 Q35,1 0,30 13,0 6,1',6)
    bolt(0,0,1.21,6,8)
   })
   spark(14,32,.91,12,6);spark(69,91,.83,19,8)
   break
 case 'flame':
   cast('paint','51,6 Q73,20 68,40 87,22 Q94,56 75,72 86,69 Q53,111 23,79 Q11,64 6,33 26,50 Q25,20 51,6',3,11,2.1)
   cast('pearl','51,10 Q68,39 54,50 80,35 Q74,73 52,86 Q34,82 17,47 37,61 Q28,30 51,10',6,5,.9)
   cast('white','55,24 49,49 69,47 51,79 31,53 45,56',9,4,1)
   spark(48,57,1.41,12,10)
   break
 case 'focus':
   disk('graphite',50,50,26,4,11,8)
   repeat(4,45,j=>{
    cast(j%2?'gold':'shell','-16,-35 0,-44 16,-35 6,-24 -6,-24',8,8,1)
    tile('paint',0,-35,7,8,10)
    lamp(0,-35,2.21,12)
   })
   arc('lamp',50,50,21,3,6,28,291)
   bolt(50,50,.842,2,9)
   break
 case 'ruin':
   cast('graphite','18,12 46,6 64,26 49,42 58,49 39,88 16,68 9,30',3,8,1.8)
   cast('paint','15,31 22,18 42,11 52,23 32,57 18,55',6)
   cast('metal','76,25 89,37 82,69 52,92 61,54',6,8,1.4)
   cast('gold','61,50 88,9 80,40 33,92',10)
   cast('hot','14,83 49,34 85,12 54,52',11)
   cast('shell','39,80 53,65 79,39 89,45 73,69 49,88',13)
   cast('graphite','66,66 85,38 75,58',15)
   spark(51,48,1.37,36,17)
   break
 case 'last':
   for(const i of [-1,1]){
    local(50,50,0,1,()=>{
     const X=n=>n*i
     cast('metal',`${X(5)},-13 Q${X(23)},-43 ${X(35)},-13 Q${X(54)},37 ${X(35)},36 ${X(8)},25`,4,9,2)
     cast('paint',`${X(9)},-9 Q${X(22)},-34 ${X(30)},-12 Q${X(47)},31 ${X(34)},31 ${X(10)},20`,7,4,1)
     tube('blade',[[0,-42,7],[0,-17,9],[i*9,-4,9],[i*26,12,10]],3)
     band('mint',i*14,-2,i*30,-8,3,11)
    })
   }
   cross(49,67,.94,'white',14)
   break
 case 'void':
   repeat(4,9,j=>{
     arc(j%2?'paint':'metal',0,0,40,9,4,0,75,7)
     arc('vivid',0,0,38,3,6,15,45)
     tile('gold',36,-2,9,10,8)
   })
   arc('lamp',50,50,29,3.4,8,-80,321)
   disk('core',50,50,25,11,9,30)
   arc('violet',50,50,22,3.6,13,9,171)
   tube('pearl',[[5,67,13],[25,65,16],[50,54,17],[83,40,13],[96,30,7]],2.04)
   spark(18,36,.77,33,12)
   break
 case 'echo':
   for(const i of [1,-1]){
     const x=50+i*15,y=50-11*i,z=i===1?2:11
     disk(i===1?'paint':'graphite',x,y,22,z,9,12)
     arc(i===1?'lamp':'pearl',x,y,18,4,z+2)
     for(let j=-1;j<2;j++)tile('hot',x+j*6,y,2.6,j===0?19:11,z+3,2,.81)
     arc(i===1?'gold':'vivid',x,y,31,4,z+2,91*i-42,81)
     arc(i===1?'vivid':'gold',x,y,39,3,z+2,91*i-39,72)
   }
   break
 case 'moor':
   arc('metal',50,50,37,12,4,36,286,9)
   arc('vivid',50,50,36,5,7,48,260)
   tile('paint',50,46,16,70,6,9,3)
   band('gold',27,53,73,53,7,9)
   eye(50,22,12,12)
   for(const i of [-1,1]){tile('blade',50+26*i,76,15,28,8,6,3,i*48);lamp(50+27*i,74)}
   break
 case 'scrim':
   tile('black',50,50,72,74,1,7,14)
   for(const k of [-1,0,1]){
    band('vivid',23+k*6,39-k*11,66+k*6,80-k*11,3.8,5)
    band('lamp',38-k*8,79-k*10,81-k*8,35-k*10,2.4,6)
   }
   for(const i of [-1,1]){
    tile('paint',50+34*i,50,12,65,10,9,4)
    for(const j of [24,76])eye(50+34*i,j,6,14)
   }
   break
 case 'notch':
   cast('gold','23,88 18,54 55,9 82,9 59,35 76,35 57,56 71,56 46,77 56,80',3,8,1.3)
   cast('paint','20,87 17,55 57,10 69,10 32,64 33,76',8,7,1)
   tile('graphite',50,76,73,18,8,6,5,-12)
   for(let j=0;j<3;j++)tile('lamp',34+13*j,80-j*3,6,12,11,2,2,21)
   screw(78,70)
   break
 case 'latch':
   for(const i of [-1,1]){
    tile('metal',50+i*29,50,15,79,6,10,4)
    for(const y of [26,67])tile('paint',50+i*28,y,23,17,8,5,2)
    screw(50+i*28,26,4,11)
   }
   tile('shell',50,48,74,25,11,8,6)
   tile('core',50,48,63,15,14,4,4)
   for(let j=0;j<4;j++)tile('lamp',29+14*j,48,8,10,16,2,2,-14)
   eye(59,73,13,16)
   break
 case 'keel':
   cast('metal','52,4 94,75 51,94 9,74',3,12,2)
   for(const i of [-1,1])local(51,49,i*26,1,()=>{
    tile('paint',i*18,-1,14,57,9,8,4)
    tile('lamp',i*18,-4,4,40,13,2,1)
   })
   cast('shell','50,5 61,58 51,93 39,58',12,9,1)
   eye(50,61,8,16)
   break
 case 'wakepin':
   for(let j=0;j<3;j++)local(50,26+j*23,0,1-j*.11,()=>{
    cast('metal','0,-18 42,12 32,19 0,1 -31,20 -42,10',2+j*4,11,1.55)
    band('paint',-33,9,0,-12,7,8+j*4);band('paint',0,-12,33,9,7,8+j*4)
    lamp(0,-10,4,13+j*4)
   })
   break
 case 'dawn':
   disk('graphite',50,52,31,2,11,36)
   repeat(10,0,j=>{tile(j%2?'paint':'gold',33,0,20,7,4,6,2);lamp(39,0,2,8)})
   arc('pearl',50,52,26,6,8);gem('vivid',50,52,21,9,10)
   spark(51,52,1.07,0,19)
   break
 case 'dusk':
   disk('paint',46,49,39,2,10,40)
   arc('hot',46,49,32,8,8,65,209,6)
   gem('core',57,40,29,12,8)
   arc('gold',45,52,43,4,12,34,132)
   spark(71,29,.92,12,20);spark(44,51,.7,0,22)
   break
 case 'cot':
   tile('black',50,59,86,52,1,11,8)
   for(const i of [-1,1]){
    tile('paint',50+31*i,50,18,75,7,9,5,i*6)
    tile('white',50+i*32,57,12,35,12)
    lamp(50+i*29,24,3,14)
   }
   disk('steel',50,50,22,7,10,10)
   tile('vivid',50,50,33,12,13)
   tile('lamp',50,50,12,33,14)
   break
 case 'sheller':
   for(let j=0;j<3;j++)local(50,32+j*18,0,1-j*.09,()=>{
    cast(j%2?'steel':'paint','0,-21 39,-12 36,8 0,24 -36,8 -39,-12',3+j*6,11,2)
    band('gold',-23,-4,0,5,4,9+j*6);band('gold',0,5,23,-4,4,9+j*6)
    lamp(0,4,4,12+j*6)
   })
   break
 case 'winch':
   tile('graphite',45,42,74,52,2,9,5)
   for(let j=0;j<8;j++)tile(j%2?'steel':'vivid',25+j*6,40,6,42,8,8,2,3)
   for(const i of [-1,1])tile('shell',45+i*29,41,12,61,12,12,4)
   tube('gold',[[63,28,14],[57,63,19],[58,82,15],[78,80,11],[79,70,10]],3)
   eye(16,45,9,16)
   break
 case 'watch':
   tile('graphite',47,50,16,70,5)
   for(const i of [-1,1]){
    tile('steel',47+i*15,79,42,10,7,7,2,i*24)
    arc('lamp',47,37,38,5,9,i<0?132:-48,96)
   }
   disk('paint',47,37,27,6,14,8);eye(47,37,18,15)
   break
 case 'hot':
   local(48,50,24,1,()=>{
    tile('graphite',0,0,53,79,3,9,12)
    for(const i of [-1,1])tile('copper',i*30,0,11,54,8,9,5)
    for(const v of [-27,-15,-3,9,21])tile('lamp',0,v,41,8,9)
    disk('paint',0,4,24,13,7,8);bolt(0,3,.87,0,17)
   })
   break
 case 'dry':
   ring(49,50,37)
   for(let i=0;i<4;i++)arc(i%2?'gold':'paint',49,50,36,12,7,95*i,57,7)
   arc('lamp',49,50,24,5,8,76,201)
   cast('red','42,59 75,24 54,63',12,7,1);screw(49,56,7,15)
   break
 case 'tuner':
   local(50,50,29,1,()=>{
    tile('copper',0,28,13,37,3,8,4)
    arc('paint',0,-2,23,11,7,0,180,8)
    for(const i of [-1,1]){
     tile('steel',23*i,-19,12,47,7,10,4)
     tile('lamp',23*i,-23,6,30,11,3,2)
     arc('vivid',0,-21,38,4,3,i<0?152:-28,55)
    }
    eye(0,21,9,13)
   })
   break
 case 'clock':
   arc('gold',50,52,39,8,3,12,314)
   arc('paint',50,52,31,12,5,37,227)
   for(let i=0;i<6;i++)tile('lamp',20+i*11,17,6,8+(i%2)*6,8)
   tile('shell',60,49,12,59,9,8,2,-21)
   eye(50,23,8,12);disk('graphite',69,72,17,11,9,10);eye(69,72,11,17)
   break
 default:throw Error('Missing object '+m.id)
 }
 return finish()
}
