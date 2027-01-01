import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {beasts,bosses,forms} from '../data/beasts.js';
import {makeEnemy,updateEnemy} from '../src/ai.js';
import {makeMob,animateMob} from '../src/monsters.js';

const dt=1/60;
function field(){
  let seed=1468;
  const clamp=(n,m)=>Math.max(-m,Math.min(m,n));
  return {
    p:{x:1,z:0,vx:0,vz:0,hp:120},t:0,level:0,w:10,h:7.8,seen:[],obstacles:[],enemies:[],alerts:[],shots:[],calls:[],effects:[],
    rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},
    move(e,x,z){e.x=clamp(e.x+x,this.w-e.r);e.z=clamp(e.z+z,this.h-e.r)},
    toward(e,p){
      const x=p.x-e.x,z=p.z-e.z,f=Math.hypot(x,z)||1;
      return {x:x/f,z:z/f};
    },
    warn(e,w){
      assert.ok(['line','ring','circle','cone'].includes(w.kind));
      assert.equal(w.phase,e.phase);
      assert.ok(w.r>0&&w.delay>=.23&&w.dmg>0&&Number.isFinite(w.x+w.z));
      if(w.kind==='line'||w.kind==='cone')assert.ok(Number.isFinite(w.a));
      if(w.kind==='line'||w.kind==='ring')assert.ok(w.width>0);
      if(w.kind==='cone')assert.ok(w.arc>0);
      this.alerts.push({...w,t:this.t});
    },
    bullet(e,a,v,dmg,r=.17){assert.ok(Number.isFinite(a)&&v>0&&dmg>0&&r>0);this.shots.push([a,v,dmg,r])},
    spawn(type,x,z){assert.ok(forms[type]&&Number.isFinite(x+z));this.seen.push(type)},
    fx(kind,x,z,r,c){assert.ok(Number.isFinite(x+z+r+c)&&r>0);this.effects.push(kind)},
    sound(name){this.calls.push(name)}
  };
}
function add(s,id,x=-4,z=2,elite=false){
  const e=makeEnemy(id,x,z,1,elite);
  s.enemies.push(e);return e;
}
function tick(s,n=1){
  for(let i=0;i<n;i++){
    s.t+=dt;
    for(const e of s.enemies)updateEnemy(s,e,dt);
  }
}
function inspect(group){
  let count=0,triangles=0,refs=[];
  group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {position,normal,bio,color}=mesh.geometry.attributes;
    for(const a of [position,normal,bio,color]){
      assert.ok(a.count===position.count&&a.array.every(Number.isFinite));
    }
    assert.ok(mesh.material.isMeshStandardMaterial);
    count++;triangles+=position.count/3;refs.push(mesh.geometry,mesh.material);
  });
  assert.ok(count>0&&count<=22,group.name+' объектов '+count);
  assert.ok(triangles>=900&&triangles<=22000,group.name+' треугольников '+triangles);
  return refs;
}
test('Идентификаторы видов уникальны',()=>assert.equal(beasts.length+bosses.length,Object.keys(forms).length));
for(const d of [...beasts,...bosses]){
  test(d.name+' · геометрия, общий ресурс, независимые позы, реакция и распад',()=>{
    const first=makeMob(d.id),second=makeMob(d.id);
    const resources=inspect(first),other=inspect(second);
    for(let i=0;i<resources.length;i++)assert.equal(resources[i],other[i]);
    const e=makeEnemy(d.id,0,0);
    e.age=1.5;e.motion=.81;e.stride=3.1;
    animateMob(first,e,dt,1);
    const before=new T.Box3().setFromObject(first);
    const size=before.getSize(new T.Vector3());
    assert.ok(size.x>.36&&size.y>.58&&size.z>.34,d.id+' '+size.toArray().join(','));
    e.flash=.15;e.wind=.57;e.windMax=.8;
    animateMob(first,e,dt,1.9);
    first.updateMatrixWorld(true);
    first.traverse(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
    assert.ok(!new T.Box3().setFromObject(first).equals(before));
    assert.equal(Math.abs(second.getObjectByName('axis').rotation.x),0);
    e.death=.55;animateMob(first,e,dt,2.4);
    assert.ok(new T.Box3().setFromObject(first).getSize(new T.Vector3()).length()<.02);
  });
  test(d.name+' · цикл действий, задержки, фазы, границы',()=>{
    const s=field(),e=add(s,d.id),g=makeMob(d.id);
    s.sector=d.sector;
    tick(s,25);assert.equal(s.alerts.length+s.shots.length,0);
    for(let k=0;k<(d.boss?3:1);k++){
      e.hp=e.max*(1-k*.34);
      for(let j=0;j<68;j++){
        tick(s,24);animateMob(g,e,dt,s.t);
        assert.ok(Number.isFinite(e.x+e.z+e.a+e.cd+e.wind+e.recover+e.stride));
        assert.ok(Math.abs(e.x)<=s.w&&Math.abs(e.z)<=s.h);
      }
      assert.equal(e.phase,k+1);assert.ok(e.cycle>0,d.id);
    }
    if(d.boss)assert.equal(s.calls.filter(v=>v==='phase').length,2);
    assert.ok(s.calls.includes('mob:'+d.id));
    assert.ok(s.alerts.length+s.shots.length+s.seen.length>0);
  });
}
test('Гончак фиксирует один сектор укуса до контакта',()=>{
  const s=field(),e=add(s,'hound',0,0);
  tick(s,85);
  assert.equal(s.alerts.length,1);const bite=s.alerts[0];assert.equal(bite.kind,'cone');
  assert.ok(Math.abs(bite.a-Math.PI/2)<.01&&bite.delay>=.5);
  s.p.z=2;tick(s,8);assert.equal(e.a,bite.a);
});
test('Фонарь выпускает рассеянный залп после подготовки',()=>{
  const s=field(),e=add(s,'orb',0,0);
  tick(s,85);assert.equal(s.shots.length,0);assert.ok(e.wind>0);
  tick(s,37);assert.equal(s.shots.length,3);assert.ok(s.shots[0][0]<s.shots[2][0]);
});
test('Краб раскрывает панцирь ровно на время уязвимости',()=>{
  const s=field(),e=add(s,'shell',0,0);
  e.cd=0;tick(s,93);
  assert.ok(e.weak>1&&s.alerts.some(a=>a.kind==='circle'));
  tick(s,124);assert.equal(e.weak,0);
});
test('Рывок сменщика проходит по показанной полосе',()=>{
  const s=field(),e=add(s,'suit',-3,0);
  e.cd=0;tick(s,70);
  const a=s.alerts[0];assert.equal(a.kind,'line');
  assert.ok(Math.abs((e.x-a.x)-a.r*Math.sin(a.a))<.035);
});
test('Нити замедляют, две наводки ската отражаются у стены',()=>{
  const s=field();add(s,'spider',-3,0);tick(s,91);
  assert.equal(s.alerts.length,2);
  assert.ok(s.alerts.every(a=>a.slow>0&&a.kind==='line'));
  const r=field();add(r,'mirror',-3,0);tick(r,91);
  const [a,b]=r.alerts;
  assert.ok(Math.abs(b.x)===r.w||Math.abs(b.z)===r.h);
  assert.ok(Math.abs(a.x+a.r*Math.sin(a.a)-b.x)<1e-5&&a.delay<b.delay);
});
test('Прыжок заканчивается в отмеченном месте, даже если цель ушла',()=>{
  const s=field(),e=add(s,'leaper',-3,0);e.cd=0;
  let high=0;
  for(let i=0;i<96&&e.cycle===0;i++){tick(s);high=Math.max(high,e.jump);if(s.alerts.length)s.p.x=6}
  assert.ok(high>.92&&e.jump===0);
  assert.ok(Math.hypot(s.alerts[0].x-e.x,s.alerts[0].z-e.z)<.06);
});
test('Узел вызывает ограниченное число противников вдали от героя',()=>{
  const s=field();add(s,'hive',-3,2);
  const spawn=s.spawn.bind(s);s.spawn=(type,x,z)=>{
    assert.ok(Math.hypot(x-s.p.x,z-s.p.z)>2.35);
    spawn(type,x,z);
  };
  tick(s,2100);assert.equal(s.seen.length,3);
});
test('Защита покровителя действует на соседей и спадает',()=>{
  const s=field(),e=add(s,'warden',-2,0),n=add(s,'hound',-2,1.8);
  n.cd=10;e.cd=0;tick(s,80);assert.ok(n.protected>0&&!e.protected);
  e.cd=10;tick(s,182);assert.equal(n.protected,0);
});
test('Перелинь меняет облик, скорость и атаку только один раз',()=>{
  const s=field(),e=add(s,'morph',0,0),g=makeMob('morph');
  e.hp=e.max*.41;tick(s,220);
  assert.ok(e.molt&&e.speed===forms.morph.speed*1.83);
  assert.ok(s.shots.length===0&&s.alerts.some(v=>v.kind==='cone'));
  animateMob(g,e,dt,s.t);assert.equal(g.getObjectByName('fan').visible,false);
});
test('Раскройщик закрывает два сектора. У Дуги два раздельных пояса',()=>{
  for(const [id,kind] of [['cutter','cone'],['coil','ring']]){
    const s=field();add(s,id,0,0);tick(s,86);
    assert.ok(s.alerts.length===2&&s.alerts.every(q=>q.kind===kind));
    assert.notEqual(s.alerts[0][id==='coil'?'r':'a'],s.alerts[1][id==='coil'?'r':'a']);
  }
});
test('Шлакомёт берёт упреждение, Картограф анализирует прошлый путь',()=>{
  const s=field();s.p.vz=4;add(s,'mortar',-3,0);tick(s,91);
  assert.ok(s.alerts[0].z<s.alerts[1].z);
  const r=field();add(r,'scribe',-1,0);
  for(let i=0;i<91;i++){r.p.z=i*.077;tick(r)}
  assert.ok(r.alerts.length>1&&r.alerts[0].z>r.alerts[1].z);
});
test('Ускользающий соблюдает границы переноса',()=>{
  const s=field(),e=add(s,'shade',-3,0);tick(s,135);
  assert.ok(e.cycle>0&&Math.abs(e.z)>1.9&&Math.hypot(e.x-s.p.x,e.z-s.p.z)>1.78);
});
test('Глотатель света сочетает торможение с разлетающимися снарядами',()=>{
  const s=field();add(s,'maw',-3,0);tick(s,140);
  assert.ok(s.alerts[0].slow>0&&s.shots.length===4);
});
test('Элитные мутации дают разные эффекты',()=>{
  const effects=[];
  for(const rnd of [.12,.51,.91]){
    const s=field(),e=add(s,'hound',0,0,true);s.rand=()=>rnd;s.level=5;e.cd=0;
    tick(s,72);effects.push([s.shots.length,s.alerts.length,e.protected>0]);
    assert.ok(e.max>forms.hound.hp);
  }
  assert.deepEqual(effects,[[7,1,false],[0,2,false],[0,1,true]]);
});
test('Ограничение видимости не позволяет гончаку кусать сквозь преграду',()=>{
  const s=field(),e=add(s,'hound',-.5,0);
  s.obstacles.push({x:.25,z:0,r:.15});
  s.move=()=>{};
  tick(s,180);assert.equal(s.alerts.length,0);
  s.obstacles=[];tick(s);
  assert.equal(s.alerts.length,1);assert.ok(e.wind>0);
});
test('Медленный противник сокращает шаг, в неподвижности бег сменяется покоем',()=>{
  const s=field(),e=add(s,'hound',-7,1),t=field(),f=add(t,'hound',-7,1);
  f.slow=1.5;
  tick(s,40);tick(t,40);
  assert.ok(Math.abs((f.x+7)/(e.x+7)-.48)<.001);
  assert.ok(f.stride<e.stride&&f.motion>0);
  t.move=()=>{};tick(t,30);
  assert.equal(f.motion,0);
});
test('Смена фазы прерывает подготовку удара и оставляет окно для ответа',()=>{
  const signatures=new Set();
  for(const d of bosses){
    const s=field(),e=add(s,d.id),g=makeMob(d.id);
    for(let i=0;i<200&&!e.wind;i++)tick(s);
    assert.ok(e.wind>0&&s.alerts.length>0);
    s.effects=[];e.hp=e.max*.64;
    tick(s);assert.equal(e.phase,2);assert.equal(e.wind,0);
    assert.equal(e.lunge,0);assert.equal(e.jump,0);assert.equal(e.leap,null);
    assert.ok(e.weak>1&&e.cd>1);
    assert.ok(s.alerts.every(o=>o.phase!==e.phase));
    signatures.add(s.effects.join('/'));
    const pending=s.alerts.length;
    tick(s,32);animateMob(g,e,dt,s.t);
    g.updateMatrixWorld(true);
    g.traverse(n=>assert.ok(n.matrixWorld.elements.every(Number.isFinite)));
    assert.equal(s.alerts.length,pending);
  }
  assert.equal(signatures.size,bosses.length);
});
for(const d of bosses)test(d.name+' · все три последовательности атак и уязвимость',()=>{
  const s=field(),e=add(s,d.id),g=makeMob(e.type);
  const seen=new Set();let vulnerable=false;
  for(let i=0;i<3;i++){
    e.hp=e.max*(1-.34*i);
    for(let j=0;j<1750;j++){
      s.p.x=e.x+1.36;s.p.z=e.z-.18;
      tick(s);if(e.action)seen.add(e.action);
      if(e.weak>0&&e.cycle>0)vulnerable=true;
      if(j%12===0){
        animateMob(g,e,dt,s.t);
        g.updateMatrixWorld(true);
        g.traverse(n=>assert.ok(n.matrixWorld.elements.every(Number.isFinite)));
      }
    }
  }
  assert.ok(vulnerable);
  assert.deepEqual(seen,new Set(d.patterns.flat()));
});
