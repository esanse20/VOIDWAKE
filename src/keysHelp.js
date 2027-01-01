// Titles still work for ordinary pointer hover. Keyboard focus receives
// an anchored equivalent. Long card hints use the same popup on both paths.
export function tips(root,main){
 const box=document.createElement('aside')
 box.id='focusHelp';box.hidden=true;box.setAttribute('role','tooltip')
 root.appendChild(box)
 let anchor,timeout
 function hide(){
  clearTimeout(timeout)
  if(anchor?.getAttribute('aria-describedby')===box.id)anchor.removeAttribute('aria-describedby')
  anchor=null;box.hidden=true
 }
 function show(el,keyboard){
  if(el===anchor)return
  hide()
  if(!el)return
  const text=el.dataset.tip||el.title
  if(!text)return
  anchor=el
  timeout=setTimeout(()=>{
   if(!el.isConnected||anchor!==el)return hide()
   const b=el.getBoundingClientRect(),r=root.getBoundingClientRect(),m=r.width/1440
   if(!b.width)return hide()
   const top=(b.top-r.y)/m,bottom=(b.bottom-r.y)/m,x=(b.x-r.x)/m,x2=x+b.width/m
   box.textContent=text;box.hidden=false
   const onCard=el.classList.contains('lootCard')
   box.classList.toggle('forCard',onCard)
   const w=box.offsetWidth,h=box.offsetHeight
   let left=(x+x2-w)/2,y=top-h-12
   if(onCard&&y>=10)left=x<600?55:1420-w
   if(y<12)y=bottom+12
   if(y+h>790){
    left=x2+w+16<1430?x2+12:x-12-w
    y=(top+bottom-h)/2
   }
   box.style.left=Math.max(14,Math.min(1426-w,left))+'px'
   box.style.top=Math.max(14,Math.min(796-h,y))+'px'
   if(!el.hasAttribute('aria-describedby'))el.setAttribute('aria-describedby',box.id)
  },keyboard?170:560)
 }
 main.addEventListener('focusin',e=>show(e.target.matches(':focus-visible')?e.target.closest('[title],[data-tip]'):null,true))
 main.addEventListener('pointerover',e=>show(e.target.closest('[data-tip]'),false))
 main.addEventListener('pointerleave',hide)
 main.addEventListener('pointerdown',hide)
 main.addEventListener('focusout',hide)
 main.addEventListener('scroll',hide,true)
 window.addEventListener('resize',hide)
 window.addEventListener('blur',hide)
 return hide
}
