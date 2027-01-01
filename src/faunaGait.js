// Координаты шага приходят из AI в радианах пройденного пути.
// Не добавляем симуляции вторую скорость и не храним таймеры в пуле.
const {sin,cos,min,max,acos,atan2,PI}=Math;
// Короткие голени проходят то же расстояние за большее число шагов.
// Отдельный коэффициент учитывает масштаб элиты, заданный рендером.
export const rates={hound:4.2,suit:5.84,shell:4.2,spider:4.2,leaper:4.2,morph:4.2,cutter:5.34,mortar:4.2,sentinel:3.04,remnant:3.02};
export function legPhase(e,step){
  const rate=rates[e.type];
  return rate?step*rate/((e.boss?2.45:4.2)*(e.elite?1.17:1)):step;
}
export const clamp01=v=>max(0,min(1,v));
export function ease(a,b,x){
  const u=clamp01((x-a)/(b-a));
  return u*u*(3-2*u);
}
// Ось голени смотрит по -Y. Две кости достигают ступни без изменения длины.
// bend = +1 у колена, -1 у локтевого сустава передней лапы.
export function hinge(hip,knee,foot,first,second,height,z,bend,pitch=0){
  const angle=atan2(-z,height);
  const c=(height*height+z*z-first*first-second*second)/(2*first*second);
  const fold=bend*acos(min(1,max(-1,c)));
  hip.rotation.x=angle-atan2(second*sin(fold),first+second*cos(fold));
  knee.rotation.x=fold;
  if(foot)foot.rotation.x=pitch-hip.rotation.x-fold;
}
// За полшага опоры стопа проходит назад тот же путь, что и корпус
// вперёд. Кубическая дуга переноса сохраняет эту касательную при
// отрыве и касании, в том числе у ног с радиальным креплением.
export function footReach(u,air){
  return u<.5?1-u*4:-1+2*air*(air*(6-4*air)-1);
}
// Для ходьбы часть цикла стопа неподвижна на настиле. Её смещение назад
// компенсирует движение центра. Возврат по дуге с нулевой скоростью по Y.
export function walk(hip,knee,foot,first,second,height,z,bend,phase,motion,rate=4.2,lift=.15){
  const f=phase/(2*PI),u=f-Math.floor(f);
  const air=max(0,(u-.5)*2),toe=sin(air*PI);
  const distance=motion*.5*PI/rate;
  const reach=footReach(u,air);
  hinge(hip,knee,foot,first,second,height-lift*toe*toe*motion,z+reach*distance,bend,.28*toe*cos(air*PI)*motion);
}
