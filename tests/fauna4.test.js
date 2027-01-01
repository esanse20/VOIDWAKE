import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {beasts,bosses,forms} from '../data/beasts.js';
import {makeEnemy} from '../src/ai.js';
import {rates} from '../src/faunaGait.js';
import {makeMob,animateMob,prepareMob,modelReady,mobClips,previewMobState,mobBarHeight,focusMobHero} from '../src/monsters.js';

const entries=[...beasts,...bosses];
const rig=m=>m.getObjectByName('покров');
function pose(m,e,t=1.7,reduce=false){
  animateMob(m,Object.freeze(e),1/60,t,reduce);
  m.updateMatrixWorld(true);
  return rig(m).skeleton.bones.flatMap(j=>j.matrixWorld.toArray());
}
function visible(m){
  const list=[];
  m.traverseVisible(v=>{if(v.isMesh)list.push(v)});
  return list;
}
const point=new T.Vector3();
function vertices(model,visit){
  for(const g of visible(model)){
    const n=g.geometry.attributes.position.count;
    for(let i=0;i<n;i++)visit(g.getVertexPosition(i,point).applyMatrix4(g.matrixWorld));
  }
}

test('Фауна · индексные сетки, нормали и веса 41 вида',()=>{
  assert.equal(entries.length,41);
  for(const {id,boss} of entries){
    const base=prepareMob(id),m=makeMob(id),other=makeMob(id);
    assert.ok(modelReady(id));
    const a=rig(m),b=rig(other);
    assert.deepEqual(visible(m),[a]);
    assert.ok(a.isSkinnedMesh);
    assert.equal(a.geometry,rig(base).geometry);
    assert.equal(a.material,b.material);
    assert.notEqual(a.skeleton,b.skeleton);
    const {bones,boneInverses}=a.skeleton;
    assert.equal(new Set(bones.map(n=>n.name)).size,bones.length,id);
    for(let i=0;i<bones.length;i++){
      assert.equal(m.getObjectByName(bones[i].name),bones[i]);
      assert.notEqual(bones[i],b.skeleton.bones[i]);
      assert.notEqual(boneInverses[i],b.skeleton.boneInverses[i]);
    }
    const {attributes,index}=a.geometry;
    const {position,normal,uv,skinWeight,skinIndex}=attributes;
    assert.ok(index.count%3===0&&index.count/3<=(boss?22000:6000),id);
    assert.ok(index.array.every(i=>i<position.count),id);
    assert.equal(uv.count,position.count);
    assert.ok(uv.array.every(Number.isFinite));
    for(let i=0;i<position.count;i++){
      assert.ok(Math.abs(point.fromBufferAttribute(normal,i).lengthSq()-1)<1e-5,id);
      assert.ok(skinIndex.getX(i)<bones.length,id);
      assert.equal(skinWeight.getX(i),1);
      assert.equal(skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i),0);
    }
  }
});

test('Пластины и муфты · без вырожденных граней и вывернутых нормалей',()=>{
  const surfaces=entries.map(({id})=>[id,rig(makeMob(id)).geometry]);
  const m=makeMob('hound');
  for(let variant=1;variant<=4;variant++){
    pose(m,previewMobState('hound','move',1,{elite:true,variant}));
    surfaces.push(['Мутация '+variant,m.getObjectByName('мутация').geometry]);
  }
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const face=new T.Vector3(),n=new T.Vector3();
  for(const [id,geometry] of surfaces){
    const {index,attributes:{position,normal}}=geometry;
    for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(position,index.getX(i));
      b.fromBufferAttribute(position,index.getX(i+1));
      c.fromBufferAttribute(position,index.getX(i+2));
      face.crossVectors(b.sub(a),c.sub(a));
      assert.ok(face.lengthSq()>4e-20,id);
      for(let j=i;j<i+3;j++)assert.ok(face.dot(n.fromBufferAttribute(normal,index.getX(j)))>0,id);
    }
  }
});

test('Анимации · просмотр не изменяет противника, повторная поза не зависит от распада',()=>{
  assert.equal(new Set(mobClips.map(v=>v.id)).size,mobClips.length);
  assert.ok(mobClips.every(v=>/[А-Яа-яЁё]/.test(v.name)));
  for(const {id} of entries){
    const first=makeMob(id),next=makeMob(id);
    const e=makeEnemy(id,1.9,-2.16);
    e.age=1.72;e.stride=.78;e.motion=.52;
    const original=structuredClone(e);
    const before=pose(first,e);
    for(const {id:clip} of mobClips){
      const actor=previewMobState(id,clip,.63,{phase:3,elite:true,variant:4});
      const saved=structuredClone(actor);
      const values=pose(first,actor,.63);
      assert.ok(values.every(Number.isFinite),id+' / '+clip);
      assert.deepEqual(actor,saved);
    }
    const breakage=previewMobState(id,'death',.72,{elite:true});
    pose(first,breakage,.72);
    assert.ok(rig(first).skeleton.boneInverses.some(b=>!b.equals(new T.Matrix4())));
    assert.ok(rig(next).skeleton.boneInverses.every(b=>b.equals(new T.Matrix4())));
    assert.deepEqual(pose(first,e),before,id);
    assert.deepEqual(pose(next,e),before,id);
    assert.equal(rig(first).material,rig(next).material);
    assert.ok(rig(first).skeleton.boneInverses.every(b=>b.equals(new T.Matrix4())));
    assert.deepEqual(e,original);
  }
});

test('Состояния · попадание, защита, холод и яд меняют материал только своей модели',()=>{
  const first=makeMob('morph'),other=makeMob('morph'),normal=rig(first).material;
  const seen=new Set();
  for(const clip of ['idle','hit','shield','freeze','stun','poison','burn','weak']){
    pose(first,previewMobState('morph',clip,.012),.012);
    seen.add(rig(first).material);
    assert.equal(rig(other).material,normal);
  }
  assert.equal(seen.size,8);
  const hit=previewMobState('morph','hit',.006);
  pose(first,hit,.006);const strong=rig(first).material.emissiveIntensity;
  pose(first,hit,.006,true);
  assert.ok(rig(first).material.emissiveIntensity<strong);
  const a=pose(first,previewMobState('morph','freeze',.3),.3);
  assert.deepEqual(pose(first,previewMobState('morph','freeze',.6),.6),a);
});

test('Сердце · попадание сохраняет холодную кромку замаха на обоих режимах',()=>{
  const m=makeMob('heart'),t=forms.heart.delay*.8;
  const cast=previewMobState('heart','attack',t,{phase:2,action:'freeze'});
  const hit={...cast,flash:.155};
  for(const [actor,reduce,name] of [[cast,false,'cold'],[hit,false,'coldHit'],[hit,true,'coldBruise']]){
    pose(m,actor,t,reduce);
    const surface=rig(m).material;
    assert.equal(surface.name,'fauna/'+name);
    assert.ok(surface.emissive.b>surface.emissive.r);
  }
});

test('Мутации · у каждого рядового вида четыре отдельных накладки на общей основе',()=>{
  for(const {id,r,delay} of beasts){
    const m=makeMob(id),geometries=new Set();
    for(let variant=1;variant<=4;variant++){
      const e=previewMobState(id,'attack',delay+.02,{elite:true,variant});
      pose(m,e);
      assert.equal(e.r,1.17*r);
      assert.equal(visible(m).length,2);
      const mutation=m.getObjectByName('мутация');
      geometries.add(mutation.geometry);
      assert.notEqual(mutation.material,rig(m).material);
      if(variant===3)assert.ok(e.protected>0);
    }
    assert.equal(geometries.size,4);
    pose(m,previewMobState(id,'idle',3));
    assert.deepEqual(visible(m),[rig(m)]);
  }
});

test('Угрозы · замах связан с задержкой, стражи вступают до первой атаки',()=>{
  for(const {id,delay,boss} of entries){
    const m=makeMob(id),idle=pose(m,previewMobState(id,'idle',1));
    const charge=previewMobState(id,'attack',delay*.83);
    assert.ok(charge.wind>0&&charge.wind<charge.windMax);
    assert.notDeepEqual(pose(m,charge),idle,id);
    const release=previewMobState(id,'attack',delay);
    assert.ok(!release.wind&&release.recover>0);
    if(!boss)continue;
    const arrival=previewMobState(id,'enter',.03);
    assert.notDeepEqual(pose(m,arrival),idle,id);
    assert.deepEqual(pose(m,arrival,1.7,true),idle,id);
    assert.deepEqual(pose(m,previewMobState(id,'enter',arrival.cd-.01)),idle,id);
  }
});

test('Стражи · три устойчивые формы, раскрытие и все существующие атаки',()=>{
  for(const {id,patterns,delay} of bosses){
    const m=makeMob(id),formsAtRest=[];
    for(const phase of [1,2,3]){
      const e=previewMobState(id,'idle',.5,{phase,elite:true});
      assert.equal(e.phase,phase);assert.equal(e.elite,false);
      const rest=pose(m,e);
      for(const previous of formsAtRest)assert.notDeepEqual(previous,rest,id);
      formsAtRest.push(rest);
      assert.notDeepEqual(pose(m,previewMobState(id,'weak',.5,{phase})),rest,id);
      if(phase>1){
        const half=pose(m,previewMobState(id,'phase',.54,{phase}));
        assert.notDeepEqual(half,rest,id);
        assert.notDeepEqual(half,formsAtRest[phase-2],id);
        assert.deepEqual(pose(m,previewMobState(id,'phase',1.22,{phase})),rest,id);
      }
      for(const action of patterns[phase-1]){
        const attack=previewMobState(id,'attack',delay*.6,{phase,action});
        assert.equal(attack.action,action);
        if(action==='leap')assert.ok(attack.jump>.99);
        assert.ok(pose(m,attack).every(Number.isFinite),id+' / '+action);
      }
    }
  }
});

test('Силуэт · полоска над высшей точкой в перспективе и ортографической камере',()=>{
  const perspective=new T.PerspectiveCamera(36,16/9,.19,150);
  const top=new T.OrthographicCamera(-12,12,7,-7,.1,150);
  perspective.position.set(5,12,14);top.position.set(6,15,12);
  for(const c of [perspective,top]){c.lookAt(0,.64,0);c.updateMatrixWorld(true)}
  for(const {id,delay} of beasts){
    const m=makeMob(id);
    for(const variant of [0,1,2,3,4]){
      const cam=variant%2?top:perspective;
      const e=previewMobState(id,'attack',delay*.6,{elite:variant>0,variant});
      m.position.set(1.37,.342,-1.03);m.rotation.y=1.44*variant;
      animateMob(m,e,1/60,1.22);
      const y=mobBarHeight(e,m,cam);
      let high=-Infinity;
      vertices(m,p=>{high=Math.max(high,p.project(cam).y)});
      const bar=point.copy(m.position).add(new T.Vector3(0,y,0)).project(cam).y;
      assert.ok(bar>high+.009&&bar<high+.036,id+' / '+variant);
    }
  }
});

test('Обзор · защита шлема привязана к камере боя, без утечки в просмотрщик',()=>{
  const hero=new T.Group(),belt=new T.Group(),head=new T.Group();
  hero.add(belt,head);belt.name='pelvis';head.name='helmet';
  belt.position.y=.95;head.position.set(-.37,1.66,.018);
  const cameras=[new T.PerspectiveCamera(36,16/9,.19,150),new T.OrthographicCamera(-12,12,7,-7,.1,150)];
  const mesh=rig(makeMob('heart')),mat=mesh.material;
  const shader={...T.ShaderLib.standard,uniforms:{}};
  mat.onBeforeCompile(shader);
  const {focusBase:base,focusHead:tip}=shader.uniforms;
  for(const cam of cameras){
    cam.position.set(6,15,12);cam.lookAt(0,.64,0);cam.updateMatrixWorld(true);
    focusMobHero(hero,cam);
    mat.onBeforeRender(null,null,cam);
    assert.ok(base.value.z>0&&tip.value.z>0);
    assert.equal(base.value.w>0,!!cam.isPerspectiveCamera);
    const old=tip.value.x;
    head.position.x+=.1;
    focusMobHero(hero,cam);
    assert.ok(tip.value.x>old);
    mat.onBeforeRender(null,null,cam.clone());
    assert.ok(base.value.z<0);
    focusMobHero();
    mat.onBeforeRender(null,null,cam);
    assert.ok(base.value.z<0);
  }
});

test('Скопление · подписи расходятся плавно и возвращаются к своему силуэту',()=>{
  const camera=new T.PerspectiveCamera(36,16/9,.19,150);
  camera.position.set(0,12,14);camera.lookAt(0,.64,0);camera.updateMatrixWorld(true);
  const hero=new T.Group();
  const actors=Array.from({length:3},()=>{
    const m=makeMob('orb'),e=previewMobState('orb','idle',1);
    e.hp=e.max*.5;pose(m,e);
    return {m,e};
  });
  const sample=split=>{
    focusMobHero(hero,camera);
    return actors.map(({m,e},i)=>{
      m.position.x=(i-1)*(split?2.2:.11);
      const y=mobBarHeight(e,m,camera);
      assert.equal(mobBarHeight(e,m,camera),y);
      return point.set(m.position.x,y,0).project(camera).y*450;
    });
  };
  const base=sample(true);
  let prev=base;
  for(let i=0;i<34;i++){
    const current=sample(i>=14);
    for(let k=0;k<3;k++){
      assert.ok(Math.abs(current[k]-prev[k])<3.81);
      assert.ok(current[k]-base[k]<20.01&&current[k]-base[k]>-2.1);
    }
    if(i===13)for(let k=1;k<3;k++)assert.ok(current[k]-current[k-1]>6);
    prev=current;
  }
  assert.deepEqual(prev,base);
  focusMobHero();
});

test('Опора и отсечение · без провалов в палубу и обрезанных крыльев',()=>{
  for(const {id,delay,boss} of Object.values(forms)){
    const m=makeMob(id),sphere=rig(m).boundingSphere;
    for(const [clip,t] of [['enter',.17],['move',3.31],['attack',delay*.91],['weak',1.15]]){
      const e=previewMobState(id,clip,t,{phase:boss?3:1});
      pose(m,e,t);
      let lowest=Infinity,extent=0;
      vertices(m,p=>{
        lowest=Math.min(lowest,p.y);
        extent=Math.max(extent,p.distanceToSquared(sphere.center));
      });
      assert.ok(lowest>-.04,id+' / '+clip+' / '+lowest);
      assert.ok(extent<=sphere.radius*sphere.radius,id+' / '+clip);
    }
  }
});

test('Шаг · опорная лапа на ровной палубе сохраняет точку контакта при прямом ходе',()=>{
  const contact={
    hound:['foot1:-1'],suit:['boot1'],shell:['shank0',-.901],spider:['shank0',-.793],
    leaper:['pad1'],morph:['shank0',-.867],cutter:['boot1'],sentinel:['pad1:-1'],remnant:['boot-1']
  };
  for(const [id,[joint,y=0]] of Object.entries(contact)){
    const m=makeMob(id),anchor=m.getObjectByName(joint),d=forms[id];
    for(const elite of d.boss?[false]:[false,true]){
      const step=2*Math.PI*(elite?1.17:1)/rates[id];
      let plant;
      for(let k=1;k<=20;k++){
        const distance=step*k/50,t=distance/d.speed;
        m.position.z=distance;
        pose(m,previewMobState(id,'move',t,{elite}),t+3);
        point.set(0,y,0).applyMatrix4(anchor.matrixWorld);
        plant??=point.clone();
        assert.ok(point.distanceTo(plant)<.00001,id+' / '+elite+' / '+k);
      }
    }
  }
});
