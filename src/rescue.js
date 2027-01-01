import {dist} from './room.js'

// One optional transfer per rescue. A fresh press is required so that passing
// through the capsule while holding the key to reach the exit never takes shield.
export const transferCost=s=>Math.min(12,Math.floor(s.shieldMax*.5))
export function transferOffer(s){
 const {target:q,p}=s
 if(!q||q.powered||q.hp<=0||s.complete||s.leaving||p.death||p.dash||p.interact||s.pressed)return
 const docking=s.task==='escort'
 if(docking?!q.docked||s.limit+(s.outside||0)-s.t<6:s.task!=='defend'||q.max-q.hp<1)return
 if(dist(p,q)>2.25||s.world&&!s.lineOfSight(p,q,.035))return
 const cost=transferCost(s)
 const amount=docking?6:Math.min(60,q.max-q.hp)
 const label=docking?'Стыковка −6 с':'Ремонт генератора +'+Math.floor(amount)
 return {cost,amount,docking,label,ready:p.shield>=cost}
}

export function transfer(s){
 const offer=transferOffer(s)
 if(!offer?.ready)return false
 const {target:q,p}=s,{cost,amount,docking,label}=offer
 q.powered=true
 p.shield-=cost
 p.wait=Math.max(p.wait||0,4)
 p.interact=.42
 s.pressed=true
 if(docking)s.limit-=amount
 else q.hp=Math.min(q.max,q.hp+amount)
 s.fx('beam',p.x,p.z,.12,0x52ffce,{X:q.x,Z:q.z,ttl:.38})
 s.fx('wave',q.x,q.z,1.88,0x53ffcd)
 s.sound('active')
 s.notice=label+'   /   Щит −'+cost
 s.until=s.t+2.35
 return true
}

export function dock(s){
 const q=s.target
 if(q.docked||dist(q,s.door)>.82)return
 q.docked=true;q.dockedAt=s.t
 s.sound('door')
 s.fx('wave',q.x,q.z,1.55,0x57ffdb)
 s.notice='Стыковка началась   /   Защитите капсулу у шлюза'
 s.until=s.t+2.6
}
