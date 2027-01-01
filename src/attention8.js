import {roles} from '../data/gear.js'
import {canLearn} from './academy.js'
import {labCost} from './components.js'
import {pages} from './receipts7.js'

// Stable keys rather than counters. A new item still lights a previously visited tab.
// Build from the checkpoint, never from speculative events in the room clone.
export function validRead(a){
 return a===undefined||Array.isArray(a)&&a.length<=512&&new Set(a).size===a.length&&a.every(k=>typeof k==='string'&&/^[a-z0-9_-]+:[a-z0-9_.:-]{1,70}$/i.test(k))
}
export function sources(v){
 const a={academy:[],hangar:[],merits:[],fieldbook:[],ledger:[],history:[]}
 for(let i=0;i<4;i++)a['tab:'+i]=[]
 const read=new Set(v.read8||[])
 function add(dest,key){if(!read.has(key))a[dest].push(key)}
 if(!v.run)for(const n of canLearn(v))add('academy','school:'+n.id)
 for(const q of roles)if(!v.roles.includes(q.id)&&labCost(q.id)<=v.data)add('hangar','role:'+q.id)
 for(const key of v.feats)add('merits','feat:'+key)
 for(const key of v.lessons8?.seen||[])add('fieldbook','learn:'+key)
 for(const key of v.codex)if(pages.has(key))add('tab:'+(key[0]==='f'?0:key[0]==='m'?1:3),'entry:'+key)
 for(const m of v.medals)add('tab:2','medal:'+m)
 if(v.run?.dutyPaid8)add('ledger','paid:'+(v.total+1))
 const last=v.history[0]
 if(last?.dutyPaid8||last?.dutyNext8)add('history','paid:'+v.total)
 return a
}
export function acknowledge(v,keys){
 if(!keys?.length)return false
 const read=new Set(v.read8||[])
 const before=read.size
 for(const key of keys)if(validRead([key]))read.add(key)
 if(read.size===before)return false
 v.read8=[...read].slice(-512)
 return true
}
function mark(main,k,hint){
 const el=main.querySelector('[data-a="'+k+'"]:not(:disabled)')
 if(!el)return
 el.dataset.notice=hint
 const label=el.getAttribute('aria-label')||el.textContent
 el.setAttribute('aria-label',label+'. '+hint)
 el.title=el.title?el.title+' · '+hint:hint
}
export function dispatchAlerts(g,main,store){
 const {v,c,page}=g
 if(g.testing||g.conflict||!['home','hangar','new','codex','merits','armory','report','archive','map','pause','academy','ledger','history'].includes(page))return
 const a=sources(v)
 const seen=page==='codex'?a['tab:'+c.tab]:page==='report'?a.history:page==='new'?a.hangar:a[page]
 if(acknowledge(v,seen))store()
 const hints={academy:'Хватает данных на улучшение',hangar:'Можно открыть костюм',merits:'Новый допуск',fieldbook:'Новые карточки обучения',ledger:'Кредиты за контракт поступили',history:'Получена награда контракта'}
 for(const [k,hint]of Object.entries(hints))if(a[k].length)mark(main,k,hint)
 if(a.merits.length&&!a.hangar.length)mark(main,'hangar','Получен новый допуск')
 for(let j=0;j<4;j++)if(a['tab:'+j].length){
  if(page==='home')mark(main,'codex','Появились записи в кодексе')
  if(c.tab!==j)mark(main,'tab:'+j,'Новые записи')
 }
}
