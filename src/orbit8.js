import * as T from '../vendor/three.module.min.js'
import {supply,sample9} from './alloy9.js'

// Alloy armour on a sealed octagonal pressure hull. Flat faces keep the
// chamfer visible in a grazing light. Shade the underside towards the spine.
const {sin,cos,PI}=Math,tau=PI*2
function capsule(){
 const points=[],tints=[],tex=[]
 const rim=[[.38,.5],[-.38,.5],[-.5,.38],[-.5,-.38],[-.38,-.5],[.38,-.5],[.5,-.38],[.5,.38]]
 const layers=[[.86,-.5,.46],[1,-.38,.72],[1,.38,.9],[.86,.5,1]]
 const at=(k,i)=>{
  const [scale,h,v]=layers[k],[x,y]=rim[i%8]
  return [x*scale,y*scale,h,v]
 }
 const face=(a,b,c,cap=false)=>{
  for(const [x,y,z,tint]of [a,b,c]){
   points.push(x,y,z);tints.push(tint,tint,tint)
   tex.push(.5+(cap?x:x-y),.5+(cap?y:z))
  }
 }
 for(let i=0;i<8;i++){
  for(let k=0;k<3;k++){
   const a=at(k,i),b=at(k,i+1),c=at(k+1,i+1),d=at(k+1,i)
   face(a,b,c);face(a,c,d)
  }
  face(at(3,i),at(3,i+1),[0,0,.5,1],true)
  face(at(0,i+1),at(0,i),[0,0,-.5,.46],true)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.computeVertexNormals()
 return g
}
function cladding(shader){
 supply(shader)
 shader.vertexShader='varying vec2 vHull9;\n'+shader.vertexShader
  .replace('#include <uv_vertex>',`#include <uv_vertex>
    // The local texture follows the bay through the complete revolution.
    vHull9=uv+.133*fract(instanceMatrix[3].xy*4.73);`)
 shader.fragmentShader=sample9+'\nvarying vec2 vHull9;\n'+shader.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
    vec4 plates=plate9(vHull9,vec2(.5,.75));
    float patch9=smoothstep(.57,.86,plates.a);
    float steel9=1.-smoothstep(.205,.48,plates.a);
    diffuseColor.rgb*=clamp(plates.b*1.6,.21,1.66);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.445,.145,.045),.61*patch9);
    diffuseColor.rgb+=vec3(.129,.166,.197)*steel9;`)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=.3+.3*(1.-plates.b)-steel9*.093;`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal+vec3((plates.rg-.502)*.43,0.));`)
  .replace('#include <opaque_fragment>',`
    vec3 n9=normalize(vViewPosition);
    float edge9=1.-clamp(dot(normal,n9),0.,1.);
    vec3 probe9=reflect(-n9,normal);
    float arc9=smoothstep(.38,.93,probe9.y+probe9.x*.33);
    outgoingLight+=vec3(.081,.166,.191)*(arc9*.54+edge9*edge9*.86)*plates.b;
    #include <opaque_fragment>`)
}
let display
export function makeStation(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,100)
 const drum=new T.Group(),hub=new T.Group()
 scene.add(hub);hub.add(drum)
 let seed=2178
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const dark=0x121f2b,gunmetal=0x3c5261,steel=0x7d9196,bronze=0xad5a33,foil=0xe19145
 const porcelain=0xb3bfc1,ivory=0xc7c5ad,pane=0x07121a,blue=0x245674
 const mint=0x8df5ff,warm=0xffc478
 const bayRows=[],trayRows=[],shaftRows=[],guideRows=[],lampRows=[]
 const matrix=new T.Object3D()
 // Mount in the local radial/tangential/axial frame of a wheel spoke.
 function mount(rows,c,a,r,y,z,w,h,d,angle=0,tilt=0){
  matrix.position.set(cos(a)*r-sin(a)*y,sin(a)*r+cos(a)*y,z)
  matrix.rotation.set(0,tilt,a+angle,'ZYX')
  matrix.scale.set(w,h,d);matrix.updateMatrix()
  rows.push([matrix.matrix.clone(),new T.Color(c)])
 }
 const bay=(...args)=>mount(bayRows,...args)
 const tray=(...args)=>mount(trayRows,...args)
 const shaft=(...args)=>mount(shaftRows,...args)
 const rod=(...args)=>mount(guideRows,...args)
 const lit=(...args)=>mount(lampRows,...args)

 // Continuous ribbed conduits follow the true radius of the station. The
 // broad thermal shields sit above them, leaving gaps for radiator ribs.
 for(const [r,t,z,c]of [[9.43,.47,.03,dark],[8.93,.11,.4,bronze],[9.18,.08,.54,steel],
   [10.26,.105,.214,gunmetal],[10.49,.051,.37,bronze],[8.39,.058,.17,steel]]){
  const tube=new T.Mesh(new T.TorusGeometry(r,t,8,144),
    new T.MeshStandardMaterial({color:c,roughness:.36,metalness:.44}))
  tube.position.z=z
  drum.add(tube)
 }
 for(let j=0;j<96;j++){
  const a=j*tau/96
  // Backplane, understructure, insulated couplers and staggered lamps.
  tray(j%2?dark:gunmetal,a,9.41,0,-.19,1.77,.608,.734)
  tray(steel,a,9.288,.27,.198,1.462,.061,.716)
  shaft(j%6===1?bronze:steel,a,8.953,0,.43,.239,.237,.572,PI*.5,PI*.5)
  tray(dark,a,8.545,0,.18,.365,.556,.393)
  tray(j%3===0?ivory:steel,a,8.618,0,.446,.411,.527,.127)
  tray(pane,a,8.519,0,.527,.133,.441,.043)
  for(const u of [-.141,0,.141])if(rng()>.17)lit(j%4===0?warm:mint,a,8.504,u,.554,.061,.081,.017)
  if(j%2){
   const col=j%6===1?porcelain:j%5===0?bronze:steel
   bay(col,a,9.755,0,.593,1.019,1.184,.54)
   tray(pane,a,9.729,0,.873,.602,.842,.027)
   for(let l=-3;l<=3;l++){
    tray(l===2?bronze:gunmetal,a,9.728,l*.113,.918,.57,.047,.069)
   }
   for(const q of [-1,1]){
    tray(q<0?col:ivory,a,9.728,q*.466,.879,.691,.084,.085)
    tray(gunmetal,a,10.5,q*.34,.269,.282,.163,.332)
    shaft(q===1?bronze:steel,a,10.509,q*.353,.553,.168,.168,.403)
   }
  }else{
   bay(j%8===2?ivory:gunmetal,a,8.979,0,.68,.423,1.092,.374)
   tray(steel,a,9.888,0,.285,1.568,.083,.101)
  }
  if(j%4===0){
   // Inner transfer locks terminate in a lit round flange.
   const rr=7.696+rng()*.461
   bay(j%8?gunmetal:steel,a,(rr+8.811)/2,0,.106,8.811-rr,.485,.436)
   shaft(dark,a,rr,0,.15,.476,.476,.412,0,PI/2)
   shaft(j%3?steel:bronze,a,rr-.153,0,.15,.503,.503,.092,0,PI/2)
   shaft(pane,a,rr-.212,0,.15,.366,.366,.056,0,PI/2)
   lit(warm,a,rr-.217,0,.322,.059,.211,.04)
   tray(blue,a,rr+.275,0,.367,.291,.312,.093)
  }
 }
 // The twelve heavy couplings alternate docking trusses and radiator banks.
 for(let j=0;j<12;j++){
  const a=tau*j/12
  const p=j%3===0?ivory:porcelain
  bay(gunmetal,a,9.857,0,.072,2.77,1.14,1.84)
  bay(p,a,9.734,0,.88,2.97,.92,.82)
  bay(dark,a,10.633,0,1.286,.876,.69,.27)
  for(let k=-3;k<=3;k++)tray(k===0?foil:steel,a,10.665,k*.087,1.416,.517,.033,.08)
  tray(dark,a,9.416,0,1.281,1.164,.79,.097)
  bay(j%2?bronze:blue,a,9.382,0,1.392,.912,.681,.18)
  tray(pane,a,9.187,0,1.495,.146,.65,.063)
  lit(j%3?warm:mint,a,9.18,0,1.534,.048,.566,.027)
  // Pressure bottles and two armoured docking hinges.
  for(const q of [-1,1]){
   shaft(steel,a,9.894,.612*q,.909,.31,.31,1.94,0,PI/2)
   for(let t=0;t<3;t++)shaft(t===1?bronze:p,a,9.227+t*.732,.612*q,.91,.35,.35,.122,0,PI/2)
   bay(q<0?bronze:gunmetal,a,8.73,q*.566,.592,.714,.429,.923)
   tray(steel,a,11.917,q*.303,.194,2.977,.104,.15)
   tray(gunmetal,a,11.917,q*.303,-.171,2.977,.156,.198)
   if(j%2===0){
    // Four offset solar laminae with a white ceramic mounting rail.
    for(let k=0;k<2;k++){
     const x=11.784+k*1.083
     tray(steel,a,x,q*1.387,0,1.057,1.93,.099)
     tray(blue,a,x,q*1.387,.053,.967,1.821,.029)
     for(let v=-3;v<=3;v++)tray(gunmetal,a,x,q*1.387+.243*v,.081,.973,.024,.041)
     tray(steel,a,x,q*1.381,.094,.035,1.89,.025)
    }
   }else{
    shaft(gunmetal,a,12.079,q*.711,.023,.588,.588,1.594,0,PI/2)
    for(let k=0;k<4;k++)shaft(k===0?bronze:steel,a,11.364+.437*k,q*.711,.025,.66,.66,.058,0,PI/2)
   }
  }
  for(let n=0;n<6;n++)rod(steel,a,11.275+.389*n,0,.011,.707,.047,.061,n%2?.998:-.998)
  tray(ivory,a,13.159,0,.058,.43,.868,.449)
  rod(steel,a,13.833,0,.091,1.254,.065,.09)
  lit(warm,a,14.416,0,.089,.073,.086,.084)
 }
 // Pressurised tenders dock nose-first. The tail bells, split fins, dark
 // canopy and crossed cargo slings break the radial symmetry of the drum.
 for(const [a,body,nose]of [[.155,ivory,bronze],[2.99,steel,blue],[1.914,gunmetal,bronze]]){
  bay(dark,a,8.796,0,1.113,1.848,.779,.416)
  shaft(steel,a,8.641,0,1.238,.827,.827,.498)
  bay(body,a,8.851,0,1.707,1.216,3.544,.775)
  bay(body,a,8.851,-1.993,1.688,.9,.946,.589)
  bay(nose,a,8.851,-2.564,1.658,.611,.491,.341)
  bay(pane,a,8.851,-1.353,2.074,.943,.736,.265)
  tray(steel,a,8.851,-1.353,2.215,.042,.707,.042)
  tray(nose,a,8.851,-.785,2.106,1.109,.161,.043)
  tray(gunmetal,a,8.851,.36,2.094,.943,1.862,.064)
  for(let k=0;k<7;k++)tray(k%4?body:foil,a,8.851,-.38+.211*k,2.164,.857,.149,.111)
  for(const q of [-1,1]){
   bay(body,a,8.851+q*.846,.126,1.69,.572,2.521,.399,-q*.273)
   bay(nose,a,8.851+q*.911,.707,1.989,.318,1.169,.398,-q*.123)
   shaft(gunmetal,a,8.851+q*.726,1.421,1.74,.682,.682,1.313,PI/2,PI/2)
   shaft(steel,a,8.851+q*.726,1.895,1.74,.717,.717,.112,PI/2,PI/2)
   shaft(pane,a,8.851+q*.726,2.076,1.74,.589,.589,.126,PI/2,PI/2)
   // Service runs above the thrust pods, heat sinks, split turbine collars.
   const ax=8.851+q*.726
   for(let j=0;j<3;j++){
    shaft(j===1?bronze:steel,a,ax,1.545+.105*j,1.74,.7,.7,.036,PI/2,PI/2)
    tray(gunmetal,a,8.851+q*.911,.305+j*.316,2.197,.253,.189,.044,-q*.123)
    for(let k=0;k<4;k++)tray(steel,a,8.851+q*.911,.24+j*.316+k*.042,2.23,.211,.021,.022,-q*.123)
   }
   for(let k=0;k<12;k++){
    const th=k*PI/6
    tray(k%3?steel:bronze,a,ax+.307*cos(th),2.02,1.74+.307*sin(th),.082,.249,.109,0,-th)
    lit(0x43cddd,a,ax+.197*cos(th),2.146,1.74+.197*sin(th),.024,.018,.062,0,-th)
   }
   shaft(steel,a,ax,2.141,1.74,.294,.294,.03,PI/2,PI/2)
   lit(mint,a,ax,2.163,1.74,.175,.038,.175)
   shaft(bronze,a,8.851+q*.443,.064,2.22,.058,.058,1.971,PI/2,PI/2)
   for(let k=0;k<7;k++){
    const t=-.38+.211*k
    tray(k===5?bronze:gunmetal,a,8.851+q*.284,t,2.223,.192,.075,.016)
    shaft(steel,a,8.851+q*.099,t,2.23,.052,.052,.037)
   }
   for(let k=0;k<4;k++){
    const t=-1.396+.265*k
    tray(gunmetal,a,8.851+q*.6,t,1.792,.069,.17,.414,-q*.15)
    lit(k===2?warm:mint,a,8.851+q*.618,t,1.839,.049,.048,.193)
   }
  }
 }
 const cube=new T.BoxGeometry()
 const casing=new T.MeshStandardMaterial({roughness:.47,metalness:.43,vertexColors:true})
 casing.onBeforeCompile=cladding;casing.customProgramCacheKey=()=> 'eos-exterior-9'
 const brushed=new T.MeshStandardMaterial({roughness:.43,metalness:.43})
 const lamp=new T.MeshBasicMaterial({toneMapped:false})
 const cylinder=new T.CylinderGeometry(.5,.5,1,12).rotateX(PI/2)
 for(const [rows,geometry,mat]of [[bayRows,capsule(),casing],[shaftRows,cylinder,brushed],
   [trayRows,cube,brushed],[guideRows,cube,brushed],[lampRows,cube,lamp]]){
  const group=new T.InstancedMesh(geometry,mat,rows.length)
  rows.forEach(([mx,color],i)=>{group.setMatrixAt(i,mx);group.setColorAt(i,color)})
  group.computeBoundingSphere()
  drum.add(group)
 }
 const lights=[]
 for(const [color,x,y,z,power]of [[0xc4e8ff,-4,4,4,3.37],[0xffba78,6,-1,1,4.22],[0x73d4f7,0,2,-3,3.73]]){
  const sun=new T.DirectionalLight(color,power);sun.position.set(x,y,z);scene.add(sun)
 }
 scene.add(new T.HemisphereLight(0xcbe4f3,0x537283,1.31))
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
 for(const [t,c]of [[0,'#fff'],[.05,'#ffffffcd'],[.15,'#ffffff5a'],[.48,'#ffffff12'],[1,'#ffffff00']])g.addColorStop(t,c)
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
 const map=new T.CanvasTexture(canvas)
 for(let i=0;i<12;i++){
  const a=tau*i/12
  const lamp=new T.Sprite(new T.SpriteMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:i%3===0?0x56deff:0xff9a47}))
  lamp.position.set(9.19*Math.cos(a),9.19*Math.sin(a),1.601);lamp.scale.setScalar(i%3===0?1.8:1.04)
  lights.push(lamp);drum.add(lamp)
 }
 const pts=[]
 for(let i=0;i<920;i++)pts.push((rng()-.5)*53,(rng()-.5)*30,-11+rng()*14)
 const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.PointsMaterial({size:.028,color:0xbbdeed,transparent:true,opacity:.65}))
 scene.add(stars)
 return {scene,hub,drum,camera,stars,lights,time:-100}
}
export function orbit(stage,t,reduce){
 if(document.hidden)return
 const d=display??=makeStation()
 const aspect=innerWidth/innerHeight
 if(d.aspect===aspect&&d.gl===stage.gl&&t-d.time<(reduce?1:.041))return
 d.time=t;d.aspect=aspect;d.gl=stage.gl
 const time=reduce?2:t
 d.camera.aspect=aspect;d.camera.position.z=Math.max(16.3,25.9/aspect)
 d.camera.updateProjectionMatrix()
 d.hub.rotation.set(-.65,.17,.24,'ZXY')
 d.hub.position.set(0,.65+.12*Math.sin(time*.12),-1)
 d.drum.rotation.z=.014*time;d.stars.rotation.z=-.002*time
 for(const [i,lamp]of d.lights.entries())lamp.material.opacity=.66+.29*Math.sin(time*1.6+i*4)
 stage.gl.render(d.scene,d.camera)
}
