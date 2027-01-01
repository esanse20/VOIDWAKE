import {sample9,supply} from './alloy9.js'
import {coatings} from '../data/coatings.js'

// Координаты шва и сколов живут на пластине вместе с суставом.
// uHero — попадание и резонанс. uFeed — импульс оружия, заряд, остаточное тепло.
// В surface.z отрицательные числа обозначают стекло, 2..3 — рабочую кромку,
// 4..5 — лампу ячейки, 5..6 — индикатор остатка заряда.
// uCell хранит долю заряда, окно точного сброса и готовность усиления.
const treatment=`
 varying float vLayer;
 varying vec4 vSurface;
 varying vec3 vPlate;
 uniform vec3 uDyes[4];
 uniform float uWeave;
 uniform vec2 uHero;
 uniform vec3 uFeed;
 uniform vec2 uCell;
 uniform vec3 uHalo;
 float chips(vec3 p){
   p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
`
const paint=`
 #include <color_fragment>
 float detail=1.-smoothstep(.005,.022,length(fwidth(vPlate)));
 float grime=0.;
 // Stable die-cut seams on the armour and weapon casing. This is measured in
 // the unskinned model and remains aligned while hands and shoulders move.
 vec2 press9=vec2(vPlate.x+vPlate.z*.69,vPlate.y-vPlate.z*.42);
 vec4 diag9=plate9(press9*vec2(1.2,2.4),vec2(.0,.75));
 if(uWeave>.5 && vLayer>.5){
   vec3 tint=vLayer<1.5?uDyes[0]:vLayer<2.5?uDyes[1]:vLayer<3.5?uDyes[2]:uDyes[3];
   vec2 st=vec2(vPlate.x+vPlate.z*.4,vPlate.y);
   float sigil=0.;
   if(vLayer<2.5 && detail>0.){
    if(uWeave<1.5){
     float band=fract((st.y+abs(st.x)*.64)*9.);
     sigil=(step(.07,band)-step(.125,band)+step(.18,band)-step(.295,band))*.68;
    }else if(uWeave<2.5){
     float pulse=sin(st.x*14.+st.y*19.+sin(st.y*13.));
     sigil=.12+.26*smoothstep(.03,1.,pulse);
    }else if(uWeave<3.5){
     float rim=fract(length(st-vec2(.04,-.01))*10.);
     sigil=step(.93,rim)*.85+step(.84,rim)*.12;
    }else if(uWeave<4.5){
     vec2 grid=fract(st*12.);
     float trail=abs(grid.x-smoothstep(.22,.62,grid.y)*.4-.26);
     sigil=.83*(1.-step(.032,trail))+.82*(1.-step(.095,length(grid-vec2(.66,.79))));
    }else{
     float spore=length(fract(st*22.)-.5);
     float vein=sin(st.x*36.+sin(st.y*31.))+cos(st.y*27.+st.x*13.);
     sigil=.64*(1.-step(.077,abs(vein)))+.62*step(.91,vein)*(1.-step(.11,spore));
    }
   }
   diffuseColor.rgb=mix(tint,uDyes[2],min(1.,detail*sigil));
 }
 if(vSurface.z==0.){
   diffuseColor.rgb*=vSurface.w;
   if(detail>0.){
    vec3 grain=vec3(vPlate.y+vPlate.x*.38,vPlate.x+vPlate.z*.41,vPlate.z);
    float stain=chips(floor(vPlate*37.));
    float speck=chips(floor(vPlate*327.));
    float edge=smoothstep(1.02,1.21,vSurface.w);
    if(vSurface.x>.72){
     // Саржевое плетение на уплотнениях.
     grime=detail*(.037*speck+.066*(.5+.5*sin(grain.x*947.+sin(grain.y*817.))));
    }else{
     float etch9=.36+.64*detail;
     diffuseColor.rgb*=1.+(diag9.b-.63)*etch9*.92;
     float steel9=(1.-smoothstep(.25,.48,diag9.a))*etch9;
     diffuseColor.rgb+=vec3(.092,.109,.116)*steel9;
     float trail=chips(floor(grain*vec3(417.,39.,115.)));
     float worn=smoothstep(.982-.22*edge,1.,trail)*smoothstep(.38,.84,stain);
     grime=detail*(.08*speck+.065*stain+step(.989,speck)*.35*stain);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.33,.31),worn*detail*.52);
    }
    diffuseColor.rgb*=1.-grime;
   }
 }
`
const enamel=`
 vec3 eye=normalize(vViewPosition);
 float fresnel=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
 float code=vSurface.z;
 vec3 tint=diffuseColor.rgb;
 float strength=max(0.,code);
 if(code>3.5){
   float boost=step(.75,uCell.y);
   float ready=step(.25,uCell.y);
   tint=mix(tint,vec3(1.,.28,.062),max(uFeed.y,uFeed.z*.76));
   tint=mix(tint,mix(vec3(.08,.98,.79),vec3(.69,1.,.86),boost),ready);
   if(code>5.){
     float lit=max(ready,step(code-5.,uCell.x));
     diffuseColor.rgb*=.071+.929*lit;
     strength=lit*(.73+.26*ready+uFeed.x*.42);
   }else{
     strength=(code-4.)*(1.-.72*uFeed.y)+uFeed.x*.78+ready*.52;
   }
 }else if(code>1.99){
   strength=code-2.+uFeed.x*1.21;
   tint+=vec3(.22,.31,.34)*uFeed.x;
 }
 totalEmissiveRadiance+=tint*strength;
 if(code==0.&&vSurface.y>.12){
   vec3 sheen9=reflect(-eye,normal);
   float glint9=1.-smoothstep(.018,.11,abs(sheen9.x+.54*sheen9.y-.34+(diag9.g-.5)*.11));
   totalEmissiveRadiance+=vec3(.18,.24,.31)*vSurface.y*glint9*(1.-grime);
 }
 totalEmissiveRadiance+=uHalo*uHero.y*(fresnel*.87+min(.42,strength*.46));
 totalEmissiveRadiance+=vec3(1.,.36,.18)*uHero.x*(.44+fresnel);
 if(code<0.){
   // Отражение смотровой галереи на выпуклом окне. Рамы меняют
   // положение при вращении головы, внутренний слой остаётся тёмным.
   vec3 r=reflect(-eye,normal);
   float u=r.x-.18*r.y,h=r.y+.12*r.x;
   float mask=smoothstep(-.26,.34,h);
   vec3 sky=mix(vec3(.002,.006,.014),vec3(.021,.065,.088),mask);
   // Two overhead light strips and the blue deck horizon are reflected
   // along grazing rays. Their width tracks the pixel footprint.
   float beam=abs(abs(u)-.43+.32*h);
   float tubes=1.-smoothstep(.012,.036+fwidth(u),beam);
   sky+=vec3(.69,.85,.98)*tubes*smoothstep(.15,.55,h)*.61;
   sky+=vec3(.06,.27,.39)*(1.-smoothstep(.04,.18,abs(h+.235)))*(.52+.28*fresnel);
   float horizon=1.-smoothstep(.004,.033,abs(h-.31));
   float panes=smoothstep(.00,.09,fract(u*4.2))*smoothstep(.02,.09,1.-fract(u*4.2));
   float strip=smoothstep(.04,.18,h)*(1.-smoothstep(.23,.36,h));
   float port=1.-smoothstep(.047,.14,abs(u+.56));
   float sunset=1.-smoothstep(.021,.32,abs(u-.73));
   sky+=vec3(.22,.52,.62)*(horizon*.54+strip*.09)*(.31+.69*panes);
   sky+=vec3(.18,.48,.54)*port*mask*(.3+.32*panes);
   sky+=vec3(.82,.31,.095)*sunset*smoothstep(-.28,.48,h)*.47;
   sky+=vec3(.17,.072,.036)*(1.-smoothstep(.0,.072,abs(h+.426)))*(.08+.18*panes);
   totalEmissiveRadiance+=sky*(.91+.59*fresnel)*(code< -1.5?.6:1.);
 }else if(code==0.){
   // Узкий рефлекс на разомкнутых кольцах сохраняет читаемость в тени.
   totalEmissiveRadiance+=mix(vec3(.014,.054,.072),vec3(.084,.052,.025),
       smoothstep(.1,.94,normal.x))*fresnel*(.56+vSurface.y);
   // The cold backlight catches chamfers even in unlit corridors.
   float crest=smoothstep(.52,.92,dot(normal,vec3(-.698,.684,-.21)));
   totalEmissiveRadiance+=vec3(.083,.175,.203)*crest*(.42+.58*vSurface.y);
 }
`
export function glaze(shader,pulse,id,colors,feed,cell,halo){
 supply(shader)
 shader.uniforms.uWeave={value:coatings.findIndex(q=>q.id===id)}
 shader.uniforms.uDyes={value:colors}
 shader.uniforms.uHero=pulse
 shader.uniforms.uFeed=feed
 shader.uniforms.uCell=cell
 shader.uniforms.uHalo={value:halo}
 shader.vertexShader='attribute float coatingLayer; varying float vLayer; attribute vec4 surface; varying vec4 vSurface; varying vec3 vPlate;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n vSurface=surface; vPlate=position; vLayer=coatingLayer;')
 shader.fragmentShader=sample9+treatment+shader.fragmentShader
   .replace('#include <color_fragment>',paint)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vSurface.x+grime*.22+.26*(.58-diag9.b)*detail,.12,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurface.y;')
   .replace('#include <emissivemap_fragment>',enamel)
}
