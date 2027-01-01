// Usage: node tests/arenaArea8.mjs ../VOIDWAKE-3D-7.0 [results.json]
// Measure horizontal clearance in the largest connected component.
// Exclude the swept area of sealed doors. Ramps do not buy area from slope.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import {start} from '../src/run.js'
import {room} from '../src/room.js'
import assert from 'node:assert/strict'
const old=await import(pathToFileURL(resolve(process.argv[2]||'../VOIDWAKE-3D-7.0','src/room.js')))
const cases=[
 ['battle','clear'],['battle','precision'],['battle','survive'],['station','collect'],['station','escape'],
 ['station','lasers'],['elite','clear'],['mini','hunt'],['station','destroy'],['rescue','defend'],['rescue','escort'],
 ['station','grid'],['station','seal'],['station','evac'],['station','echoes']
]
const r=.42,step=.10
function survey(s){
 const core=s.world?.complex.rooms.find(c=>c.k==='core')
 const {minX,maxX,minZ,maxZ}=core||{minX:-s.w,maxX:s.w,minZ:-s.h,maxZ:s.h}
 const nx=Math.round((maxX-minX)/step),nz=Math.round((maxZ-minZ)/step)
 const stride=nx+2,count=(nz+2)*stride,arr=new Uint8Array(count),q=new Int32Array(count)
 let total=0
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const p={x:minX+(i+.5)*step,z:minZ+(j+.5)*step}
  if(core&&s.world.complex.at(p)!==core||s.blocked(p,r))continue
  if(core?.ports.some(d=>Math.abs(p.x-d.x)<(d.di?r:3)&&Math.abs(p.z-d.z)<(d.dj?r:3)))continue
  arr[(j+1)*stride+i+1]=1;total++
 }
 let largest=0
 const spread=[1,-1,stride,-stride]
 for(let i=0;i<count;i++)if(arr[i]){
  q[0]=i;arr[i]=0;let tail=1
  for(let k=0;k<tail;k++)for(const d of spread){
   const b=q[k]+d
   if(arr[b]){q[tail++]=b;arr[b]=0}
  }
  largest=Math.max(largest,tail)
 }
 return {area:largest/100,isolated:(total-largest)/100}
}
const samples=[]
const measure=(sector,kind,task,depth,i)=>{
 const seed='ЯРУС-'+i+'-'+(kind==='elite'?'elite':task)
 const run=Object.assign(start(seed,'sniper','rifle'),{sector,depth,node:{id:depth+'-1',kind,task,depth}})
 const s=room({...run,edition:8}),b=old.room({...run,edition:7})
 assert.ok(s.arena8)
 const x=survey(b),y=survey(s)
 const current=s.world?.complex.rooms.find(c=>c.k==='core')
 samples.push({sector:sector+1,seed,kind,task,depth,plan:s.world?.expansion.name||'Страж',cover:current?.plan,
   style:current?.style,layout:s.layout,route:s.world?.id,old:x.area,now:y.area,island:y.isolated,
   gain:+((y.area/x.area-1)*100).toFixed(2)})
}
for(let s=0;s<5;s++){
 for(let i=0;i<5;i++)for(const [kind,task]of cases)measure(s,kind,task,i+1,i)
 for(let i=0;i<4;i++)measure(s,'battle','clear',0,i)
 measure(s,'boss','boss',7,s)
}
const sum=(list,key)=>list.reduce((v,x)=>v+x[key],0)
const stats=list=>{
 const old=sum(list,'old'),now=sum(list,'now')
 return [list.length,old/list.length,now/list.length,(now/old-1)*100,Math.min(...list.map(x=>x.gain)),Math.max(...list.map(x=>x.gain)),Math.max(...list.map(x=>x.island))].map(x=>+x.toFixed(2))
}
for(const by of ['sector','plan','task']){
 for(const k of new Set(samples.map(x=>x[by])))console.log(k,stats(samples.filter(x=>x[by]===k)).join(' '))
}
console.log('all',stats(samples))
assert.equal(new Set(samples.map(q=>[q.sector,q.depth,q.seed].join('/'))).size,samples.length)
assert.ok(samples.every(q=>q.gain>=35&&q.gain<=60))
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({radius:r,step,samples})+'\n')
if(process.argv[4]){
 const rows=['Два яруса','Коллектор','Вилки шахты','Страж']
 const piece=(a,x,z)=>{
  const c=a.world?.complex.rooms.find(t=>t.k==='core')
  const h=c?.tiles.map(t=>`<rect x="${t.x-3}" y="${t.z-3}" width="6" height="6" fill="${t.gx?'#216970':t.y?'#298283':'#184154'}" stroke="#255267" stroke-width=".08"/>`).join('')||
    `<rect x="${-a.w}" y="${-a.h}" width="${a.w*2}" height="${a.h*2}" stroke="#83bee2" stroke-width=".18" fill="#184154"/>`
  const edge=c?.sides.map(d=>{
   const n=d.door?2.54:3
   return `<path d="M${d.x-n*d.dj} ${d.z-n*d.di} l${2*n*d.dj} ${2*n*d.di}" stroke="${d.door?'#58ffe1':'#83bee2'}" stroke-width="${d.door?.57:.18}"/>`
  }).join('')||''
  const items=a.obstacles.filter(o=>!c||a.world.complex.at(o)===c).map(o=>`<circle cx="${o.x}" cy="${o.z}" r="${o.r+.42}" fill="none" stroke="#e49a52" stroke-width=".08"/><circle cx="${o.x}" cy="${o.z}" r="${o.r}" fill="#f3bd75"/>`).join('')
  const u=c?(c.minX+c.maxX)/2:0
  return `<g transform="translate(${x} ${z}) scale(12) translate(${-u} 0)">${h}${edge}${items}</g>`
 }
 const fmt=x=>x.toFixed(1).replace('.',',')
 const body=rows.map((name,i)=>{
  const q=samples.find(o=>o.plan===name)
  const sector=q.sector-1,{seed,kind,task,depth}=q
  const run=Object.assign(start(seed,'sniper','rifle'),{sector,depth,node:{id:depth+'-1',kind,task,depth}})
  const before=old.room({...run,edition:7}),now=room({...run,edition:8}),y=244+338*i
  return `<path stroke="#284553" d="M50 ${y-165}H1190"/><text x="54" y="${y-110}" font-size="26">${name}</text>
  <text x="56" y="${y-62}" fill="#85ffee" font-size="32">+${fmt(q.gain)}%</text>
  <text x="56" y="${y-8}" fill="#a3bdc7" font-size="19">${fmt(q.old)} → ${fmt(q.now)} м²</text>
  ${piece(before,491,y)}${piece(now,975,y)}`
 }).join('')
 writeFileSync(process.argv[4],`<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="1510" viewBox="0 0 1240 1510" role="img" aria-labelledby="tit">
 <title id="tit">VOIDWAKE · Сравнение четырёх боевых залов одного масштаба</title>
 <rect width="1240" height="1510" fill="#08131c"/>
 <g font-family="Helvetica Neue,Arial,sans-serif" fill="#ecf8ff">
 <g font-size="25" font-weight="bold"><text x="54" y="52">Площадь ядра</text><text x="460" y="52">7.0</text><text x="947" y="52">8.0</text></g>
 ${body}
 <path d="M50 1428H1190" stroke="#284553"/><g font-size="19">
 <text x="54" y="1475" fill="#f3bd75">● Укрытия и запас для обхода</text><text x="426" y="1475" fill="#58ffe1">━ Шлюз</text><text x="623" y="1475" fill="#71cace">■ Трапы и второй ярус</text>
 <path d="M1040 1460v14h72v-14" stroke="#ecf8ff" stroke-width="2" fill="none"/><text x="1130" y="1475">6 м</text>
 </g></g></svg>\n`)
}
