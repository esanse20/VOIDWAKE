import {darkIcon} from '../src/darkIcons9.js'
// Run from the release directory. No bundler, server or npm library is required.
// Do not generate any of these tables independently of the shipped game.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {deepEqual,ok} from 'node:assert/strict'
import {modules,roles,weapons} from '../data/gear.js'
import {signature,primaries,secondary,circuits} from '../data/circuits.js'
import {styles,changes,variations,threshold,skillText} from '../data/styles.js'
import {protocols,duties,gridNames,sporeNames,shelters,forks} from '../data/expedition.js'
import {formations,mutations,trials} from '../data/threats.js'
import {missions} from '../data/missions.js'
import {sectors} from '../data/world.js'
import {depots} from '../data/depots.js'
import {doctrine,deployment} from '../data/fieldcraft.js'
import {watches} from '../data/watch.js'
import {beasts,bosses} from '../data/beasts.js'
import {vigils,phaseName} from '../src/vigil.js'
import {branches} from '../data/academy.js'
import {timelines} from './threeRoutes.mjs'
const css=['Glyph','Pilot'].map((name,i)=>{
 const bytes=readFileSync('fonts/VOIDGLYPH'+(i?'-UI':'')+'.woff2')
 return '@font-face{font-family:'+name+';src:url(data:font/woff2;base64,'+bytes.toString('base64')+') format("woff2");font-display:swap}'
}).join('\n')+'\n'
if(process.argv.includes('--verify'))deepEqual(readFileSync('guide/fonts.css','utf8'),css)
else writeFileSync('guide/fonts.css',css)
const get=name=>JSON.parse(readFileSync(name,'utf8'))
const frames=[...get('guide/echo.json'),...get('guide/frames.json')],routes=get('tests/results/8.0/strategies.json')
ok(new Set(frames.map(f=>f.id)).size===frames.length)
const faces=Object.fromEntries([...beasts,...bosses].map(({id,name,desc,dark})=>[id,{name,desc,icon:dark?darkIcon(id,82):undefined}]))
const captains=bosses.map(({id,sector},i)=>{
 ok(i===sector&&watches[i].length===4)
 return {id,plan:vigils[i],phases:[1,2,3].map(phase=>phaseName({sector},{phase}))}
})
const contacts=sectors.map((_,i)=>beasts.filter(q=>q.dark&&q.sector===i).map(q=>q.id))
ok(contacts.every(a=>a.length===4))
for(const id in faces)ok(faces[id].icon?.includes("<svg")||existsSync('fauna6/plates/'+id+'-attack-6.webp'),id)
for(const v of watches.flat())ok(v.roster.every(id=>faces[id]))
for(const r of roles)ok(deployment[r.id]?.length===2)
for(const w of weapons)ok(doctrine[w.id]?.paths?.every(v=>circuits.some(c=>v.link===c.id)))
ok(roles.length===10&&roles.every(r=>styles.filter(t=>t.role===r.id).length===2))
for(const r of roles)for(const view of ['idle','cast'])ok(existsSync('pilots6/plates/6-'+r.id+'-'+view+'.webp'))
for(const r of routes)ok(r.track.length===5&&r.track.every(s=>s.route.length===8))
if(process.argv.includes('--simulate'))deepEqual(timelines(),routes)
const catalog=Object.fromEntries([...modules,...roles,...weapons].map(row=>[row.id,{name:row.name,desc:row.desc,icon:row.icon,what:modules.includes(row)?'m':roles.includes(row)?'h':'w'}]))
for(const row of circuits)for(const id of row.a.concat(row.b))ok(catalog[id],id)
for(const row of frames){
 ok(/^[a-z0-9-]+$/.test(row.id))
 for(const folder of ['plates/','plates/small/'])ok(existsSync('guide/'+folder+row.id+'.'+(row.ext||'webp')))
}
const data={contacts,watches,faces,captains,doctrine,deployment,branches,sectors,roles,weapons,catalog,circuits,signature,primaries,secondary,changes,variations,threshold,styles:styles.map(v=>({...v,q:skillText(roles.find(r=>r.id===v.role),v.id)})),
 gridNames,sporeNames,shelters,forks,protocols,duties,missions,depots,formations,mutations,trials,routes,frames}
const js='// Generated with node tests/build-fieldbook.mjs\nwindow.BOOK='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n'
if(process.argv.includes('--verify'))deepEqual(readFileSync('guide/deck.js','utf8'),js)
else writeFileSync('guide/deck.js',js)
console.log('PASS',roles.length,'roles',frames.length,'frames',watches.flat().length,'groups',styles.length,'styles',circuits.length,'pairs',routes.length,'routes')
