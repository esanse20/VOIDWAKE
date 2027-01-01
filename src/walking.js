// Floor boundaries come from the same matching deck edges used by the renderer.
// All distances below use metres in XZ. A ramp is open at its matching ends only.
const {floor, min, max, abs, sqrt, ceil}=Math
const eps=1e-7, sq=x=>x*x, clamp=(x,a,b)=>max(a,min(x,b))
const dist2=(a,b)=>sq(a.x-b.x)+sq(a.z-b.z)
function segmentDistance2(x,z,a,dx,dz,inv){
 const t=clamp(((x-a.x)*dx+(z-a.z)*dz)*inv,0,1)
 return sq(x-a.x-t*dx)+sq(z-a.z-t*dz)
}
export function walking(world,obstacles){
 const side=world.size,half=side/2,groups=new Map(),edges=[],ends=new Map(),zones=[]
 // Numeric lookup for collision queries. Deck coordinates are small signed integers.
 const hash=(i,j)=>i+65536*j
 const at=(x,z)=>groups.get(hash(floor(x/side+.5),floor(z/side+.5)))
 for(const tile of world.tiles){
  const {i,j,x,z}=tile
  const area={tile,x,z,left:-Infinity,right:Infinity,top:-Infinity,bottom:Infinity,corners:[],nodes:[]}
  groups.set(hash(i,j),area);zones.push(area)
  for(const [di,dj,name] of [[-1,0,'left'],[1,0,'right'],[0,-1,'top'],[0,1,'bottom']]){
   const next=world.tileAt(x+di*side,z+dj*side)
   if(next&&world.adjacent(tile,next))continue
   const X=x+di*half,Z=z+dj*half
   area[name]=di?X:Z
   if(next&&(di<0||dj<0))continue
   const edge={x0:X-abs(dj)*half,x1:X+abs(dj)*half,z0:Z-abs(di)*half,z1:Z+abs(di)*half,vertical:!!di}
   edges.push(edge)
   ends.set(hash(edge.x0,edge.z0),{x:edge.x0,z:edge.z0})
   ends.set(hash(edge.x1,edge.z1),{x:edge.x1,z:edge.z1})
  }
 }
 // A diagonal gap creates a round corner even if both edges of this cell are open.
 for(const area of zones)for(const x of [area.x-half,area.x+half])for(const z of [area.z-half,area.z+half]){
  if((x===area.left||x===area.right||z===area.top||z===area.bottom))continue
  const corner=ends.get(hash(x,z))
  if(corner)area.corners.push(corner)
 }
 // A low console may leave an isolated sliver between its back and two railings.
 // Those corners aren't legal spawn points when the actor can't fit on either side.
 const fixtures=[]
 for(const o of obstacles)if(o.fixture){
  const c=at(o.x,o.z)
  if(c)fixtures.push({o,c})
 }
 function pocket(x,z,r){
  if(r<.30||fixtures.length>obstacles.length)return false
  for(const {o,c} of fixtures){
   if(abs(x-o.x)>o.r+r||abs(z-o.z)>o.r+r)continue
   const gap=o.r+2*r
   if((x<o.x?o.x-c.left:c.right-o.x)<gap&&(z<o.z?o.z-c.top:c.bottom-o.z)<gap)return true
  }
  return false
 }

 function solid(x,z,r){
  const cell=at(x,z)
  if(!cell||x<cell.left+r||x>cell.right-r||z<cell.top+r||z>cell.bottom-r)return true
  for(const o of cell.corners)if(sq(x-o.x)+sq(z-o.z)<r*r)return true
  for(const o of obstacles)if(sq(x-o.x)+sq(z-o.z)<sq(r+o.r))return true
  return pocket(x,z,r)
 }
 const blocked=(p,r=.55)=>solid(p.x,p.z,max(0,r-eps))
 function lineOfSight(a,b,r=.06){
  r=max(0,r-eps)
  if(solid(a.x,a.z,r)||solid(b.x,b.z,r))return false
  const dx=b.x-a.x,dz=b.z-a.z,inv=1/(dx*dx+dz*dz||1)
  for(const o of obstacles)if(segmentDistance2(o.x,o.z,a,dx,dz,inv)<sq(o.r+r))return false
  const left=min(a.x,b.x)-r,right=max(a.x,b.x)+r,top=min(a.z,b.z)-r,bottom=max(a.z,b.z)+r
  for(const wall of edges){
   if(wall.x0>right||wall.x1<left||wall.z0>bottom||wall.z1<top)continue
   // The closest points are either a ray crossing, or an endpoint on one segment.
   if(wall.vertical){
    if(dx){
     const t=(wall.x0-a.x)/dx,z=a.z+t*dz
     if(t>=0&&t<=1&&z>=wall.z0&&z<=wall.z1)return false
    }
   }else if(dz){
    const t=(wall.z0-a.z)/dz,x=a.x+t*dx
    if(t>=0&&t<=1&&x>=wall.x0&&x<=wall.x1)return false
   }
   if(segmentDistance2(wall.x0,wall.z0,a,dx,dz,inv)<r*r||
      segmentDistance2(wall.x1,wall.z1,a,dx,dz,inv)<r*r)return false
  }
  return true
 }

 function nearestCell(x,z,r){
  let cell,best=Infinity
  for(const a of zones){
   const d=sq(max(abs(x-a.x)-half+r,0))+sq(max(abs(z-a.z)-half+r,0))
   if(d<best){best=d;cell=a}
  }
  return cell
 }
 function step(p,dx,dz,r){
  let x=p.x+dx,z=p.z+dz
  if(!solid(x,z,r)){p.x=x;p.z=z;return}
  let cell=at(x,z)
  if(!cell){
   cell=nearestCell(x,z,r)
   x=clamp(x,cell.x-half+r,cell.x+half-r);z=clamp(z,cell.z-half+r,cell.z+half-r)
  }
  // Project against the contact normals, retaining tangential movement.
  for(let k=0;k<5;k++){
   x=clamp(x,cell.left+r,cell.right-r);z=clamp(z,cell.top+r,cell.bottom-r)
   for(const o of cell.corners){
    const ox=x-o.x,oz=z-o.z,q=ox*ox+oz*oz
    if(q<r*r){
     const f=r/sqrt(q||1)
     x=o.x+(q?ox*f:Math.sign(cell.x-o.x)*r)
     z=o.z+(q?oz*f:Math.sign(cell.z-o.z)*r)
    }
   }
   for(const o of obstacles){
    const ox=x-o.x,oz=z-o.z,q=ox*ox+oz*oz,R=r+o.r
    if(q<R*R){
     const f=R/sqrt(q||1)
     x=o.x+(q?ox*f:R);z=o.z+oz*f
    }
   }
   if(!solid(x,z,r-eps)){p.x=x;p.z=z;return}
   cell=at(x,z)||cell
  }
  if(!solid(p.x,p.z,r-eps))return
  // Only for initial placement inside an obstruction backed against a wall.
  let node=closest(p,r,false)
  if(node&&dist2(p,node)>4&&fixtures.length&&!refined.has(r)){
   refine(r)
   node=closest(p,r,false)
  }
  if(node){p.x=node.x;p.z=node.z}
 }
 function move(p,dx,dz){
  const r=p.r||.45,n=max(1,ceil(max(abs(dx),abs(dz))/min(.3,r*.65)))
  const h=world.complex
  if(!h||!(p===h.hero||p.type||p.kind==='escort'||p.aid||p.heading!=null)){
   for(let k=0;k<n;k++)step(p,dx/n,dz/n,r)
   return
  }
  for(let k=0;k<n;k++){
   const x=p.x,z=p.z,t=world.tileAt(x,z)
   step(p,dx/n,dz/n,r)
   if(!t)continue
   const gates=h.edges.get(t)
   if(gates)for(const d of gates){
    const u=d.di?'x':'z',v=d.di?'z':'x',side=Math.sign(t[u]-d[u])
    if((p[u]-d[u])*side>r)continue
    const open=!p.type&&!d.jammed&&!d.requires&&(p!==h.hero||d.q>=.98)
    if(!open){
     p[u]=d[u]+side*(r+.00001)
    }else if((p[u]-d[u])*side<=0&&abs(p[v]-d[v])>2.7-r){
     // Project onto the clear opening only at the actual crossing.
     // A pilot running parallel to a jamb must retain tangential velocity.
     p[v]=d[v]+Math.sign(p[v]-d[v])*(2.7-r)
    }
    if(solid(p.x,p.z,r-eps)){p.x=x;p.z=z}
   }
   const b=world.tileAt(p.x,p.z)
   if(b&&t.cell!==b.cell){
    const seal=gates?.find(d=>(d.a===t.cell&&d.b===b.cell||d.b===t.cell&&d.a===b.cell)&&abs(d.x-p.x)<=3&&abs(d.z-p.z)<=3)
    if(!seal||p.type||seal.jammed||seal.requires||p===h.hero&&seal.q<.98){p.x=x;p.z=z}
    else if(p===h.hero)seal.passages++
   }
  }
 }

 // Lazily build one clearance graph per room, shared by every size of actor.
 // Edges are axis-aligned. Check both endpoints, the deck seam at the midpoint,
 // and the exact closest approach to each column, including off-grid columns.
 let graph,queue,stamp=0
 // The HUD also looks for an exit while the pilot walks. Updating
 // its arrow must never replace a route being followed by an actor.
 const routes=new WeakMap(),markers=new WeakMap()
 function gap(x,z){
  const a=at(x,z)
  if(!a)return -1
  let d=min(x-a.left,a.right-x,z-a.top,a.bottom-z)
  for(const o of a.corners)d=min(d,sqrt(sq(x-o.x)+sq(z-o.z)))
  for(const o of obstacles)d=min(d,sqrt(sq(x-o.x)+sq(z-o.z))-o.r)
  return d
 }
 function prepare(){
  graph=new Map()
  for(const c of zones)for(let i=0;i<side;i++)for(let j=0;j<side;j++){
   const x=c.x-half+i+.5,z=c.z-half+j+.5,space=gap(x,z)
   if(space<.1)continue
   const n={x,z,space,links:[],stamp:0,prev:null}
   c.nodes.push(n);graph.set(hash(x,z),n)
  }
  for(const n of graph.values())for(const [dx,dz] of [[1,0],[0,1]]){
   const m=graph.get(hash(n.x+dx,n.z+dz))
   if(!m)continue
   let room=min(n.space,m.space,gap(n.x+dx*.5,n.z+dz*.5))
   for(const o of obstacles)room=min(room,sqrt(segmentDistance2(o.x,o.z,n,dx,dz,1))-o.r)
   if(room<.1)continue
   n.links.push({node:m,room});m.links.push({node:n,room})
  }
  queue=new Array(graph.size)
 }
 function closest(p,r,visible=true,bound=null){
  if(!graph)prepare()
  const area=at(p.x,p.z)
  let hit,best=Infinity
  function consider(n){
   if(n.space+eps<r||bound&&world.complex.at(n)!==bound)return
   if(pocket(n.x,n.z,r))return
   const d=dist2(n,p)
   if(d<best&&(!visible||(bound?sight:lineOfSight)(n,p,r))){best=d;hit=n}
  }
  if(area)for(const n of area.nodes)consider(n)
  if(!hit)for(const n of graph.values())consider(n)
  return hit
 }
 // A rail and a crate can leave a walkable strip narrower than the 1 m grid.
 // Add tangent waypoints only on demand. A link valid for a larger actor is
 // safe to reuse for smaller ones, but not the other way round.
 const refined=new Set(),corridors=new WeakMap()
 function refine(r,room=null){
  if(!room)refined.add(r)
  const shapes=room?obstacles.filter(o=>!o.fixture&&world.complex.at(o)===room).map(o=>({o,c:at(o.x,o.z)})):fixtures
  for(const {o,c} of shapes){
   const radius=(o.r+r)/Math.cos(Math.PI/32)+.002
   const ring=room?[]:null
   for(let j=0;j<32;j++){
    const a=j*Math.PI/16,x=o.x+radius*Math.sin(a),z=o.z+radius*Math.cos(a)
    if(solid(x,z,r))continue
    const n={x,z,space:r,links:[],stamp:0,prev:null}
    if(room&&room!==world.complex.at(n))continue
    const tile=room?at(x,z):c
    for(const m of tile.nodes){
     if(m.space<r||dist2(m,n)>15||!(room?sight:lineOfSight)(m,n,r))continue
     n.links.push({node:m,room:r,only:room});m.links.push({node:n,room:r,only:room})
    }
    if(!room)tile.nodes.push(n)
    else ring[j]=n
   }
   // A narrow passage may straddle a deck seam. Join successive tangent
   // points along the same obstacle. Only sentries in this room can use
   // these edges, and each edge must pass the full clearance check.
   if(room)for(let j=0;j<32;j++){
    const m=ring[j],n=ring[(j+1)%32]
    if(!m||!n||!sight(m,n,r))continue
    n.links.push({node:m,room:r,only:room});m.links.push({node:n,room:r,only:room})
   }
  }
 }
 function plan(p,t,r){
  const result=search(p,t,r)
  if(result.length)return result
  const room=p.post&&world.complex?.at(p)
  if(room){
   let sizes=corridors.get(room)
   if(!sizes)corridors.set(room,sizes=new Set())
   if(sizes.has(r))return result
   sizes.add(r);refine(r,room)
  }else if(fixtures.length&&!refined.has(r))refine(r)
  else return result
  return search(p,t,r)
 }
 function search(p,t,r){
  const bound=p.post&&world.complex?.at(p),visible=bound?sight:lineOfSight
  const start=closest(p,r,!blocked(p,r),bound),end=closest(t,r,!blocked(t,r),bound)
  if(!start||!end)return []
  ++stamp
  let tail=1;queue[0]=start;start.stamp=stamp;start.prev=null
  for(let k=0;k<tail;k++){
   const n=queue[k]
   if(n===end)break
   for(const edge of n.links){
    const m=edge.node
    if(edge.room+eps<r||m.stamp===stamp||edge.only&&edge.only!==bound||bound&&world.complex.at(m)!==bound)continue
    m.stamp=stamp;m.prev=n;queue[tail++]=m
   }
  }
  if(end.stamp!==stamp)return []
  const path=[]
  for(let n=end;n;n=n.prev)path.push(n)
  // Pull the path taut, removing the right-angle turns in the clearance graph.
  const way=[]
  for(let a=p,j=path.length-1;j>=0;){
   let i=0
   while(i<j&&!visible(a,path[i],r))i++
   a=path[i];way.push(a);j=i-1
  }
  return way
 }
 function direction(a,b){
  const x=b.x-a.x,z=b.z-a.z,l=sqrt(x*x+z*z)||1
  return {x:x/l,z:z/l}
 }
 function toward(p,t,cache=routes){
  const r=p.r||.45
  // A larger pursuer cannot occupy a small target's exact position against a wall.
  if(blocked(t,r)){
   t={x:t.x,z:t.z,r}
   move(t,0,0)
  }
  const visible=p.post?sight:lineOfSight
  if(visible(p,t,r)){cache.delete(p);return direction(p,t)}
  let route=cache.get(p)
  if(!route||dist2(route,t)>2.25||route.r!==r||
     (route.path.length&&!visible(p,route.path[0],r))){
   route={x:t.x,z:t.z,r,path:plan(p,t,r)}
   cache.set(p,route)
  }
  const points=route.path
  // Steering uses finite strides. If a turn is within one stride, turn now
  // instead of alternating between that corner and the final destination.
  while(points.length>1&&(dist2(points[0],p)<.04||visible(p,points[1],r)))points.shift()
  if(!points.length||dist2(points[0],p)<.04)return direction(p,t)
  return direction(p,points[0])
 }
 function sight(a,b,r=.06){
  const h=world.complex
  if(!h)return lineOfSight(a,b,r)
  const c=h.at(a)
  if(!c||h.at(b)!==c)return false
  // A segment may leave and reenter the same non-convex room.
  for(const d of c.ports){
   const u=d.di?'x':'z',v=d.di?'z':'x'
   if((a[u]-d[u])*(b[u]-d[u])>0||a[u]===b[u])continue
   if(abs(a[v]+(b[v]-a[v])*(d[u]-a[u])/(b[u]-a[u])-d[v])<half+r)return false
  }
  return lineOfSight(a,b,r)
 }
 // Guidance reads the existing collision graph without touching actor caches.
 function walkPath(p,t,r=p.r||.42){
  if(blocked(t,r))return null
  if(sight(p,t,r))return [{x:t.x,z:t.z}]
  const a={x:p.x,z:p.z,r,post:true}
  const chain=plan(a,t,r)
  if(!chain.length)return null
  const path=[]
  let from=p
  for(const n of [...chain,t]){
   if(!sight(from,n,r))return null
   if(dist2(from,n)>1e-8)path.push({x:n.x,z:n.z})
   from=n
   if(sight(from,t,r)){
    if(dist2(t,from)>1e-8)path.push({x:t.x,z:t.z})
    break
   }
  }
  return path
 }
 return {move,blocked,toward,walkPath,lineOfSight:sight,markerDirection:(p,t)=>toward(p,t,markers)}
}
