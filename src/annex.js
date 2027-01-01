// Salvaging the safe physically connects a maintenance passage to the main deck.
// Local +z runs away from the northern crossings. The first tile always touches the safe.
import {extendDepot} from './depots.js'
import {fragments} from '../data/transmissions.js'
export function deploy(w,sector,side,add,site){
 if(w.echo)return
 const [zone,text]=fragments[sector],j=side.j,H=side.y
 const floor=(x,z,y,style='corridor',gx=0,gz=0)=>{
  const t=add(x+(w.expansion?.starShift||0),j+z,y,style,4,true,gx,gz)
  t.seen=true;t.zone=zone;t.annex=true
  return t
 }
 const north=(x,z,a,b)=>floor(x,z,(a+b)/2,'ramp',0,(b-a)/6)
 const east=(x,z,a,b)=>floor(x,z,(a+b)/2,'ramp',(b-a)/6,0)
 let end
 if(sector===0){
  north(4,1,H,0);floor(4,2,0);floor(5,2,0)
  floor(6,2,0,'room');end=floor(6,3,0,'secret')
 }else if(sector===1){
  north(4,1,H,0);floor(4,2,0,'bridge');north(4,3,0,-3)
  floor(4,4,-3);east(3,4,-6,-3);end=floor(2,4,-6,'secret')
 }else if(sector===2){
  floor(4,1,H);floor(4,2,H,'room')
  for(const x of [3,5]){
   floor(x,2,H,'bridge');north(x,3,H,0);floor(x,4,0,'room')
  }
  end=floor(4,4,0,'secret')
 }else if(sector===3){
  north(4,1,H,0);floor(4,2,0)
  for(const x of [4,5,6])floor(x,4,0,'bridge')
  floor(4,3,0);floor(6,3,0)
  floor(5,2,0,'bridge');end=floor(6,2,0,'secret')
 }else{
  north(4,1,H,0);floor(4,2,0)
  east(5,2,0,3);floor(6,2,3);north(6,3,3,6)
  floor(6,4,6);floor(5,4,6,'bridge');end=floor(4,4,6,'secret')
 }
 end.sanctum=true
 w.echo=site(end,'echo',zone,0,-.8)
 w.echo.text=text
 extendDepot(w,sector,end,add,site)
 // A one-way express lift appears once the transmission is safe in the suit.
 // Its landing lies outside the interaction range of both the door and the terminal.
 w.express={kind:'lift',name:'Обратный лифт',express:true,used:false,
    x:end.x+1.86*w.mirror,z:end.z+1.83,to:{x:w.exit.x,z:w.exit.z+1.96}}
}
