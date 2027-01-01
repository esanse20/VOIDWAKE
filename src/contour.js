import {hull,funds,carries} from './academy.js'
import {fits} from '../data/styles.js'
import {lineView,trialGate} from './map.js'
import {ranges,circuitLabels,shelters,hasFlag,hasRule,cap,duties,protocols,forks} from '../data/expedition.js'
import {types,artifacts} from '../data/world.js'
import {trials} from '../data/threats.js'
import {missions} from '../data/missions.js'
import {stash} from './salvage.js'
import {signals} from '../data/transmissions.js'

export const makeContour=()=>({
 grid:0,spores:0,shelter:0,cells:1,keys:0,flags:[],changes:[],track:[],arm:false,ticket:null,
 chain:null,vaults:[],deliveries:[],jobs:{},fails:0,found:0,crossed:0,bold:0,breaches:0
})
export function commission(r,setup={}){
 // Existing expedition checkpoints retain their original world recipe.
 r.edition=9
 const c=r.contour=makeContour()
 r.protocols=[...new Set((setup.protocols||[]).filter(k=>Object.hasOwn(protocols,k)))]
 r.contract=Object.hasOwn(duties,setup.contract)?setup.contract:''
 r.specialty=fits(r.role,setup.specialty)?setup.specialty:''
 r.anomalies=[];r.evolutions={};r.uses={};r.honing={};r.declined={}
 r.feed=false;r.sent=false;r.support='';r.forgeUsed=0
 r.accounts={scrapped:0,earned:0,spent:0,market:0,medical:0,repurpose:0,workbench:0,grid:0,stocks:0}
 if(hasRule(r,'outage')){c.grid=-1;c.cells=0;note(r,'Обесточенная палуба','Сеть −1. Резерв ушёл на запуск.')}
 return r
}
export function note(r,source,what){
 const c=r.contour
 if(!c||!what)return
 c.changes.push([r.cleared,source,what])
 if(c.changes.length>180)c.changes.shift()
}
export function flag(r,id){
 const a=r.contour?.flags
 if(a&&!a.includes(id))a.push(id)
}
export function adjust(r,why,effects={}){
 const c=r.contour
 if(!c)return
 const details=[]
 for(const k of Object.keys(ranges)){
  if(effects[k]===undefined)continue
  const was=c[k],v=cap(k==='shelter'?effects[k]:was+effects[k],k)
  c[k]=v
  if(v!==was)details.push(circuitLabels[k]+' '+(k==='shelter'?shelters[1+v]:(v>was?'+':'−')+Math.abs(v-was)))
 }
 if(effects.flag&&!hasFlag(r,effects.flag)){flag(r,effects.flag);if(effects.memo)details.push(effects.memo)}
 const pay=(id,key,name,limit=1e7)=>{
  if(!effects[id])return
  const amount=Math.max(0,Math.min(effects[id],limit-r[key]))
  if(amount){r[key]+=amount;details.push('+'+Math.ceil(amount)+' '+name)}
 }
 pay('parts','parts','дет.');pay('credits','credits','кр.');pay('hp','hp','зд.',hull(r))
 pay('charge','charge','резонанса',100);pay('data','research','данных')
 if(effects.artifact){
  if(stash(r,artifacts[r.sector]))details.push('реликвия сектора')
  else {r.parts+=4;details.push('реликвия заменена на 4 детали')}
 }
 if(effects.ship){
  c.deliveries.push({type:effects.ship,at:r.sector+1})
  details.push('отправление в следующий сектор')
 }
 note(r,why,details.join(' · '))
 return details
}
export const stationRate=r=>{
 const c=r.contour
 return !c?1:1+(c.grid<0?.12:c.grid>=1?-.10:0)+(c.spores>=2?.08:0)
}
export const tradeFactor=r=>(r.rule===4?1.2:1)*stationRate(r)
export const trialNow=r=>r.contour&&trialGate(r.sector,r.contour)
export function armTrial(r){
 const c=r.contour
 if(!c||r.stage!=='map'||r.depth!==7||!trialNow(r)?.open)return false
 c.arm=!c.arm
 return true
}
export function board(r,n){
 const c=r.contour
 if(!c)return true
 if(n.closed)return false
 c.ticket=lineView(r)
 if(n.access==='keys')adjust(r,n.label,{keys:-1})
 if(n.access==='cells')adjust(r,n.label,{cells:-2})
 if(n.reason)note(r,n.label||types[n.kind][0],n.reason)
 return true
}
const jobNames=Object.keys(missions)
export function consequences(s){
 const r=s.run,c=r.contour,n=r.node
 if(!c||s.done==='death')return
 const fail=s.done==='failed',reason=s.mission?.reason
 if(fail)c.fails++
 if(jobNames.includes(s.task)){
  const id=s.task
  const a=c.jobs[id]??={won:0,lost:0}
  a[fail?'lost':'won']++
  const title=missions[id].name
  const changes={
   grid:fail?{grid:-1}:s.mission?.line==='cells'?{cells:1}:{grid:1},
   seal:{spores:fail?1:-1},
   evac:fail?{shelter:-1}:{cells:1,shelter:1},
   echoes:fail?{}:{keys:1,data:1}
  }
  if(id==='evac'&&!fail)r.rescued++
  adjust(r,title,changes[id])
  if(fail)note(r,title,(reason||'Цель упущена')+' · награда потеряна')
 }else if(n.kind==='rescue'){
  adjust(r,fail?'Сигнал бедствия потерян':'Команда спасена',fail?{shelter:-1,spores:1}:{shelter:1,cells:1})
 }else if(n.kind==='station'){
  if(fail)adjust(r,'Незакрытая лаборатория',{grid:-1})
  else if(['destroy','lasers'].includes(s.task))adjust(r,'Развязка лаборатории',{grid:1})
  else if(s.task==='collect')adjust(r,'Вывезены образцы',{spores:-1})
 }
 if(fail){r.last.reason=reason||'Отсек оставлен без защиты';return}
 if(n.branch){
  const [name,,,memo,effect]=forks[r.sector][n.branch]
  adjust(r,name,effect)
  note(r,forks[r.sector].name,name+' · '+memo)
  if(n.branch==='bold')c.bold++
  if(n.branch==='shortcut')c.crossed++
 }
 if(r.support==='raid'&&n.depth===7)adjust(r,'Награда за прорыв',{data:5})
 if(n.trial==='echo'){
  adjust(r,trials.echo.name,{flag:'memory',data:6,charge:100})
  note(r,'Право памяти','Первое точное уклонение в каждом бою оставит копию удара')
 }else if(n.trial){
  adjust(r,trials[n.trial].name,{flag:n.trial,data:5,cells:1})
  if(n.trial==='petals')note(r,'Снят отпечаток','Особый режим последнего стража открыт')
 }
}
export function endStop(r){
 const c=r.contour,n=r.node
 if(!c||!n)return
 if(r.stage==='shop'&&Array.isArray(r.goods))for(const g of r.goods){
  if(!g.gun&&!g.closed&&!g.sold&&g.cost<=r.credits)r.declined[g.id]=Math.min(100,(r.declined[g.id]||0)+1)
 }
 c.track.push({id:n.id,kind:n.kind,task:n.task||'',sector:r.sector,depth:r.depth,
  label:n.label||missions[n.task]?.name||types[n.kind][0],branch:n.branch||'',trial:n.trial||'',
  reason:n.reason||'',failed:r.stage==='failed',credits:r.credits,hp:Math.ceil(r.hp)})
 c.ticket=null;c.arm=false
 r.accounts.earned=Math.max(0,r.credits+r.accounts.spent-funds(r))
 if(r.depth===7){
  r.sent=r.feed=false;r.support=''
  delete r.aid7;delete r.dispatch7
 }
 if(r.depth!==7||r.sector===4)return
 if(r.edition>=7&&(carries(r,'grant')||carries(r,'pilot'))){
  const money=carries(r,'grant'),charge=carries(r,'pilot')&&r.charge<100
  if(money||charge)adjust(r,'Подготовка следующего сектора',{credits:money?2:0,charge:charge?2:0})
 }
 c.flags=c.flags.filter(k=>k!=='filter'&&k!=='lamps')
 if(hasRule(r,'outage'))adjust(r,'Переход между секторами',{grid:-1})
 for(const d of c.deliveries.filter(o=>o.at===r.sector+1)){
  if(d.type==='crew')adjust(r,'Ответ спасателей',{shelter:1,hp:36})
  if(d.type==='coil')adjust(r,'Доставка с платформы',{cells:2,grid:1})
  if(d.type==='crate')adjust(r,'Груз напарника',{parts:4,credits:125})
 }
 c.deliveries=c.deliveries.filter(o=>o.at>r.sector+1)
}
export function progress(r,id=r.contract){
 const c=r.contour
 if(!c)return 0
 return {medic:r.rescued,bridge:signals(r).length,master:Object.keys(r.stats.links).length,
  tuner:r.stats.quick,route:c.bold,abyss:Number(r.stage==='victory'&&r.protocols.length>0)}[id]||0
}
export const fulfilled=r=>!!r.contract&&progress(r)>=duties[r.contract].target
export function grade(r){
 const win=r.stage==='victory'
 return (fulfilled(r)?duties[r.contract].gain:0)+(win?(r.protocols||[]).reduce((sum,id)=>sum+protocols[id].cost,0):0)
}
export function register(save,r,report){
 if(!r.contour)return
 r.accounts.earned=Math.max(0,r.credits+r.accounts.spent-funds(r))
 const m=save.catalog
 const add=(arr,k)=>{if(!arr.includes(k))arr.push(k)}
 if(m){
  for(const id of Object.keys(r.stats.links))add(m.links,id)
  for(const id of r.anomalies)add(m.research,id)
  for(const id of r.contour.flags)add(m.discoveries,id)
  if(fulfilled(r))add(m.done,r.contract)
  if(r.protocols.length){
   m.dives++;if(report.win)m.depths++
   const key=r.protocols.slice().sort().join('+'),old=m.records[key]
   m.records[key]={attempts:(old?.attempts||0)+1,wins:(old?.wins||0)+Number(report.win),best:Math.max(old?.best||0,r.cleared)}
  }
 }
 Object.assign(report,{contract:r.contract,fulfilled:fulfilled(r),progress:progress(r),protocols:r.protocols,
  mode:r.protocols.length?'abyss':r.daily?'daily':'normal',dutyGain:grade(r),contour:r.contour,credits:r.credits,
  accounts:r.accounts,specialty:r.specialty,evolutions:r.evolutions,honing:r.honing})
}
