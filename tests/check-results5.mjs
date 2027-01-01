// Cross-check captured measurements against one another and the local test catalogue.
// Does not rerun tests, start a server, or read any player state.
import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {ok,equal,deepEqual} from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {parse} from '../src/save.js'
const root=fileURLToPath(new URL('../',import.meta.url))
const read=path=>JSON.parse(readFileSync(root+'tests/results/5.0/'+path+'.json','utf8'))
const unique=a=>new Set(a).size
const fromList=JSON.parse(execFileSync(process.execPath,['tests/qa.mjs','--list'],{cwd:root,encoding:'utf8'}))
const early=process.argv.includes('--intermediate')
const suites=read('suites')
const all=[]
let requests=0
for(const s of suites){
 equal(s.passed,s.total)
 equal(s.passed,s.checks.length)
 deepEqual(s.checks.map(r=>r.scenario),fromList[s.suite],s.suite)
 for(const r of s.checks){
  equal(r.code,0)
  ok(r.elapsedMs>0)
  ok(existsSync(root+'tests/browser/'+r.scenario.split(' ')[0]+'.mjs'),r.scenario)
  ok(r.local.permitted>0)
  equal(r.local.blocked,0)
  requests+=r.local.permitted
  all.push(r.scenario)
 }
}
equal(unique(all),all.length)
const migration=read('handover'),compare=read('paired-trace')
ok(early?[4,5].includes(migration.passed.length):migration.passed.length===5)
equal(migration.local.blocked,0)
ok(compare.reference)
deepEqual([compare.pairs,compare.ticks,unique(compare.bosses)],[66,32031,15])
const old=read('baseline')
equal(old.node.pass,419)
equal(old.chrome.passed,3)
const {graph,missions,threats}=read('exploration')
equal(graph.codes*graph.levels*5,graph.inspected)
equal(graph.codes*graph.levels,graph.different)
equal(graph.protocolSets,16)
const geo=missions[0].geometry
equal(geo.rooms,geo.seedCount*4)
equal(geo.walks,geo.rooms*6)
for(const {battles:b}of missions.slice(1)){
 equal(b.reward+b.death+b.failed,b.rooms)
 equal(b.stuck,0)
}
equal(threats.baselineCompared,true)
deepEqual([threats.total,threats.wins],[2916,2855])
const {markers,readability,footprint5,techniques,studioLinks,catalog}=read('display')
equal(unique(techniques.map(r=>r.id)),20)
ok(techniques.every(t=>t.activated>=1))
equal(markers.reduce((n,r)=>n+r.stacked.frames,0),11916)
equal(markers.reduce((n,r)=>n+r.stacked.visible,0),26412)
for(const {stacked,standalone}of markers){
 equal(stacked.frames,standalone.frames)
 equal(stacked.visible,standalone.visible)
 equal(stacked.touch,0)
}
equal(readability.nearBar+readability.nearVisor+readability.overlap,0)
deepEqual([footprint5.n,footprint5.points,footprint5.miss,footprint5.leak,footprint5.maxCM],[198,2256789,2,0,2])
equal(studioLinks.skipped,0)
equal(catalog.at(-1).checked,4*192)
ok(Object.values(catalog.at(-1).changes).every(x=>x===0))
const {campaigns,restarts}=read('campaigns')
equal(unique(restarts),7)
equal(unique(campaigns.map(c=>c.role)),6)
equal(unique(campaigns.map(c=>c.contract)),6)
for(const [i,c]of campaigns.entries()){
 const r=c.result
 equal(c.steps.length,40)
 equal(r.contour.track.length,40)
 equal(r.mode,i?'abyss':'normal')
 ok(r.win&&r.fulfilled&&r.bosses===5&&r.cleared===40)
 for(const k of ['role','seed','contract','protocols'])deepEqual(c[k],r[k])
 equal(c.style,r.specialty)
 equal(c.level,r.difficulty)
 ok(c.steps.every((s,j)=>s.n===j+1&&s.hp>0))
}
ok(campaigns.some(c=>c.steps.some(t=>t.done==='failed')))
ok(campaigns.some(c=>c.protocols.length===4))
ok(campaigns.some(c=>c.result.contour.found===5&&c.result.echoes.length===5&&c.steps.some(t=>t.trial==='echo')))
const routes=read('routes')
equal(unique(routes.map(r=>r.seed)),1)
deepEqual(routes.map(r=>r.policy),['safe','bold','shortcut'])
equal(routes[1].metrics.branch,5)
equal(routes[2].metrics.shortcuts,5)
equal(routes[2].metrics.depot,5)
const live=read('real-time')
if(!early)live.push(read('retina-run'))
for(const [i,t] of live.entries()){
 ok(t.decisions>1000&&t.seconds>300)
 ok(t.result.win&&t.result.cleared===40&&t.result.bosses===5)
 equal(t.result.seed,'ЛАБ-'+(i+1))
 equal(t.rooms.length,40)
 ok(t.rooms.every((r,j)=>r.at===j+1))
 ok(t.passed.some(x=>x.startsWith('real time expedition')))
}
if(!early){
 const final=read('overview'),node=read('node')
 equal(final.node,node.pass)
 equal(node.tests,node.pass)
 equal(node.skipped+node.fail+node.cancelled+node.todo,0)
 equal(final.maps,graph.inspected)
 equal(final.missionRooms,geo.rooms)
 equal(final.duels,threats.total)
 equal(final.campaigns,campaigns.length)
 const crew=read('crew'),fixture=parse(readFileSync(root+'tests/fixtures/pilot5.json','utf8'))
 deepEqual(fixture.history,campaigns.map(c=>c.result).reverse())
 equal(fixture.wins,6)
 equal(fixture.run,null)
 equal(crew.length,4)
 equal(final.normalSpeed,live.length)
 equal(final.mixed,crew.length)
 equal(unique([...live,...crew].map(t=>t.result.role)),6)
 equal(final.suites,all.length)
 equal(final.browser,all.length+live.length+crew.length+2)
 deepEqual(final.separate,['handover','paired-trace','flight','signals','summit',...crew.map(t=>'crew-'+t.result.role)])
 for(const t of crew){
  ok(t.decisions>500&&t.seconds>60)
  deepEqual(t.rooms.filter(s=>s.mode==='native').map(s=>s.at),[1,2,3,4,5,6,7,8,40])
  equal(t.rooms.filter(s=>s.mode==='fixed'&&s.frames>0).length,31)
  ok(t.passed.some(x=>x.startsWith('mixed expedition')))
  ok(t.result.win&&t.result.cleared===40&&t.result.bosses===5)
  ok(t.rooms.length===40&&t.rooms.every((r,j)=>r.at===j+1))
  ok(t.rooms.some(s=>s.account.effects[t.result.specialty]>0))
  equal(t.result.mode,'abyss')
  ok(t.passed.includes('1280x720, economy, minimum particles'))
  equal(t.local.blocked,0)
 }
 const continuity=read('continuity')
 equal(continuity.endings.length,12)
 equal(unique(continuity.endings.filter(e=>e.win).map(e=>e.role)),6)
 equal(continuity.comparisons,Object.values(continuity.checkpoints).reduce((n,c)=>n+c,0))
 ok(suites.some(s=>s.suite==='reportData'&&s.checks.every(r=>r.passed.some(x=>x.endsWith('final true')))))
 const host=read('m3/manifest')
 equal(unique(host.map(h=>h.id)),host.length)
 ok(host.every(h=>h.data===(h.id==='summit-5'?'../retina-run':h.id)+'.json'))
 for(const r of host)ok(read('m3/'+r.data.slice(0,-5)))
 equal(read('performance').extended[1].frames,live[2].rooms.reduce((n,r)=>n+r.render.n,0))
}
console.log('PASS',all.length,'scenarios in',suites.length,'suites,',requests,'allowed page requests,',early?live.length:read('overview').normalSpeed,'live flights,',early?0:read('overview').mixed,'mixed flights,',campaigns.length,'accelerated campaigns. Evidence only.')
