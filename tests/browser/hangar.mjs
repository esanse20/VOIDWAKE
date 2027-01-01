import {js,send,close,shot,wait,go,size} from './chrome.mjs'
const check=(v,name)=>{if(!v)throw Error(name);console.log('PASS',name)}
const act=a=>js(`document.querySelector('[data-a="${a}"]:not(:disabled)').click()`)
const tap=async code=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code,key:code.replace('Key','')})}
const snap=async name=>{await wait(250);await shot(name+'.png')}
try{
 await go('?qa');await size(1920,1080)
 await tap('Enter');check(await js('qa.g.page==="new"'),'enter opens selection')
 await tap('ArrowDown');check(await js('qa.g.c.role==="sniper"'),'arrow selects sniper')
 await tap('ArrowUp');await js('document.querySelector("#seed").focus()');await send('Input.insertText',{text:'ПУЛЬС-07'})
 await tap('Enter');check(await js('qa.g.page==="map"&&qa.g.r.seed==="ПУЛЬС-07"'),'seed enter')
 await tap('ArrowDown');await tap('Enter');check(await js('qa.g.page==="battle"'),'keyboard starts node')
 await wait(640);await tap('Escape');await tap('Enter');check(await js('qa.g.page==="battle"'),'pause enter')
 await tap('Escape');await act('leave');await snap('resume')
 await act('hangar');await act('lab')
 for(const role of ['vanguard','sniper','engineer','conduit','ghost','titan','cryo','marrow','diver','beacon']){
  await act('role:'+role);await snap(role)
  if(role==='vanguard'){for(let i=0;i<4;i++)await act('turn:1');await snap('rear')}
 }
 await act('role:vanguard');await act('gun');await act('chooseGun:plasma')
 check(await js('qa.g.c.weapon==="plasma"'),'lab can use locked plasma')
 await tap('Escape')
 if(await js('qa.g.page==="home"'))await act('hangar')
 await act('new')
 check(await js('qa.g.c.weapon==="blade"'),'private lab selection cannot bypass unlocks')
 const errors=[]
 for(const [w,h] of [[1024,768],[1280,720],[1440,900],[2280,980],[3440,1440]]){
  await size(w,h);await wait(90)
  const issue=await js(`(async()=>{
   const {g,render}=qa,{html}=await import('./src/ui.js'),root=document.querySelector('main'),over=[]
   const {roles,weapons}=await import('./data/gear.js')
   for(const page of ['home','settings','hangar','lab','new','paints']){
    g.page=page
    const cases=page==='home'||page==='settings'?1:roles.length*weapons.length
    for(let i=0;i<cases;i++){
      const c=g.c
      c.role=roles[i%roles.length].id;c.weapon=weapons[i%weapons.length].id;c.paint=['base','bold','foil','interlock','tempo','return'][Math.floor(i/weapons.length)%6]
      root.innerHTML=html(g)
      const foot=root.querySelector('footer')?.getBoundingClientRect()
      const box=n=>n.getBoundingClientRect()
      const d=root.querySelector('.roleInfo')
      if(d&&box(d).bottom+1>foot.top)over.push([page,c.role,c.weapon,'info'])
      if(foot){
       const left=box(root.querySelector('footer>.row')),right=box(root.querySelector('footer>.row+.row'))
       if(left.right>right.left)over.push([page,c.role,c.weapon,'footer'])
      }
      for(const x of root.querySelectorAll('button,.assist,.keys,.setting,.roleInfo,.roleRail,header,footer,.beacon,.turn,.range,.brief')){
       const a=box(x)
       if(a.left<-.5||a.right>innerWidth+.5||a.top<-.5||a.bottom>innerHeight+.5||x.scrollWidth>x.clientWidth+4||x.scrollHeight>x.clientHeight+6)over.push([page,c.weapon,x.className,x.innerText.slice(0,20)])
      }
    }
   }
   g.page='new';g.c.role='vanguard';g.c.weapon='blade';render()
   return over
  })()`)
  console.log(w,h,issue.length,issue.slice(0,2));if(issue.length)errors.push([w,h,issue[0]])
  if(w===1024||w===2280)await snap('ratio'+w)
 }
 check(!errors.length,'2210 layouts clear of viewport and footer')
}finally{await close()}
