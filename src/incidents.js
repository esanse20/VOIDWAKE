import {cap,ranges,shelters,circuitLabels,hasFlag} from '../data/expedition.js'
import {adjust,note} from './contour.js'
export const sendLabels={
 crew:'В следующем секторе откроется убежище. Лечение до 36 ОЗ',
 coil:'В следующем секторе +2 ячейки и сеть +1',
 crate:'В следующем секторе +4 детали и +125 кр.'
}
const marks={lens:'Доступ к испытанию Матери',print:'До 2 заказов в каждом обменнике',seam:'Испытание у ядра',sender:'Доступ к служебным сейфам'}
export function projectEffect(r,z,offer={}){
 if(!r.contour||!z)return null
 const c=r.contour,labels=[],delta={}
 let enough=true
 for(const key of Object.keys(ranges)){
  if(!z[key])continue
  if(['keys','cells'].includes(key)&&z[key]+c[key]<0)enough=false
  const x=cap(key==='shelter'?z[key]:z[key]+c[key],key)
  const amount=x-c[key]
  if(amount){
   delta[key]=key==='shelter'?x:amount
   labels.push(circuitLabels[key]+' '+(key==='shelter'?shelters[1+x]:(amount>0?'+':'−')+Math.abs(amount)))
  }
 }
 if(z.flag&&!hasFlag(r,z.flag)){
  delta.flag=z.flag;delta.memo=marks[z.flag]
  labels.push(delta.memo)
 }
 if(z.ship&&r.sector<4){
  delta.ship=z.ship;labels.push(sendLabels[z.ship])
 }
 // A fully redundant station change gives useful salvage. It is quoted
 // to the player before the decision, just like a full medical kit.
 if(!labels.length&&enough&&!Object.keys(offer).some(k=>k!=='flow'&&offer[k]>0)){delta.parts=2;labels.push('Контур заполнен · взамен +2 дет.')}
 return {delta,labels,enough}
}
export function eventEffect(r,e,label,o){
 if(!r.contour)return
 const x=o.flow
 if(x)adjust(r,e.name,x.delta)
 const pay=[]
 for(const [k,u] of [['credits','кр.'],['parts','дет.'],['hp','зд.'],['research','дан.'],['charge','рез.']]){
  if(o[k])pay.push((o[k]>0?'+':'')+Math.round(o[k])+' '+u)
 }
 if(o.ambush)pay.push('засада в следующем бою')
 if(x?.delta.ship)pay.push(sendLabels[x.delta.ship])
 note(r,e.name,label+(pay.length?' · '+pay.join(', '):''))
}
