import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {deepEqual,ok} from 'node:assert/strict'
import {roles,weapons,modules,by} from '../data/gear.js'
import {circuits} from '../data/circuits.js'
import {getStyle,changes,variations} from '../data/styles.js'
import {duties,protocols} from '../data/expedition.js'
import {sectors,missions} from '../data/world.js'
import {trials} from '../data/threats.js'
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const sets=['base-grid','five-grid','five-outfit'].map((tag,i)=>{
 const d=read('tests/balance5/results/'+tag+'.json'),a=d.all
 const scores={}
 for(const r of roles)for(const l of [0,5,10])for(const tactic of ['supply','breach']){
  const k=[r.id,l,tactic].join('/'),v=d.scores[k]
  deepEqual(v.n,16)
  scores[k]={wins:v.wins,sec:v.sec,spent:v.spent,credits:v.credits,links:v.links,cleared:v.cleared}
 }
 const credits=['supply','breach'].map(x=>Math.round(d.policies[x].credits.mean))
 const row={label:['4.0','5.0','5.0 с услугами'][i],wins:a.wins,total:a.n,routes:a.totalOpenings,builds:a.buildsWon,triggered:a.triggered,credits,scores}
 deepEqual(Object.values(scores).reduce((n,r)=>n+r.wins,0),a.wins)
 return row
})
deepEqual(sets.map(d=>[d.total,d.wins,d.routes,d.builds]),[[576,462,100,408],[576,462,138,439],[576,455,142,428]])
const optional=id=>{
 const path='tests/results/5.0/'+id+'.json'
 if(existsSync(path))return read(path)
 if(process.argv.includes('--release'))throw Error('Missing '+path)
 return null
}
const measures=optional('performance'),checks=optional('overview')
// Compact the existing verified Chrome log. No fictional choices, inventories or stops.
const fleet=read('tests/results/5.0/campaigns.json').campaigns.map(c=>{
 const r=c.result,g=r.contour
 ok(r.win&&r.fulfilled&&r.cleared===40&&r.bosses===5)
 const steps=g.track.map((stop,j)=>{
  const t=c.steps[j]
  deepEqual([stop.sector,stop.depth,stop.failed],[Math.floor(j/8),j%8,t.done==='failed'])
  const log=g.changes.filter(([i])=>i===j).map(([,where,what])=>[where,what])
  const aim=stop.trial?trials[stop.trial].short:missions[stop.task]||''
  const name=stop.trial?trials[stop.trial].name:stop.label
  const mark=stop.failed?'failed':stop.trial?'trial':stop.kind==='boss'?'boss':stop.branch||''
  const links=Object.entries(t.links).filter(([,n])=>n>0).map(([k,n])=>[by(circuits,k).name,n])
  return {name,aim,mark,log,links,sec:t.sec,hp:stop.hp,credits:stop.credits,reason:stop.reason,quick:t.quick,perfect:t.perfect}
 })
 const style=getStyle(c.style),d=duties[c.contract]
 return {role:c.role,name:by(roles,c.role).name,seed:c.seed,level:c.level,style:style.name,desc:style.desc,
  rules:c.protocols.map(id=>protocols[id].name),duty:d.name,objective:d.desc,progress:r.progress,target:d.target,
  weapon:by(weapons,r.weapon).name,tune:by(changes,r.honing[r.weapon])?.name||'',
  links:Object.entries(r.stats.links).map(([id,count])=>[by(circuits,id).name,count,variations[r.evolutions[id]]?.[0]||'']),
  mods:r.mods.map(id=>by(modules,id).name),found:g.found,steps}
})
const retina=optional('retina-run')
const last=retina&&{pilot:by(roles,retina.result.role).name,sec:retina.seconds,
 shots:retina.result.stats.shots,hits:retina.result.stats.hits,quick:retina.result.stats.quick,
 buffers:retina.rooms.filter(s=>s.render.buffers.length>1).length}
const relief=optional('crew')?.map(({result:r,seconds,rooms,decisions})=>{
 const style=getStyle(r.specialty),d=duties[r.contract]
 const count=rooms.reduce((sum,s)=>sum+(s.account.effects[style.id]||0),0)
 ok(count>0&&r.win&&r.cleared===40&&r.bosses===5)
 return {id:r.role,name:by(roles,r.role).name,seed:r.seed,style:style.name,duty:d.name,rule:r.protocols.map(id=>protocols[id].name).join(' + '),
  count,level:r.difficulty,weapon:by(weapons,r.weapon).name,progress:r.progress,target:d.target,won:r.fulfilled,seconds,decisions,
  fails:r.contour.fails,found:r.contour.found,trials:r.contour.track.filter(x=>x.trial).map(x=>trials[x.trial].name)}
})
const data={sets,relief,roles:roles.map(r=>[r.id,r.name]),measures,checks,fleet,sectors:sectors.map(v=>v[0]),last}
const src='// Generated with node tests/build-report5.mjs --release\nwindow.RESULTS='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n'
if(process.argv.includes('--verify'))deepEqual(readFileSync('guide/stats.js','utf8'),src)
else writeFileSync('guide/stats.js',src)
console.log('PASS',data.sets.length,'series',data.roles.length,'suits',Object.keys(sets[0].scores).length,'conditions')
