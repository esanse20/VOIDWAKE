// Shared fixture: pause only the automatic frame loop, render each screen on request.
export async function mount(){
 const req=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>f.name==='frame'?0:req(f)
 await new Promise(resolve=>req(()=>req(resolve)))
 const {g,stage,go,command,tick,transition}=qa
 const {showcase}=await import('./src/showcase.js')
 const {allMobs,refresh}=await import('./src/ui.js')
 const {roles,weapons,modules}=await import('./data/gear.js')
 const {start,enter,advance,options}=await import('./src/run.js')
 const {encounter}=await import('./src/sim.js')
 const {pilot}=await import('./tests/pilot.js')
 const {stash}=await import('./src/salvage.js')
 const keep=structuredClone(g.v),controls=structuredClone(g.c)
 window.captureFrame=async name=>{
   g.v=structuredClone(keep)
   Object.assign(g.c,structuredClone(controls))
   const {c,v}=g
   const cfg=v.settings
   Object.assign(cfg,{quality:1,shake:0,particles:2})
   g.muted=true
   go('home')
   const [key,ix]=name.split('-'),a=+ix||0,seed='ВЕГА-1'
   let draw=()=>{},n=0
   function pose(mob){
     const subj={...c,mob:mob?.id,paint:v.paint,mods:g.page==='lab'?c.mods:[]}
     draw=()=>showcase(stage,subj,1/60,.7,cfg)
   }
   function roster(){
     v.roles=roles.map(q=>q.id)
     v.weapons=weapons.map(q=>q.id)
     v.codex=[...modules.map(q=>'m'+q.id),...allMobs.map(q=>'f'+q.id)]
   }
   if(key==='suit'||key==='lab'){
     roster()
     Object.assign(c,{role:roles[a].id,weapon:roles[a].weapon,seed})
     if(key==='lab')Object.assign(c,{mods:['wing','drone','plate','halo','battery','prism','twin','mine','frost','coil','link']})
     go(key==='suit'?'new':'lab');pose()
   }
   if(key==='mob'||key==='collection'||key==='seals'||key==='records'){
     roster();c.mob=a;c.tab=key==='collection'?1:key==='seals'?2:key==='records'?3:0
     if(key==='seals')v.medals=[0,2,4,5,8,9]
     go('codex')
     if(!c.tab){pose(allMobs[a]);document.querySelector('.creatures .pick')?.scrollIntoView({block:'nearest'})}
   }
   if(key==='gun'){
     roster();c.range=true;c.weapon=weapons[a].id;go('armory')
   }
   if(key==='settings'||key==='scout'||key==='research'){
    command(key)
    if(key==='scout'&&a)command('region:'+a)
   }
   if(key==='walk'){
    g.explored=Array.from({length:5},(_,sector)=>({sector,count:42+sector,seen:25+sector,secret:sector%4,records:sector%2}))
    go('walkEnd')
   }
   if(['map','reward','journal','links','death','risk'].includes(key)){
     Object.assign(c,{role:'sniper',weapon:'rifle',seed})
     go('new');command('start')
     command(Array.from(document.querySelectorAll('.node.active button')).find(e=>e.title==='Зачистка').dataset.a)
     if(key!=='map')command('risk')
     if(key!=='map'&&key!=='risk'){
       command('enter');let s=g.sim
       if(key==='death'){
        const {loseFight}=await import('./tests/firstContact7.js')
        loseFight(s)
       }else for(;n<12000&&!s.done;n++)tick(s,pilot(s))
       transition()
       if(g.page!==(key==='death'?'report':'reward'))throw Error(g.page)
       if(key==='links'||key==='journal'){
         const r=g.r
         for(const id of ['coil','anchor','phase','needle','scope','twin','pulse','mirror','lava','fire','fang','claw','link','shatter','wake','frost','void'])stash(r,id)
         command('journal');if(key==='links')command('kit:links')
       }
     }
   }
   if(key==='forge'||key==='shop'){
     for(let j=0;j<200;j++){
       const r=start('ЦЕХ-'+j)
       for(let m=0;m<3;m++){enter(r,options(r).at(-1).id);advance(r)}
       const visit=options(r).find(n=>n.kind==='shop')
       if(!visit)continue
       Object.assign(r,{mods:['frost','drone','claw','twin'],credits:489,parts:6})
       const other=structuredClone(r);enter(other,visit.id)
       if(other.goods.some(g=>g.id==='shatter'))continue
       v.run=r;go('map')
       command('journal');command('kit:links');command('pin:glass');command('back')
       command('node:'+visit.id);command('enter')
       const s=g.sim
       for(;n<9000&&!s.done;n++)tick(s,pilot(s))
       if(s.done!=='terminal')throw Error('Missing shop')
       transition();if(key==='forge')command('forge');break
     }
   }
   if(['boss','battle','res','pause','plan','alarm','salvo','fall'].includes(key)){
      const boss=['boss','alarm','fall'].includes(key),i=boss||key==='battle'?a:0,role=roles[key==='res'||key==='salvo'?a:key==='battle'?4:0]
      const r=start('ПОЛЮС-'+i,role.id,role.weapon)
      const kind=boss?'boss':key==='battle'?'elite':'battle'
      Object.assign(r,{stage:'battle',sector:i,depth:boss?7:3,node:{kind,id:boss?'7-0':'3-2',depth:boss?7:3,task:boss?'boss':'clear'}})
      // Make the expedition counter on the pause card agree with the
      // sector-local floor shown in the map for the same synthetic visit.
      if(key==='pause'||key==='plan')r.cleared=i*8+r.depth
      if(key!=='salvo')r.mods=['edge','plate','prism','twin','frost','drone','mine','coil','link','phase','heart','scope'].filter(id=>modules.some(m=>m.id===id))
      if(key==='res')r.charge=100
      const s=encounter(r,()=>{})
      g.sim=s;g.testing=false;go('battle')
      const target=+name.split('-')[2]||(key==='salvo'?120:key==='res'?81:key==='boss'?93:188)
      const paint=()=>{stage.draw(s,1/60,cfg);refresh(g,stage)}
      for(;n<(key==='alarm'||key==='fall'?7200:target)&&!s.done;n++){
         const input=pilot(s)
         if(key==='res')input.res=n===72
         tick(s,input)
         if((key==='alarm'&&n>170&&s.warns.some(w=>w.time>.24))||(key==='fall'&&s.complete)){n++;break}
      }
      if(key==='fall')for(let j=0;j<13&&!s.done;j++,n++)tick(s,{})
      draw=paint
      if(key==='pause'||key==='plan'){paint();go(key==='pause'?'pause':'survey',true);draw=()=>{}}
   }
   await document.fonts.ready
   await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))
   for(let j=0;j<7;j++)draw()
   await new Promise(ok=>setTimeout(ok,255))
   draw()
   if(document.querySelector('[data-volatile]'))throw Error('Save validation failed in '+name)
   const s=g.sim,p=s?.p,r=g.r
   for(const a of document.getAnimations())if(Number.isFinite(a.effect?.getTiming().iterations)){a.finish()}
   return {name,page:g.page,seed:r?.seed||g.result?.seed||c.seed,role:r?.role||g.result?.role||c.role,weapon:r?.weapon||c.weapon,mob:key==='mob'?allMobs[a].id:undefined,n,x:p?.x,z:p?.z,hp:p?.hp,t:s?.t,level:s?.world?.id,enemies:s?.enemies.map(e=>e.type),phase:s?.enemies.find(e=>e.boss)?.phase,warns:s?.warns.length,res:p?.res,kills:s?.kills,fx:s?.effects?.length,calls:stage.gl.info.render.calls,tris:stage.gl.info.render.triangles}
 }
 return true
}
