// A playtest policy, never imported by the game. A pilot trying to orbit
// an opponent used to sidestep through an open seal, then immediately return
// to the same target. Treat that edge like the other walls when strafing.
export function holdPosition(s,i){
 const c=s.world?.complex?.current,p=s.p
 if(!c||s.peaceful||s.complete||s.target||s.mission||!i.aim||!s.enemies.includes(i.aim))return i
 if(s.items.some(o=>!o.used&&o!==s.target&&o.kind!=='destroy'))return i
 for(const d of c.ports){
  const u=d.di?'x':'z',v=d.di?'z':'x'
  if(Math.abs(p[u]-d[u])>=1.15||Math.abs(p[v]-d[v])>3.28)continue
  const side=(c===d.a?-1:1)*(d.di||d.dj)
  if((i[u]||0)*side<.15)i[u]=side*.61
 }
 return i
}
