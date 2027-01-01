// Merge the three paired measurements. Input is a directory containing
// pair{7,8}.jsonl, still{7,8}.jsonl, loss{7,8}.json. No game code is imported.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const dir=process.argv[2],out=resolve('tests/results/8.0/pressure')
if(dir)mkdirSync(out,{recursive:true})
const read=file=>{
 if(!dir)return gunzipSync(readFileSync(resolve(out,file+'.gz'))).toString()
 const raw=readFileSync(resolve(dir,file))
 writeFileSync(resolve(out,file+'.gz'),gzipSync(raw,{level:9}))
 return raw.toString()
}
const lines=f=>read(f).trim().split('\n').map(JSON.parse)
const sum=(s,k)=>s.reduce((n,r)=>n+Number(r[k]),0)
const round=n=>+n.toFixed(2)
const avg=(s,k)=>round(sum(s,k)/s.length)
const rate=(s,k,dt='time')=>round(60*sum(s,k)/sum(s,dt))
const p50=list=>{
 const a=[...list].sort((a,b)=>a-b),mid=a.length>>1
 return a.length?round(a.length%2?a[mid]:(a[mid-1]+a[mid])/2):null
}
const counts=s=>Object.fromEntries([...new Set(s)].map(k=>[k,s.filter(v=>v===k).length]).sort((a,b)=>b[1]-a[1]))
const sectors=[0,1,2,3,4],levels=[0,3,6,10]
const detail=p=>{
 const c=p.flatMap(r=>r.combat)
 return {n:p.length,won:sum(p,'won'),normalUntrained:p.filter(v=>!v.level&&!v.trained&&v.won).length,trained:p.filter(v=>v.trained&&v.won).length,
  avgNodes:avg(p,'cleared'),avgKills:avg(p,'kills'),peak:Math.max(...c.map(t=>t.peak)),
  guns:counts(c.map(t=>t.gun)),deaths:counts(p.filter(q=>!q.won).map(q=>q.source||q.impact||'?')),
  activePercent:round(sum(c,'active')*6000/sum(p,'ticks')),perFight:avg(c,'fight'),activePerFight:avg(c,'active'),
  hitsPerMinute:rate(c,'hits','active'),damagePerMinute:rate(c,'taken','active'),hits:round(sum(c,'hits')/p.length),damage:round(sum(c,'taken')/p.length),
  dashes:round(sum(c,'dashes')/p.length),perfect:round(sum(c,'perfect')/p.length),
  classes:Object.fromEntries([...new Set(p.map(v=>v.role))].map(id=>{
   const f=p.filter(v=>v.role===id)
   return [id,{n:f.length,won:sum(f,'won'),fresh:f.filter(v=>!v.trained&&v.won).length}]
  })),
  sectors:sectors.map(j=>{
   const cells=c.filter(t=>(t.n>>3)===j),b=cells.filter(t=>t.kind==='boss')
   return {sector:j,n:cells.length,bossVisits:b.length,hullBeforeBoss:p50(b.map(t=>t.hp/t.maxHp*100)),bossSeconds:p50(b.map(t=>t.fight)),
    perFight:avg(cells,'fight'),activePerFight:avg(cells,'active'),kills:avg(cells,'kills'),dashes:avg(cells,'dashes'),hits:avg(cells,'hits'),damage:avg(cells,'taken')}
  })}
}
function data(v){
 const p=lines('pair'+v+'.jsonl'),s=lines('still'+v+'.jsonl'),a=JSON.parse(read('loss'+v+'.json'))
 const cohort={total:detail(p),levels:levels.map(l=>detail(p.filter(r=>r.level===l)))}
 const rooms=[]
 for(const l of [0,6])for(const kind of ['battle','elite','mini','boss'])for(const j of sectors){
  const cells=s.filter(t=>t.level===l&&t.kind===kind&&t.sector===j)
  rooms.push({level:l,kind,sector:j,n:cells.length,area:avg(cells,'area'),actors:avg(cells,'n'),per100:round(100*sum(cells,'n')/sum(cells,'area')),alive:sum(cells,'alive'),seconds:avg(cells,'time'),peak:Math.max(...cells.map(t=>t.peak)),damage:rate(cells,'damage'),hits:rate(cells,'hits'),threat:round(100*sum(cells,'threat')/sum(cells,'time'))})
 }
 const loss=levels.map(l=>{
  const hits=a.matrix.filter(v=>v[0]===l)
  return {level:l,n:hits.length,maxHpLoss:round(100*Math.max(...hits.map(r=>r[6]/r[3]))),maxSingle:Math.max(...hits.map(r=>r[5]))}
 })
 return {p,s,a,summary:{cohort,rooms,loss}}
}
const before=data(7),after=data(8)
const key=r=>[r.trial,r.seed,r.level,r.strategy,r.role,r.trained,r.weapon,r.style,r.kind,r.sector].join('/')
for(const k of ['p','s'])assert.deepEqual(before[k].map(key).sort(),after[k].map(key).sort())
assert.equal(new Set(before.p.map(key)).size,before.p.length)
assert.equal(before.p.length,320)
assert.equal(before.s.length,1200)
const matched=before.s.filter((r,i)=>r.initial.join()===after.s[i].initial.join()).length

assert.equal(matched,1200)
const impact=v=>[v.type,v.sector,v.phase,v.variant,v.trial,v.molt,v.mutation,v.action,v.kind,v.dmg].join('/')
const index=({abilities,matrix})=>new Map(matrix.map(([level,role,i,hp,shield,damage])=>[[level,role,impact(abilities[i]),hp,shield].join('/'),damage]))
const old=index(before.a),now=index(after.a)
assert.equal(now.size,24480)
assert.equal(old.size,now.size)
let stronger=0
for(const [k,d] of now){
 assert.ok(d>=old.get(k),k)
 if(d>old.get(k))stronger++
}
for(const [i,t] of after.summary.rooms.entries())assert.ok(t.damage>before.summary.rooms[i].damage,JSON.stringify(t))
const pursuit=JSON.parse(read('pursuit8.json')),escapes=JSON.parse(read('evade8.json'))
assert.ok(pursuit.every(q=>q.attack&&q.stuck<=90))
assert.equal(escapes.failed,0)
const pupils={}
for(const [prev,current] of [['novice','apprentice8'],['stride','walking8']]){
 const a=gunzipSync(readFileSync('tests/results/7.0/'+prev+'.jsonl.gz')).toString().trim().split('\n').map(JSON.parse)
 const b=lines(current+'.jsonl')
 const id=q=>[q.seed,q.level,q.trained,q.role,q.weapon,q.strategy].join('/')
 assert.deepEqual(a.map(id).sort(),b.map(id).sort())
 pupils[current]=[a,b].map(p=>({n:p.length,won:sum(p,'won'),first:p.filter(q=>q.cleared>=8).length,fresh:p.filter(q=>!q.trained&&q.won).length,winners:counts(p.filter(q=>q.won).map(q=>q.role))}))
}
const results={matchedPositions:matched,before:before.summary,after:after.summary,
 impact:{n:old.size,stronger},pursuit:{n:pursuit.length,stuck:Math.max(...pursuit.map(t=>t.stuck))},
 evasion:{...escapes,samples:undefined},pupils}
delete results.evasion.samples

if(dir)writeFileSync(resolve(out,'summary.json'),JSON.stringify(results,null,1)+'\n')
else assert.deepEqual(JSON.parse(readFileSync(resolve(out,'summary.json'))),results)
for(const summary of [before.summary,after.summary])console.log(summary.cohort.levels.map(l=>l.won),summary.rooms.filter(r=>!r.level).map(r=>r.damage),summary.loss)
