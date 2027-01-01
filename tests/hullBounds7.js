// Conservative test for the non-fixture cutaway in deckKit.js.
// Only fixed, indexed panels already built at world coordinates qualify.
// Each box encloses a contiguous run of complete triangles. Include all
// positions, even at seams. Doors, signs and machinery keep their own mask.
const {abs,min,max}=Math
export function coverBounds(geometry,group=4){
 const xyz=geometry.attributes.position.array,id=geometry.index.array
 const step=group*3
 const blocks=new Float32Array(Math.ceil(id.length/step)*6)
 let offset=0
 for(let first=0;first<id.length;first+=step){
  let x=Infinity,y=Infinity,z=Infinity,r=-Infinity,t=-Infinity,b=-Infinity
  const stop=min(id.length,first+step)
  for(let i=first;i<stop;i++){
   const index=id[i]*3,u=xyz[index],v=xyz[index+1],w=xyz[index+2]
   x=min(x,u);y=min(y,v);z=min(z,w)
   r=max(r,u);t=max(t,v);b=max(b,w)
  }
  blocks[offset++]=(x+r)*.5
  blocks[offset++]=(y+t)*.5
  blocks[offset++]=(z+b)*.5
  blocks[offset++]=(r-x)*.5
  blocks[offset++]=(t-y)*.5
  blocks[offset++]=(b-z)*.5
 }
 return blocks
}
export function needsWindow(blocks,pilot,camera){
 const m=camera.matrixWorldInverse.elements,{x,y,z}=pilot
 const pz=x*m[2]+y*m[6]+z*m[10]+m[14]
 if(!(pz<-1))return true
 const k=(x*m[0]+y*m[4]+z*m[8]+m[12])/pz
 const l=(x*m[1]+y*m[5]+z*m[9]+m[13])/pz
 const a=m[0]-k*m[2],b=m[4]-k*m[6],c=m[8]-k*m[10]
 const d=m[1]-l*m[2],e=m[5]-l*m[6],f=m[9]-l*m[10]
 // The GPU varies the same four affine fields over each triangle
 // (view x, y, depth and world height relative to the pilot).
 // Use the nearest possible point of the projected bounding rectangle,
 // then leave excess room for the GPU's interpolator and float rounding.
 for(let i=0;i<blocks.length;i+=6){
  const u=blocks[i]-x,v=blocks[i+1]-y,w=blocks[i+2]-z
  const r=blocks[i+3],s=blocks[i+4],t=blocks[i+5]
  if(v+s<-.5)continue
  if(m[2]*u+m[6]*v+m[10]*w+abs(m[2])*r+abs(m[6])*s+abs(m[10])*t<.35)continue
  const dx=max(0,abs(a*u+b*v+c*w)-abs(a)*r-abs(b)*s-abs(c)*t)*.66
  if(dx>1.03)continue
  const dy=max(0,abs(d*u+e*v+f*w)-abs(d)*r-abs(e)*s-abs(f)*t)*.62
  if(dx*dx+dy*dy<1.07)return true
 }
 return false
}
