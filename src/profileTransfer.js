// A file has to describe one coherent expedition, even if individual
// entries type-check. No slot is touched until the separate confirmation.
import {parse} from './save.js'
import {balance} from '../data/world.js'
import {bosses} from '../data/beasts.js'
const width=balance.columns,limit=width*bosses.length
function expect(ok){
 if(!ok)throw Error('Сведения о пройденном пути расходятся с итогами экспедиции.')
}
function checkTrack(r,active){
 if(!r?.contour)return // legacy voyages have no station ledger
 const a=r.contour.track
 expect(r.cleared===a.length)
 expect(a.every((q,i)=>q.sector*width+q.depth===i))
 expect(r.sector===Math.min(bosses.length-1,Math.floor(r.cleared/width)))
 if(active){
  expect(r.cleared===r.sector*width+r.depth)
  expect(r.path.every((id,i)=>a[r.sector*width+i]?.id===id))
  // Defeating a guardian increments the counter before picking its card.
  const unclaimed=r.stage==='reward'&&r.depth===width-1
  expect(r.bosses===Math.floor(r.cleared/width)+Number(unclaimed))
 }else{
  expect(r.win===(r.cleared===limit))
  expect(r.bosses===Math.floor(r.cleared/width))
 }
}
export function unpackProfile(raw){
 const v=parse(raw),source=JSON.parse(raw).version,older=source<v.version
 checkTrack(v.run,true)
 for(const q of v.history)checkTrack(q,false)
 checkTrack(v.best,false)
 const m=v.catalog,records=Object.values(m.records)
 expect(m.dives===records.reduce((n,x)=>n+x.attempts,0))
 expect(m.depths===records.reduce((n,x)=>n+x.wins,0))
 const oldRoute=!!v.run&&(older||v.run.legacyRoute===true)
 if(oldRoute)v.run=null
 return {v,older,source,oldRoute}
}
