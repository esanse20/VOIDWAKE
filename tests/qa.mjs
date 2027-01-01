// Run from the game directory on macOS with desktop Chrome and Node 22+.
// An ephemeral loopback server prevents accidental QA against another build on 8790.
import {spawn} from 'node:child_process'
import {mkdtempSync,openSync,closeSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {createInterface} from 'node:readline'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const all=['entry','hangar','screens','combat','sightlines','density','context','hud','salvage','workshop','paints','records','fonts','audio','developer','projections','explore','rescue','features','tabs','restart','expedition','expedition --archive','livekit']
const sizes='first:1440:1 garden:1440:1 forge:1440:1 first:2560:1 garden:2560:1 forge:2560:1 garden:2560:2'
const suites={
 layout91:['layout91'],
 soak91:['soak91 420'],lines91:['polish91 --marks'],polish91:['polish91'],handover91:['handover91'],final91:['entry','handover91','polish91','matter9','layout91','sightlines'],
 compare9:["compare9"],dock9:["dock9"],
 hull9:['hull9','sightlines'],film9:['film9'],smoke9:['matter9'],peak9:['peak9'],final9:['entry','matter9','handover9','fieldbook --fast','fieldbook --file --fast','finals','peak9'],
 buffers8:['buffers8'],
 tick8:['tick8'],pace8:['crowd7','airtight'],rush8:['peak8','wave8','panel8'],
 specialists8:['livekit --specialists','fieldbook','fieldbook --file'],
 threats8:['threats'],
 proof8:['proof8','proof8 --file'],release8:['proof8 --final','proof8 --file --final','entry','returns7','notice8','cards8','duty8','fieldbook','fieldbook --file','screens8 --verify','motionFilms8','finals'],
 notices8:['notice8','cards8'],campaign8:['finals','campaign5','expedition --cold','expedition --archive --cold'],
 duty8:['duty8','briefing'],
 uiAudit8:['fonts','hangar','screens','proof7','proof7 --file'],
 commerce8:['commerce7','receipts7'],pin8:['returns7'],
 screens8:['screens8'],gallery8:['screens8 --verify'],look8:['look8'],
 equal8:['crowd7','airtight','hitch7','boot6'],peak8:['peak8','wave8','panel8','returns6'],pilot8:['peak8','wave8'],restart8:['returns6','panel8'],cards8:['cards8'],
 baseline8:['boot6','crowd7','airtight','hitch7'],

 migration8:['handover8'],nav8:['returns7','explore','passageUi7'],player8:['entry'],

 motion8:['motion8'],record8:['motion8 --record'],motionFilms8:['motionFilms8'],
 echo:['contact7','slow7','stereo7','instruments7','passageUi7','isolation7','watch7','rooms7','secrets7','paths7','commerce7','receipts7','prologue7','prologue7 --grid','prologue7 --marksman','returns7'],
 durability:['quota7','lifecycle7','tabs','context','handover7','features','restart','cold-history'],
 transfer:['handover','handover7'],
 performance7:['boot6','warm7','landing 3 cold live','airtight','crossing6','returns6','hitch7','stress 98 6 --retina'],
 diagnostics:['hitch7 --trial --detail','breakdown 1'],
 shading7:['hullCost7'],
 buffers7:['buffers7'],
 crowd7:['crowd7'],
 endurance:['soak7 1800'],
 rehearsal:['soak7 60 --trial --visibility'],
 presentation:['proof7','proof7 --file','fieldbook','fieldbook --file'],
 cabin:['entry','locks6','crossing6','returns6','practice','explore'],
 six:['campaign5','handover','academy6','salvage','tabs'],
 proof:['entry','proof6','proof6 --file','crossing6','finals'],
 performance6:['boot6','landing 3 cold live','airtight','crossing6','returns6','stress 98 6 --retina'],
 quick:['combat','workshop','developer'],
 full:all,
 fieldbook:['fieldbook','fieldbook --file'],
 examples:['techniques','pointBlank','footprint5'],
 gameplay:['contour','briefing','market','practice','depots','threats'],
 lessons:['missions5','missions5 deadline split','missions5 --route','missions5 --route --alternate','threats-route','threats-route --petals'],
 campaigns:['campaign5'],
 visual:['backdrop','studio','terminals','markers','readability','storm','visual-trace'],
 optics:['materials','contrast','contrast --compact','contrast --retina','finals'],
 docking:['docking'],
 transit:['transit'],
 gallery:['gallery'],
 report:['report'],
 results:['results5','results5 --file'],
 reportData:['results5 --release','results5 --release --file'],
 showcase:['report --http','gallery --http'],
 resources:['studio-resources','studio-links'],
 cadence:['cadence'],
 classic:['fps --classic '+sizes],
 release:['entry','features','tabs','expedition --cold','expedition --archive --cold'],
 history:['cold-history'],
 timing:['timing 48','timing 48 --classic','fps '+sizes,'fps --classic --budget first:1440:1 garden:1440:1 forge:1440:1'],
 retina:['fps --probe garden:2560:1:15000 garden:2560:1:15000 garden:2560:1:15000',
  'fps --probe --retina first:1470:1:12000:840 garden:1470:1:12000:840 forge:1470:1:12000:840 garden:1470:2:12000:840'],
 landing:['landing 6 cold live'],
 arrival:['arrival 4 off live'],
 viewport:['arrival 3 resize viewport fixed'],
 density:['density','fps --probe --retina garden:1470:2:12000:840 garden:1470:2:12000:840 garden:1470:2:12000:840'],
 stress:['stress 1200 12'],
 flight:['live-run ЛАБ-1'],
 mouse:['live-run ЛАБ-2 --mouse'],
 signals:['live-run ЛАБ-2 --mouse --signals --style'],
 audit7:['readback7','footprint5','threats','storm','readability','terminals','contrast --compact','contrast --retina','contrast','visual-trace','backdrop'],
 suits7:['instruments7','livekit --specialists'],
 pilot7:['live-run ЛАБ-2 --mouse --signals --style --retina','live-run ПОЛЮС-19 --mouse --graduate'],
 summit:['live-run ЛАБ-3 --mouse --retina'],
 relief:['live-run РЕЙС-46 --mouse --crew=titan --mixed','live-run РЕЙС-49 --mouse --crew=ghost --mixed',
  'live-run РЕЙС-43 --mouse --crew=engineer --mixed','live-run РЕЙС-52 --mouse --crew=conduit --mixed']
}
// Acceptance after extraction. Shared entries run once. Cold starts
// and direct file views keep their own distinct arguments.
suites.bundle7=[...new Set([...suites.full,...suites.release,...suites.presentation])]
// A read-only list lets the release audit verify scenario names without opening Chrome.
if(process.argv[2]==='--list'){
 console.log(JSON.stringify(suites))
 process.exit(0)
}
const suite=process.argv[2]||'quick'
if(!Object.hasOwn(suites,suite))throw Error('Режимы проверки · '+Object.keys(suites).join(', '))
const out=mkdtempSync(join(tmpdir(),'voidwake-results-'))
console.log('Журнал',out)
const started=Date.now()
const summary={suite,started:new Date(started).toISOString(),node:process.version,total:suites[suite].length,checks:[]}
const storeSummary=()=>{
 summary.elapsedMs=Date.now()-started
 summary.passed=summary.checks.filter(row=>row.code===0).length
 writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n')
}
storeSummary()
const server=spawn('/usr/bin/python3',['server.py','--quiet'],{env:{...process.env,VOIDWAKE3D_PORT:'0'},stdio:['ignore','pipe','inherit']})
const lines=createInterface({input:server.stdout})
const stopped=once(server,'exit')
let child
const cancel=()=>{
 if(child?.exitCode===null)child.kill('SIGINT')
 if(server.exitCode===null)server.kill('SIGTERM')
}
process.once('SIGINT',cancel)
process.once('SIGTERM',cancel)
try{
 const addr=await Promise.race([once(lines,'line').then(v=>v[0]),stopped.then(()=>null)])
 const port=addr?.match(/^VOIDWAKE http:\/\/127\.0\.0\.1:(\d+)\/$/)?.[1]
 if(!port)throw Error('Не удалось запустить локальный стенд')
 console.log(addr)
 let n=0
 for(const entry of suites[suite]){
  const [name,...args]=entry.split(' ')
  const file=join(out,String(++n).padStart(2,'0')+'-'+name+'.log')
  console.log('Проверка',entry)
  const fd=openSync(file,'w'),at=Date.now()
  let code
  try{
   child=spawn(process.execPath,['tests/browser/'+name+'.mjs',...args],{env:{...process.env,VOIDWAKE3D_PORT:port,VOIDWAKE3D_LOCAL_ONLY:'1'},stdio:['ignore',fd,fd]})
   ;[code]=await once(child,'exit')
  }finally{closeSync(fd)}
  summary.checks.push({scenario:entry,code,elapsedMs:Date.now()-at})
  storeSummary()
  const data=readFileSync(file,'utf8').trim().split('\n')
  if(code!==0){
   console.error(data.slice(-14).join('\n'))
   if(process.argv.includes('--continue'))continue
   throw Error('Сбой проверки '+name)
  }
  console.log('Пройдено',name,data[0])
 }
 console.log('Проверено',summary.passed,'из',summary.total,'за',Math.round(summary.elapsedMs/1000),'с')
 if(summary.passed!==summary.total)throw Error('Сбой проверки '+summary.checks.filter(row=>row.code!==0).map(row=>row.scenario).join(', '))
}finally{
 cancel();lines.close()
 await stopped
}
