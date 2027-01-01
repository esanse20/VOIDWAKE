// Viewport policy. It never changes window coordinates, input, camera or simulation.
// Drop one step only after a cluster of missed refreshes, never on a single stall.
// Keep that step for the room to avoid oscillation when the GPU is near the limit.
export class RenderScale{
 constructor(q,width,dpr,scale=0){
  this.base=Math.min(4096/width, (scale||1)*Math.min(dpr,[.8,1.24,2,2.5][q],[1024,1800,2880,3840][q]/width))
  this.width=width
  this.steps=!scale&&q===2?[2480,2160].filter(w=>w<this.base*width*.97):[]
  this.reset()
 }
 reset(){
  this.time=0
  this.debt=0
  this.fast=0
  this.step=0
  this.ratio=this.base
 }
 sample(dt){
  if(this.locked||!this.steps.length||this.step===this.steps.length||!(dt>0))return false
  this.time+=Math.min(.083,dt)
  if(dt<.022)this.fast++
  if(this.time<.72)return false
  // A browser locked to 30 Hz gains nothing from shrinking at a steady 33 ms.
  if(dt>.026&&(this.fast>=6||dt>.046))this.debt+=dt>.047?1.5:1
  else this.debt=Math.max(0,this.debt-dt*7)
  if(this.debt<5)return false
  this.debt=0;this.time=0
  this.ratio=this.steps[this.step++]/this.width
  return true
 }
}
