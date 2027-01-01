// Транспортная корзина подъёмника. Передняя пара захватов внизу,
// верхняя разведена для снятия скафандра. Художественная сцена ангара.
import * as T from '../vendor/three.module.min.js'
import {kit,light} from './deckKit.js'
import {disc} from './scenery.js'
const {sin,cos,PI}=Math,tau=2*PI
const graphite=0x17252f,dark=0x0d1822,steel=0x374957,iron=0x22343e,edge=0x66757c
const rubber=0x0b1218,brass=0xb8693e,copper=0x754533
const pilot=light(0x9de7ef),warm=light(0xff9f59)

function bench(group){
 const k=kit(group)
 k.stem(dark,0,0,-1.7,-.12,1.04,1.27,32)
 k.stem(steel,0,0,-.24,-.151,1.31,1.36,48)
 k.stem(rubber,0,0,-.15,-.06,1.36,1.36,48)
 k.stem(iron,0,0,-.061,-.018,1.38,1.34,48)
 k.stem(graphite,0,0,-.02,0,1.31,1.30,48)
 k.stem(steel,0,0,-.003,.003,1.07,1.063,48)
 k.stem(iron,0,0,.003,.008,.94,.932,48)
 k.loop(dark,0,.009,0,.912,.023)
 for(let i=0;i<24;i++){
   const a=tau*i/24,x=sin(a),z=cos(a),stripe=i%3===0
   const pad=(c,r,y,w,h,d)=>k.box(c,x*r,y,z*r,w,h,d,a)
   pad(i%2?steel:graphite,1.195,.001,.301,.02,.225)
   pad(stripe?copper:dark,1.199,.014,.195,.008,.096)
   pad(stripe?warm:edge,1.21,.021,stripe?.126:.043,.006,.02)
   pad(i%3?iron:brass,1.337,-.105,.206,.078,.073)
   pad(i%3?rubber:dark,1.38,-.105,.168,.044,.017)
   if(stripe)pad(pilot,1.392,-.105,.114,.019,.011)
   for(let j=0;j<4;j++)k.loop(j?dark:edge,0,.007,0,1.047,j?.038:.084,a+j*.065,.012)
 }
 for(const i of [-1,1])for(const j of [-1,1]){
   const x=i*.49,z=j*.467
   k.box(steel,x,.012,z,.285,.011,.16)
   for(let n=0;n<6;n++)k.box(dark,x+(n-2.5)*.043,.021,z,.018,.01,.134)
 }
 k.finish()
 for(const m of group.children)m.receiveShadow=true
}

function cradle(group){
 const k=kit(group)
 k.box(dark,0,-.44,-2,15,.34,9)
 for(const i of [-1,1]){
   for(let a=0;a<6;a++){
     const x=i*(1.9+a*.56)
     k.box(iron,x,-.24,-.4,.51,.053,6.6)
     for(let q=0;q<7;q++)k.box(rubber,x,-.209,(q-3)*.74,.26,.015,.075)
   }
   for(let j=0;j<4;j++){
     const x=i*(1.95+j*.85)
     k.box(iron,x,1.6,-2.36,.71,5,.79)
     k.box(graphite,x,1.6,-1.93,.511,4.3,.16)
     for(let l=0;l<3;l++)k.box(j%2?steel:dark,x,1.5*l,-1.815,.4,1.35,.14)
     k.rod(steel,[x-i*.25,-.2,-1.65],[x-i*.25,4,-1.65],.073)
     for(let a=0;a<3;a++)k.box(iron,x-i*.18,.55+1.41*a,-1.653,.28,.119,.23)
   }
   // Lift struts have offset piston rods, bearings and return hoses.
   const point=(x,y,z)=>[x*i,y,z]
   const brace=(c,a,b,w,r=w,n=8)=>k.rod(c,point(...a),point(...b),w,r,n)
   const pad=(c,x,y,z,w,h,d)=>k.box(c,x*i,y,z,w,h,d)
   pad(steel,1.58,1.5,-1.51,.192,5,.24)
   pad(rubber,1.54,1.5,-1.36,.116,5,.075)
   for(let a=0;a<15;a++)pad(graphite,1.54,-.27+a*.24,-1.295,.105,.17,.078)
   for(const [y,s] of [[.135,1],[2.67,-1]]){
     pad(iron,1.62,y,-1.21,.66,.45,.31)
     pad(steel,1.55,y,-1.011,.471,.325,.141)
     pad(brass,1.55,y,-.934,.302,.084,.026)
     brace(iron,[1.36,y,-1.27],[1.04,y+s*.23,-1],.13,.098)
     brace(steel,[1.35,y,-1.09],[1.35,y,-.852],.175,.123,12)
     brace(rubber,[1.35,y,-.854],[1.35,y,-.813],.084,.07,12)
     brace(copper,[1.35,y,-.812],[1.35,y,-.779],.048)
   }
   // Fixed rear jaw, side illumination and top clamp.
   pad(dark,1.19,1.38,-1.42,.24,1.99,.26)
   pad(steel,1.19,1.54,-1.24,.148,1.63,.127)
   pad(graphite,1.19,1.54,-1.163,.095,1.56,.04)
   pad(pilot,1.19,1.56,-1.139,.043,1.42,.012)
   for(let j=0;j<3;j++)pad(dark,1.19,1.11+j*.43,-1.116,.116,.048,.045)
   brace(dark,[1.876,.23,-.83],[1.876,1.88,-.83],.163)
   brace(steel,[1.876,.74,-.83],[1.876,1.12,-.83],.177)
   brace(edge,[1.876,1.89,-.83],[1.876,4,-.83],.081)
   for(let a=0;a<3;a++){
     let u=.084*a
     k.path(a===1?copper:rubber,[[1.53+u,3.8,-1],[1.42+u,2.84,-.66],[1.41+u,2.47-u,-.57],[1.54+u,2.05-u,-.51],[1.55+u,1.83,-.5],[1.59+u,1.46,-.57],[1.73+u,1.18,-.71]].map(v=>point(...v)),a===1?.021:.045,8)
   }
   for(let j=0;j<4;j++)pad(j===2?warm:edge,1.53+j*.06,1.86,-.428,.032,.024,.025)
   for(let j=0;j<3;j++){
     pad(graphite,1.82,.38+j*.077,.051,.56,.054,.4)
     pad(i===1?brass:edge,1.63,.39+j*.077,.263,.121,.043,.033)
   }
   pad(iron,1.684,.815,.117,.259,.488,.33)
   pad(dark,1.684,.742,.299,.182,.194,.053)
   pad(warm,1.684,.79,.331,.122,.043,.014)
   brace(steel,[1.67,.04,.16],[1.67,1.11,.16],.101,.118)
 }
 // Rear pressure bulkhead deliberately seen through cold haze.
 for(let i=-5;i<=5;i++){
   k.box(i%2?graphite:dark,i*.65,1.2,-5,.628,6,.47)
   k.box(iron,i*.65,1.2,-4.664,.469,6,.22)
   if(i%2)for(let j=0;j<15;j++)k.box(graphite,i*.65,-1+j*.31,-4.51,.405,.064,.109)
 }
 for(const side of [-1,1]){
    for(let n=0;n<3;n++){
      const d=1.14+n*.15
      k.path(n===2?copper:rubber,[[side*d,3.8,-3],[side*d,2.4,-3],[side*(d+.1),2,-3.3],[side*(d+.13),1.1,-3.4],[side*(d+.09),.4,-3.2],[side*d,-.1,-2.61]],.065,8)
    }
    for(let n=0;n<14;n++){
      const x=side*1.04
      k.box(n%3?steel:edge,x,3.24-.24*n,-3.42,n%3?.06:.115,.018,.052)
    }
    k.box(iron,side*.848,.257,-3.36,.91,.49,.28)
    for(let n=0;n<4;n++)k.box(n===0?warm:edge,side*(.91+n*.109),.31,-3.206,.062,.032,.019)
 }
 k.box(dark,0,3,-2,3.7,.24,1.3)
 k.box(iron,0,2.84,-1.58,2.4,.22,.21)
 for(let j=-1;j<2;j++)k.box(pilot,j*.53,2.761,-1.462,.448,.025,.032)
 k.finish()
}

function halo(parent,x,y,z,w,h,color,alpha){
 const ray=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({fog:false,map:disc(true),color,transparent:true,opacity:alpha,depthWrite:false,blending:T.AdditiveBlending}))
 ray.position.set(x,y,z);parent.add(ray)
 return ray
}

export function* cradleSteps(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.1,80)
 scene.background=new T.Color(0x09131a)
 scene.fog=new T.Fog(0x19303d,8.21,17.1)
 const floor=new T.Group(),rack=new T.Group()
 floor.name='Кольцевая опора';rack.name='Подвес скафандра'
 scene.add(floor,rack);bench(floor)
 yield
 cradle(rack)
 const shade=new T.Mesh(new T.PlaneGeometry(1.82,1.33),new T.MeshBasicMaterial({color:0x03080b,transparent:true,opacity:.76,map:disc(),depthWrite:false}))
 shade.rotation.x=-PI/2;shade.position.y=.024;scene.add(shade)
 const glass=halo(rack,0,1.51,-2.77,7.8,5.8,0x538097,.43)
 for(const i of [-1,1])halo(rack,1.19*i,1.54,-1.087,.69,3.26,0x5cedff,.42)
 const key=new T.DirectionalLight(0xffecd4,2.47),rim=new T.DirectionalLight(0x96edff,3.78)
 const ambient=new T.HemisphereLight(0xddf5ff,0x66544a,1.13),fill=new T.DirectionalLight(0xbeddec,.81)
 const lamp=new T.PointLight(0xff9060,8.1,5.6)
 key.target.position.y=.75;key.position.set(-2.2,4.77,2.3);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-2.2,right:2.2,bottom:-2.2,top:2.2,near:.25,far:10})
 key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.007;key.shadow.bias=-.00034
 rim.position.set(-1.35,3.1,-3.96);lamp.position.set(1.97,1.86,-.62);fill.position.set(1.72,.24,3.93)
 scene.add(key,key.target,rim,lamp,fill,ambient)
 return {scene,camera,shade,glass,key,lamp,rim,floor,rack}
}
export function mountCradle(steps=cradleSteps()){
 let row=steps.next()
 while(!row.done)row=steps.next()
 return row.value
}
