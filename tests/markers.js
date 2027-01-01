// Rectangles in CSS pixels. A substantial overlap is >15% of the area
// of one rectangle with the mean width and height of this pair.
export function overlaps(moments,standalone=false){
 const report={frames:moments.length,visible:0,touch:0,heavy:0,peak:0,longest:0,move:0,range:[0,0]}
 const past=new Map()
 let span=0
 for(const {n,rows} of moments){
  let peak=0
  for(const a of rows){
   const offset=standalone?0:a.base-a.y,last=past.get(a.id)
   if(n===last?.n+1)report.move=Math.max(report.move,Math.abs(offset-last.offset))
   report.range=[Math.min(report.range[0],offset),Math.max(report.range[1],offset)]
   past.set(a.id,{n,offset})
   for(const b of rows){
    if(a.id>=b.id)continue
    const w=standalone?a.baseW+b.baseW:a.width+b.width,h=standalone?a.baseH+b.baseH:a.height+b.height
    const dx=Math.abs(standalone?a.baseX-b.baseX:a.x-b.x)
    const dy=Math.abs(standalone?a.base-b.base:a.y-b.y)
    peak=Math.max(peak,Math.max(0,1-2*dx/w)*Math.max(0,1-2*dy/h))
   }
  }
  report.visible+=rows.length;report.touch+=Number(peak>0);report.heavy+=Number(peak>.15)
  report.peak=Math.max(report.peak,peak)
  span=peak>.15?span+1:0;report.longest=Math.max(report.longest,span)
 }
 return report
}
export function sumFrames(list){
 const out={frames:0,visible:0,touch:0,heavy:0,peak:0,longest:0,move:0,range:[0,0]}
 for(const r of list){
  for(const k of ['frames','visible','touch','heavy'])out[k]+=r[k]
  for(const k of ['peak','longest','move'])out[k]=Math.max(out[k],r[k])
  out.range=[Math.min(out.range[0],r.range[0]),Math.max(out.range[1],r.range[1])]
 }
 const round=n=>+n.toFixed(3)
 return {...out,peak:round(out.peak),range:out.range.map(round),move:round(out.move)}
}
