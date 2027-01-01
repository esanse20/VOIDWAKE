// Музыка остаётся в петле между картой и боем. Меняется полоса пропускания.
// Дорожки загружаются с этого же локального сервера только после жеста.
const sectorTracks = ['belt','mist','rift','grid','edge']
const bossTracks = ['boss','mother','remnant','heart','horizon']
// Карта сэмплов Sound. Слот длиной 2 с, голос монстра зависит от формы.
const monsterClips = {
 shunt:[16,1.42],riveter:[17,1.53],scaffold:[13,.84],razor:[12,1.21],
 skater:[15,1.53],cairn:[14,.92],bellows:[18,.95],narwhal:[13,1.04],
 tether:[15,1.03],vesicle:[19,.82],thistle:[14,1.44],stamen:[12,1.48],
 kiln:[17,.67],hoist:[16,.81],auger:[16,1.31],breaker:[17,.94],
 phantom:[18,1.32],orrery:[19,1.18],quasar:[14,1.07],eclipse:[18,.64],
 hound:[12,1.08],orb:[14,1.28],suit:[17,1.19],shell:[13,.73],
 spider:[15,1.24],leaper:[12,1.36],mirror:[14,.82],
 hive:[15,.82],warden:[13,1.18],morph:[19,1.37],
 cutter:[16,1.23],mortar:[17,.81],coil:[16,.96],
 shade:[18,1.12],scribe:[14,.67],maw:[13,.58],
 sentinel:[16,.69],mother:[18,.81],remnant:[12,.61],heart:[17,.58],horizon:[19,.63]
}
const foley = {
 blade:[20,.92,.89],hammer:[21,1,.91],twins:[22,1.19,.8],heavy:[21,.78,1],
 door:[23,.87,.84],resonance:[24,1,1],dash:[25,1.18,.87]
}
const lengths = [.48,.45,.47,.45,.51,.5,.53,.58,.45,.5,.7,.54,.75,.83,.73,.83,.89,.84,1.84,1.65,.66,1.08,.52,1.09,1.92,.32]
// Ten edited slots from a separate Sound session. The last two are short tails.
const kitLengths=[.896,.181,.207,.225,.47,1.055,1.875,.902,.67,.218]
const kitVoices={
 scatter:[0,.95,.94],plasma:[1,1.33,.67],load:[2,.91,.94],latched:[3,1,.98],
 disc:[4,1.08,.88],ready:[5,.82,.78],arrival:[6,.93,.93],lift:[7,.68,.67],
 shatter:[5,1.48,.67],rupture:[8,.86,.98],focus:[9,.91,.76],loss:[8,.49,.79]
}
const clamp = x => Math.max(0, Math.min(1, x))
const TAU = Math.PI * 2

// Спектр каждого эффекта складывается из механического удара, фильтрованного
// шума, резонанса корпуса и/или частотно-модулированной разрядки.
// Слой = [форма, Гц в начале, Гц в конце, сек, сила, задержка, атака].
// n — шум, m — металл, z — разряд, s — синус. Все частоты плавно меняются.
// Noise and short transients only. No added music.
export const sounds = {
  hatch:[['n',530,1620,.226,.173],['s',123,47,.245,.188],['n',1560,520,.066,.32,.182]],
  tapping:[['n',2100,271,.062,.27],['m',872,326,.117,.18],['n',1840,172,.067,.24,.167],['m',781,221,.105,.177,.17]],
  dogs:[['n',2150,271,.077,.27],['m',467,105,.136,.146],['s',115,38,.198,.257],['n',1632,362,.046,.2,.059]],
  seal:[['s',92,43,.136,.178],['n',1025,160,.097,.225]],
  metal:[['n',7232,1127,.119,.172],['s',1690,942,.061,.092]],
  plate:[['m',797,309,.124,.197],['n',5126,497,.171,.199]],
  fiber:[['n',789,205,.089,.215],['s',165,89,.103,.109]],
  spore:[['n',1091,194,.149,.253],['z',402,149,.051,.097,.029]],
  ice:[['n',4931,1955,.162,.126],['m',1830,782,.146,.119]],
  terminal:[['n',5720,801,.087,.107],['s',716,1094,.143,.193],['n',912,119,.095,.15,.115]],
  scatter:[['s',188,37,.45,.36],['n',7400,219,.21,.485],['z',341,86,.18,.21],['n',1090,50,.34,.61,.077]],
  plasma: [['z',1280,270,.091,.119],['s',423,157,.109,.154],['n',6460,1840,.048,.211],['s',231,120,.082,.135,.021]],
  disc:   [['m',289,862,.234,.159],['n',718,5894,.33,.31,0,.071],['z',1130,240,.29,.118,.074],['s',222,78,.361,.22]],
  boost:  [['s',132,46,.37,.31],['n',5200,279,.28,.238],['z',841,339,.106,.108,.053]],
  load:   [['n',1620,390,.174,.26],['m',470,128,.095,.15],['s',213,109,.14,.12,.064]],
  latched:[['s',230,164,.083,.15],['m',670,230,.094,.145,.024]],
  focus:  [['s',670,1190,.162,.178],['n',2380,5810,.122,.184],['s',1630,1610,.28,.11,.08]],
  pair:   [['s',612,846,.19,.139],['m',869,994,.36,.069,.094],['n',3200,861,.153,.187,.041]],
  ready:  [['s',593,611,.41,.162],['s',1190,1232,.48,.128,.081],['s',1820,1810,.417,.093,.149],['m',445,550,.34,.092]],
  lift:   [['s',153,480,.66,.28,0,.098],['n',732,7212,.73,.318,0,.19],['s',946,90,.298,.137,.42]],
  arrival:[['z',128,44,.89,.23],['s',77,43,1.38,.287],['n',1420,180,.647,.43,.115]],
  crit:   [['m',1230,860,.143,.174],['n',8360,2710,.106,.366],['z',490,86,.119,.136]],
  shatter:[['n',7520,963,.329,.421],['m',2170,1750,.275,.14],['s',178,51,.268,.24]],
  rupture:[['s',194,31,.84,.42],['z',146,46,.76,.29,.132],['n',5230,390,.541,.367],['m',233,347,.737,.098,.019]],
  loss:   [['s',241,86,1.27,.231],['m',394,173,1.46,.133,.123],['n',1394,181,1.03,.236,.19,.27]],
  finish: [['m',413,560,.732,.13],['s',171,345,1.31,.17,.12],['n',2110,3340,1.22,.177,.14,.33]],
  breach: [['n',472,7454,.37,.291,0,.067],['z',181,74,.481,.173],['s',916,514,.248,.197,.16]],
  rail:    [['n',8100,570,.136,.4],['m',2820,220,.312,.146],['s',183,32,.59,.423],['n',1610,270,.46,.38,.083],['z',890,42,.193,.18]],
  arc:     [['n',7500,2350,.181,.35],['z',1230,218,.143,.17],['z',448,80,.134,.21,.053],['n',4480,1560,.093,.26,.061]],
  gravity: [['z',85,184,.46,.24,0,.118],['s',162,39,.63,.36],['n',2070,110,.43,.28],['m',475,87,.47,.09]],
  rifle:   [['z',612,110,.087,.162],['s',239,79,.128,.21],['n',5320,1100,.077,.27],['m',1240,594,.058,.118,.049]],
  bio:     [['m',250,87,.218,.173],['n',1832,280,.174,.31],['z',187,336,.105,.15],['s',392,123,.214,.12,.064]],
  blade:   [['n',520,3970,.207,.28,0,.054],['m',684,232,.217,.105,.035]],
  edge9:   [['s',158,53,.122,.234],['n',3540,709,.091,.17],['m',1297,601,.163,.061,.009]],
  twins:   [['n',4315,1714,.123,.23],['m',620,1245,.249,.076,.067]],
  hammer:  [['n',333,2679,.272,.295,0,.049],['s',172,59,.413,.382,.207]],
  heavy:   [['n',438,2420,.385,.368,0,.053],['s',213,44,.595,.394,.221],['m',74,42,.668,.17,.225]],
  door:    [['m',301,108,.278,.219],['n',584,3906,.76,.223,.13,.243],['s',219,47,.457,.294,.758]],
  resonance:[['m',239,512,.69,.228,0,.176],['s',340,47,.88,.26],['n',1407,3652,.72,.161,.15,.198]],
  hit:     [['n',3480,1370,.077,.206],['m',907,486,.067,.088],['s',230,99,.085,.119]],
  armor:   [['n',3366,240,.29,.45],['m',297,194,.36,.25],['m',671,364,.169,.149,.061],['s',200,52,.27,.35]],
  shield:  [['s',483,644,.26,.157],['s',492,642,.32,.099],['z',124,218,.223,.126],['n',3219,641,.21,.214]],
  dash:    [['n',508,4600,.32,.49,0,.046],['n',3412,421,.363,.36,.052],['s',72,297,.32,.21],['s',119,48,.26,.22,.133]],
  warn:    [['s',815,748,.112,.166],['s',799,723,.113,.09],['s',815,742,.129,.137,.116]],
  boom:    [['s',105,32,.73,.331],['n',1402,97,.849,.618],['n',427,80,1.14,.694,.061],['m',126,37,.515,.142],['n',5278,754,.219,.164,.133],['n',2620,257,.357,.191,.236]],
  reward:  [['m',1039,1046,.159,.119],['s',517,523,.51,.138],['s',782,785,.55,.139,.058],['s',1310,1317,.527,.084,.144],['n',4441,2485,.527,.064,0,.091]],
  ui:      [['s',904,836,.069,.118],['m',244,178,.084,.098],['n',6338,3647,.027,.093]],
  phase:   [['m',146,113,.978,.29,0,.133],['s',74,52,1.12,.397],['z',259,458,.61,.143,.07,.092],['n',479,3806,.541,.26,.16,.168],['s',427,321,.377,.119,.479]],
  active:  [['n',295,3567,.52,.33,0,.117],['z',91,382,.426,.207,0,.083],['s',295,68,.59,.29,.062],['m',405,652,.549,.1,.047,.097]],
 }
const spacing = {terminal:.37,tapping:.42,hatch:.19,dogs:.24,seal:.25,metal:.129,boost:.09,crit:.108,load:.24,latched:.21,focus:.31,ready:1,pair:.27,arrival:.58,shatter:.24,rupture:.61,lift:.76,finish:.35,loss:.61,warn:.86,step:.147,monsterStep:.332,monster:.43,boss:.6,boom:.13,hit:.083,armor:.128,shield:.133,phase:.67,reward:.23,door:.69}
const exact = new Set(['warn','reward','ui','door','resonance','ready','load','latched','focus','lift','pair','loss','finish','breach'])
const rate = 24000

// Однократный синтез при первом использовании. Контекст ресемплирует буферы.
// Для шума и мелких отличий атак используется отдельное состояние от симуляции.
function synth(ctx, layers) {
  const size = Math.ceil(rate*Math.max(...layers.map(l => l[3]+(l[5]||0))))
  const b = ctx.createBuffer(1,size,rate), pcm = b.getChannelData(0)
  for(const [shape,f0,f1,len,gain,delay=0,attack=.0018] of layers) {
    const n = Math.round(len*rate), base = Math.round(delay*rate)
    const start = f0/rate, slope = (f1/rate-start)/n
    let phase = 0, filter = 0, dc = 0
    for(let i=0; i<n; i++) {
      const t = i/n, step = start+slope*i
      phase += TAU*step
      let v
      if(shape==='n') {
        filter += Math.min(.94,4*step) * (2*Math.random()-1-filter)
        dc += .027*(filter-dc)
        v = filter-dc
      } else if(shape==='m') {
        v = .56*Math.sin(phase)+.29*Math.sin(2.32*phase)+.15*Math.sin(3.91*phase)
      } else if(shape==='z') {
        v = Math.sin(phase + 2.4*(1-t)*Math.sin(phase*1.467))
      } else v = Math.sin(phase)
      const env = Math.min(1,i/(rate*attack))*(1-t)*(1-t)
      pcm[base+i] += v*env*gain
    }
  }
  for(let i=0; i<size; i++) pcm[i] = Math.tanh(pcm[i])
  return b
}

// Короткие отражения от стенок шлема. Общий свёрточный фильтр на шине
// эффектов, без хвостов обратной связи и дополнительных источников для пули.
function visor(c,src,dst) {
  const b = c.createBuffer(2,Math.round(c.sampleRate*.32),c.sampleRate)
  for(let channel=0;channel<2;channel++) {
    const out = b.getChannelData(channel)
    let v = 0
    for(let i=0;i<out.length;i++) {
      const t = i/c.sampleRate
      v += .425*(Math.random()*2-1-v)
      out[i] = v*Math.min(1,Math.max(0,(t-.012)*150))*Math.exp(-t*18)
    }
  }
  const convolver = c.createConvolver(), level = c.createGain()
  convolver.buffer = b
  level.gain.value = .52
  src.connect(convolver).connect(level).connect(dst)
}

function approach(param,value,t,tc=.032) {
  if(param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t)
  else param.cancelScheduledValues(t)
  param.setTargetAtTime(value,t,tc)
  param.setValueAtTime(value,t+tc*7)
}
function fadeOut(track,t) {
  if(!track) return
  approach(track.gain.gain,0,t,.137)
  track.src.stop(t+.94)
}

// В каждом канале играет одна петля. Уже декодирующийся ответ нельзя
// прервать, поэтому после await нужно повторно проверить сигнал отмены.
class Loop {
  constructor(ctx,target) {
    this.ctx = ctx
    this.target = target
    this.track = null
    this.loading = null
    this.live = new Set()
  }
  retire(t) {
    // At most one old source needs the full crossfade during fast screen changes.
    for(const src of this.live) if(src!==this.track?.src) src.stop(t+.017)
    fadeOut(this.track,t)
    this.track=null
  }
  use(key) {
    if(this.loading?.key===key) return
    this.loading?.controller.abort()
    this.loading = null
    if(!key) {
      if(this.track)this.retire(this.ctx.currentTime)
    } else if(this.track?.key!==key) this.load(key)
  }
  async load(key) {
    const controller = new AbortController()
    const c = this.ctx
    this.loading = {controller,key}
    try {
      const url = new URL('../assets/audio/'+key+'.ogg',import.meta.url)
      const res = await fetch(url,{signal:controller.signal})
      if(!res.ok) throw Error('HTTP '+res.status)
      const buf = await c.decodeAudioData(await res.arrayBuffer())
      if(controller.signal.aborted) return
      // Кодек может дать небольшой разрыв формы волны на границе петли.
      // Снимаем смещение на первых 2 мс без общей потери громкости.
      for(let channel=0;channel<buf.numberOfChannels;channel++) {
        const a = buf.getChannelData(channel), n = Math.round(buf.sampleRate*.002)
        const offset = a.at(-1)-a[0]
        for(let i=0;i<n;i++) a[i] += offset*(1-i/n)**2
      }
      const t = c.currentTime
      this.retire(t)
      const src = c.createBufferSource(), gain = c.createGain()
      src.buffer = buf
      src.loop = true
      src.connect(gain).connect(this.target)
      this.live.add(src)
      src.onended = () => { this.live.delete(src);src.disconnect(); gain.disconnect() }
      gain.gain.value = 0
      gain.gain.linearRampToValueAtTime(1,t+.56)
      src.start(t)
      this.track = {key,src,gain}
    } catch(err) {
      if(!controller.signal.aborted) {
        this.retire(c.currentTime)
        console.warn('Не удалось загрузить звук',key,err.message)
      }
    } finally {
      if(this.loading?.controller===controller) this.loading = null
    }
  }
}

const priority=new Set(['warn','phase','ready','arrival','resonance','loss','finish','boss','door','breach','shield','armor','focus','latched','reward'])
const background=new Set(['step','monsterStep','metal','seal','hit','boom'])
const attacks=new Set(['blade','hammer','twins','heavy','rifle','rail','scatter','arc','gravity','plasma','bio','disc','edge9'])
// Shorten the competing bed only. Reserve the top four voices for warnings
// and feedback. Do not let a distant impact steal the next nearby hit.
export function effectLevel(group,count,critical,attack){
 const pressure=clamp((count-5)/13)
 if(priority.has(group))return 1
 if(group==='step'||group==='monsterStep')return (critical?.4:attack?.59:1)*(1-.44*pressure)
 if(background.has(group))return (critical?.64:.91)*(1-.39*pressure)
 if(attacks.has(group))return (critical?.81:.96)*(1-.22*pressure)
 return (critical?.81:1)*(1-.16*pressure)
}
export function voiceLimit(group){return priority.has(group)?28:background.has(group)?18:24}
export function localSound(source,listener,yaw=.41){
 if(!source||!listener)return
 const x=source.x-listener.x,z=source.z-listener.z
 if(!Number.isFinite(x+z))return
 const range=Math.hypot(x,z),dx=x*Math.cos(yaw)-z*Math.sin(yaw)
 return {pan:.87*dx/(2.85+range),gain:1/(1+.066*Math.max(0,range-2.5))}
}
export class AudioBus {
  constructor() {
    this.levels = {master:.55,music:.48,sfx:.58,ambient:.4}
    this.foot = this.claw = 0
    this.name = 'menu'
    this.sector = 0
    this.paused = false
    this.voices = 0
    this.last = new Map()
    this.cache = new Map()
    this.phase = 0
  }
  unlock() {
    if(this.failed) return
    if(!this.ctx) {
      try {
        const c = this.ctx = new AudioContext({latencyHint:'interactive'})
        const master = this.master = c.createGain()
        this.fx = c.createGain()
        this.music = c.createGain()
        this.filter = c.createBiquadFilter()
        this.filter.type = 'lowpass'
        this.filter.Q.value = -.5
        const limiter = c.createDynamicsCompressor()
        limiter.threshold.value = -9
        limiter.knee.value = 6
        limiter.ratio.value = 8
        limiter.attack.value = .002
        limiter.release.value = .18
        this.music.connect(this.filter).connect(limiter)
        this.fx.connect(limiter)
        visor(c,this.fx,limiter)
        this.air = c.createGain()
        this.air.connect(limiter)
        this.ambience = new Loop(c,this.air)
        this.score = new Loop(c,this.music)
        limiter.connect(master).connect(c.destination)
        master.gain.value = this.music.gain.value = this.fx.gain.value = this.air.gain.value = 0
        this.loadFoley('foley','samples')
        this.loadFoley('salvo','kit')
        this.set({})
        this.scene(this.name,this.sector)
      } catch {
        this.failed = true
        return
      }
    }
    if(this.ctx.state !== 'running') this.ctx.resume().catch(()=>{})
  }
  set(values) {
    for(const key of Object.keys(this.levels)) {
      if(Number.isFinite(values[key])) this.levels[key] = clamp(values[key])
    }
    if(!this.ctx || this.failed) return
    const t = this.ctx.currentTime, {master,music,sfx} = this.levels
    const map = this.name === 'map' || this.cleared
    approach(this.master.gain, master*.81,t)
    approach(this.fx.gain, sfx*.82,t)
    approach(this.air.gain,this.levels.ambient*(this.paused ? .03 : map ? .28 : .18),t,.12)
    approach(this.music.gain,music*(this.paused ? .151 : map ? .42 : .74),t,.077)
    approach(this.filter.frequency,this.paused?590:map?1430:19000,t,.14)
  }
  pause(duck) {
    if(this.paused === !!duck) return
    this.paused = !!duck
    this.set({})
  }
  scene(name,sector=0) {
    const changed = this.name !== name || this.sector !== sector
    this.name = name
    this.sector = sectorTracks[sector] ? sector : 0
    if(!this.ctx || this.failed) return
    if(changed) {
      this.phase = 0
      this.cleared = false
      this.set({})
      if(name==='boss') this.play('warn')
      if(name==='breach')this.play('breach')
    }
    const key = name==='map'||name==='battle' ? sectorTracks[this.sector]
      : name==='boss' ? bossTracks[this.sector] : ['hangar','victory','survey','breach'].includes(name) ? name : 'menu'
    this.score.use(key)
    const inSector = ['map','battle','boss','survey','breach'].includes(name)
    this.ambience.use(inSector ? 'air-'+sectorTracks[this.sector] : null)
  }
  async loadFoley(file,bank) {
    try {
      const url = new URL('../assets/audio/'+file+'.ogg',import.meta.url)
      const res = await fetch(url)
      if(!res.ok) throw Error('HTTP '+res.status)
      this[bank] = await this.ctx.decodeAudioData(await res.arrayBuffer())
    } catch(err) { console.warn('Недоступны шумовые эффекты',err.message) }
  }
  emit(buffer,rate,level,clip,delay=0,space,cap=28) {
    if(!buffer || this.voices>=cap) return
    const c=this.ctx, src=c.createBufferSource(), gain=c.createGain()
    src.buffer=buffer
    src.playbackRate.value=rate
    gain.gain.value=level*(space?.gain??1)
    src.connect(gain)
    let pan
    // Keep the constant-power path at the centre too. Bypassing the
    // panner for a mono source at pan=0 doubles its stereo energy.
    if(space&&c.createStereoPanner){
      pan=c.createStereoPanner();pan.pan.value=space.pan
      gain.connect(pan).connect(this.fx)
    }else gain.connect(this.fx)
    this.voices++
    src.onended=()=>{src.disconnect();gain.disconnect();pan?.disconnect();this.voices--}
    if(clip==null) src.start(c.currentTime+delay)
    else src.start(c.currentTime+delay,clip*2,(buffer===this.kit?kitLengths:lengths)[clip])
  }
  play(name,space,variant) {
    const c = this.ctx
    if(name==='door') {this.cleared=true;this.set({})}
    if(!c || this.failed || c.state!=='running' || !this.levels.master || !this.levels.sfx || typeof name!=='string') return
    if(this.paused && name!=='ui'&&name!=='arrival') return
    const creature=name.startsWith('mob:') ? name.slice(4) : name==='monster'?'hound':''
    const boss = creature==='sentinel'||bossTracks.includes(creature)
    const group = creature ? (boss?'boss':'monster') : name
    const t = c.currentTime
    const cap=voiceLimit(group)
    const nearby=group==='hit'&&(space?.gain??1)>.86
    const since=t-(this.last.get(group)??-10)
    if(this.voices>=cap||since<(nearby&&this.farHit?.044:spacing[group]||.046))return
    if(group==='hit')this.farHit=!nearby
    if(priority.has(group))this.priorityUntil=t+.21
    if(attacks.has(group))this.attackUntil=t+.106
    const level=effectLevel(group,this.voices,t<this.priorityUntil,t<this.attackUntil)
    const emit=(bank,power,v,index,delay=0)=>this.emit(bank,power,v*level,index,delay,space,cap)
    if(name==='hit'&&['metal','plate','fiber','ice','spore'].includes(variant))name=variant
    const pitch=exact.has(name)?1:.94+Math.random()*.12
    this.last.set(group,t)
    if(creature) {
      const [slot,rate]=monsterClips[creature]||monsterClips.hound
      emit(this.samples,rate*pitch,boss ? .75 : .46,slot)
      return
    }
    if(name==='step'||name==='monsterStep') {
      const player=name==='step'
      const slot=player?this.sector*2+(this.foot++%2):10+(this.claw++%2)
      emit(this.samples,pitch*(player?1.32:1.04),player ? .31 : .285,slot)
      return
    }
    if(!Object.hasOwn(sounds,name)) return
    if(!this.cache.has(name)) this.cache.set(name,synth(c,sounds[name]))
    if(Object.hasOwn(kitVoices,name)){
      const [slot,r,v]=kitVoices[name]
      emit(this.kit,r*pitch,v,slot)
    }
    if(Object.hasOwn(foley,name)) {
      const [slot,r,v]=foley[name]
      emit(this.samples,r*pitch,v,slot,name==='hammer' ? .192 : name==='heavy' ? .214 : 0)
    }
    const rate=name==='phase' ? .82+this.sector*.062+Math.min(3,this.phase++)*.128 : pitch
    if(name==='hatch'){
      const heavy=variant===5||variant===2||variant===4
      // Match the hydraulic tail to each motor. Freight rolls, the
      // isolation lock vents faster, the guardian's leaf settles last.
      const valve=[1.22,1.34,.86,1.45,.95,.79][variant]||1.22
      emit(this.samples,valve,heavy?.41:.26,23)
      emit(this.cache.get(name),[1.05,1.18,.79,1.29,.89,.73][variant]||1,heavy?1.13:.88)
    }else if(name==='tapping')emit(this.cache.get(name),variant==='coil'?.82:1.168,.91)
    else if(name==='dogs')emit(this.cache.get(name),variant===5?.811:variant===2?.935:1.168,.749)
    else if(name==='seal')emit(this.cache.get(name),[1.21,.96,.78,1.16,.85,.66][variant]||1,.69)
    else emit(this.cache.get(name),rate,name==='boom'?.65:name==='plasma'?.76:1)
  }
}
