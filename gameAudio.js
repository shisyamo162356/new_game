// BGMはローカル素材、効果音はゲーム内で合成する。
const soundtrack = {
  title: new Audio("audio/title-theme.mp3"),
  normal: new Audio("audio/necropolis.mp3"),
  boss: new Audio("audio/desire-drive.mp3"),
  stage2Normal: new Audio("audio/karakuri-spirits-meikai.mp3"),
  stage2Boss: new Audio("audio/pure-furies.mp3"),
  another: new Audio("audio/another-boss.mp3")
};
const volumeKey="stompRush2.audio.v1";
const volume={bgm:26,se:100};
try {
  const saved=JSON.parse(localStorage.getItem(volumeKey));
  for(const key of Object.keys(volume)) if(Number.isFinite(saved?.[key])) volume[key]=Math.min(100,Math.max(0,Math.round(saved[key])));
}catch{}
for (const track of Object.values(soundtrack)) {
  track.loop = true;
  track.volume = volume.bgm/100;
  track.preload = "auto";
}
const audioButton = document.getElementById("audioToggle");
let audioEnabled = true, audioUnlocked = false, currentMusic = null, soundContext = null;
let musicIntent = "";
let anotherBattleMusic = false;
function setAnotherBattleMusic(on){
  if(anotherBattleMusic===on)return;
  anotherBattleMusic=on;musicIntent="";
  if(on)unlockGameAudio();
  else syncGameAudio();
}
let replayPreviewPlaying=false;
const replayPreviewVideo=document.getElementById("replayVideo");
function setReplayPreviewPlaying(playing){
  if(replayPreviewPlaying===playing)return;
  replayPreviewPlaying=playing;
  if(playing)currentMusic?.pause();
  else{musicIntent="";syncGameAudio();}
}
replayPreviewVideo?.addEventListener("play",()=>setReplayPreviewPlaying(true));
for(const type of ["pause","ended","emptied","error"])
  replayPreviewVideo?.addEventListener(type,()=>setReplayPreviewPlaying(false));
let sfxBus = null, sfxMaster = null;
// Record the two game buses only. Never access microphones or system output.
let replayAudioMix=null,replayMusicGain=null;
const replayMusicInputs=new Map();
function replayAttachMusic(track){
  if(replayMusicInputs.has(track))return;
  try{
    const capture=track.captureStream?.()??track.mozCaptureStream?.();
    if(!capture)return;
    let input=null;
    const refresh=()=>{
      input?.disconnect();input=null;
      if(!capture.getAudioTracks().length)return;
      try{input=soundContext.createMediaStreamSource(capture);input.connect(replayMusicGain);}catch{}
    };
    capture.addEventListener("addtrack",refresh);
    capture.addEventListener("removetrack",refresh);
    replayMusicInputs.set(track,capture);
    refresh();
  }catch{}
}
function gameReplayAudioTrack(){
  if(!soundContext||typeof soundContext.createMediaStreamDestination!=="function")return null;
  try{
    if(!replayAudioMix){
      replayAudioMix=soundContext.createMediaStreamDestination();
      initSfxBus();
      sfxMaster.connect(replayAudioMix);
      replayMusicGain=soundContext.createGain();
      replayMusicGain.gain.value=volume.bgm/100;
      replayMusicGain.connect(replayAudioMix);
      // The media capture tap is before the element's volume control. Its
      // corresponding mix gain applies the same setting to the recording.
      for(const track of Object.values(soundtrack))if(track!==soundtrack.title)replayAttachMusic(track);
    }
    return replayAudioMix.stream.getAudioTracks()[0]?.clone()??null;
  }catch{return null;}
}
const lastSfx = {};
const sfx = {
  anotherLetter:    ["square",610,475,.033,.035,.023],
  anotherLetterHigh:["triangle",880,680,.037,.045,.023],
  anotherCollapse: ["sawtooth",232,46,1.10,.17,.40],
  anotherClear:    ["sine",466,1397,.68,.22,.30],
  playerHit:    ["triangle",320,82,.19,.22,.10],
  graze:        ["sine",1870,2480,.055,.071,.070],
  shot:         ["triangle", 480, 290, .055, .05, .060],
  wave:         ["square",  590, 270, .09, .125, .100],
  frenzy:       ["square",  890, 410, .095, .150, .100],
  reflect:      ["sine",    720, 1600,.14, .26, .065],
  enemyReflect: ["triangle",980, 345, .16, .23, .065],
  stomp:        ["triangle",155, 55,  .13,  .14,  .065],
  bomb:         ["sine",    360, 75,  .29,  .20,  .150],
  heal:         ["sine",    410, 1060,.22,  .21,  .100],
  shieldOn:     ["sine",    520, 880, .095, .17,  .075],
  shieldOff:    ["triangle",520, 310,.095, .14,  .075],
  chargeLow:    ["triangle",200, 350,.16,  .19,  .090],
  chargeMid:    ["triangle",350, 590,.18,  .19,  .090],
  chargeHigh:   ["triangle",570, 930,.21,  .21,  .090],
  laserWarning: ["sine",    420, 710,.13,  .18,  .085],
  laserStop:    ["sawtooth",830, 190,.29,  .115, .10],
  laserMove:    ["triangle",320,1450,.26,  .21,  .10],
  finishCharge: ["triangle",220, 460,.20,  .19,  .026],
  survivalAlarm:["sawtooth",320, 675,.34,  .18,  .100],
  anotherSpin:  ["triangle",1140,1650,.06,.12,.067],
  anotherOrb:   ["sine",205,66,.24,.27,.16],
  pawBell:      ["sine",1397,1388,.40,.23,.16],
  pawBellOvertone:["sine",3470,3410,.145,.10,.16],
  anotherBellShangLow:["sine",1630,1535,.17,.113,.073],
  anotherBellShangHigh:["triangle",2670,2440,.12,.052,.073],
  anotherRedShot:["triangle",486,294,.075,.128,.087],
  anotherGoldShot:["sine",1410,842,.083,.133,.087],
  anotherGapPulse:["triangle",1190,860,.048,.088,.071],
  anotherTailShot:["triangle",805,355,.105,.105,.121],
  anotherPaperShot:["triangle",1880,710,.067,.085,.090],
  anotherLeafShot:["sine",526,323,.095,.085,.095],
  anotherLightShot:["sine",1695,1480,.092,.095,.104],
  anotherGlyphShot:["triangle",1130,490,.095,.111,.13],
  anotherPawPunch:["triangle",202,88,.13,.132,.13]
};

const titleAudioStatus=document.getElementById("titleAudioStatus");
let titleState="ready",musicAttempt=0;
function syncAudioLabel(){
  const waiting=gameState==="title"&&titleState!=="playing";
  const retry=waiting&&["ready","blocked","error"].includes(titleState);
  audioButton.textContent=!audioEnabled?"♪ 音をオン":retry?"♪ 音を鳴らす":!audioUnlocked&&waiting?"♪ 音を鳴らす":"♪ 音 ON";
  audioButton.setAttribute("aria-pressed",String(audioEnabled&&!retry&&(audioUnlocked||titleState==="playing")));
  const message=!audioEnabled?"音はオフです。":volume.bgm===0?"BGM音量が0%です。オプションで調整できます。":
    titleState==="playing"?(anotherBattleMusic?"♫ アナザー戦闘BGM 再生中":"♫ タイトルBGM 再生中"):titleState==="error"?"BGMを読み込めません。♪ 音を鳴らす で再試行できます。":
    titleState==="loading"?"BGMを準備中…":"♪ 音を鳴らす、または最初のキー・クリックでBGMが流れます。";
  if(titleAudioStatus.textContent!==message)titleAudioStatus.textContent=message;
}
function unlockGameAudio() {
  if (document.body.dataset.boot==="pending" || !audioEnabled) return;
  audioUnlocked = true;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!soundContext && AudioEngine) soundContext = new AudioEngine();
  if (soundContext?.state === "suspended") soundContext.resume().catch(() => {});
  if(gameState==="title"&&["ready","blocked","error"].includes(titleState)) {
    if(titleState==="error")(anotherBattleMusic?soundtrack.another:soundtrack.title).load();
    musicIntent="";
  }else if (!currentMusic || currentMusic.paused) musicIntent = "";
  syncGameAudio();
}
function syncGameAudio() {
  if(document.body.dataset.boot==="pending"||replayPreviewPlaying)return;
  const onTitle=gameState==="title"&&!document.hidden;
  const battle = gameState==="play" || gameState==="pause";
  const wanted=audioEnabled?(onTitle?(anotherBattleMusic?"another":"title"):audioUnlocked&&battle
    ?(activeStage===ANOTHER_STAGE?"another":activeStage===2?(round===IMPACT_OPPONENTS.length?"stage2Boss":"stage2Normal"):(round===ENEMY_TYPES.length?"boss":"normal")):""):"";
  const intent = wanted + "/" + gameState;
  if (intent === musicIntent) return;
  musicIntent = intent;
  const ticket=++musicAttempt;
  const next = wanted ? soundtrack[wanted] : null;
  if (next !== currentMusic) {
    if (currentMusic) { currentMusic.pause(); currentMusic.currentTime = 0; }
    currentMusic = next;
  }
  if(onTitle&&(wanted==="title"||wanted==="another")){
    titleState=next.paused?"loading":"playing";
    next.play().then(()=>{
      if(ticket===musicAttempt){titleState="playing";syncAudioLabel();}
    }).catch(err=>{
      if(ticket===musicAttempt){
        titleState=err.name==="NotAllowedError"||err.name==="AbortError"?"blocked":"error";
        syncAudioLabel();
      }
    });
  }else{
    titleState="ready";
    if(gameState==="play")currentMusic?.play().catch(()=>{});
    else currentMusic?.pause();
  }
  syncAudioLabel();
}
function playSfx(name, level=0) {
  if (!audioEnabled || volume.se === 0 || soundContext?.state !== "running") return;
  const preset=Object.hasOwn(sfx,name)?sfx[name]:null;
  if(!preset)return; // A missing effect must not stop the animation loop.
  const [wave, start, end, duration, baseVolume, gap] = preset;
  const now=soundContext.currentTime;
  if (now - (lastSfx[name] ?? -Infinity) < gap) return;
  lastSfx[name] = now;
  const options=typeof level==="object"?level:null;
  const t=now+Math.max(0,Math.min(.16,options?.delay??0));
  const scalar=Math.max(.01,Math.min(1.5,options?.volume??1));
  level=options?0:level;
  const osc = soundContext.createOscillator();
  const gain = soundContext.createGain();
  osc.type = wave;
  const pitch=name==="finishCharge" ? 2**(level*2.05) : name==="survivalAlarm" ? 1+level*.5 : 1;
  osc.frequency.setValueAtTime(start*pitch,t);
  osc.frequency.exponentialRampToValueAtTime(end*pitch,t+duration);
  gain.gain.setValueAtTime(.001,t);
  gain.gain.linearRampToValueAtTime(baseVolume*scalar*(name==="finishCharge" ? .7+level*.55 : 1),t+.007);
  gain.gain.exponentialRampToValueAtTime(.001,t+duration);
  osc.connect(gain);
  initSfxBus();
  gain.connect(sfxBus);
  osc.start(t);
  osc.stop(t+duration+.008);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); };
}


function playParrySfx(chain=1) {
  if (!audioEnabled || volume.se===0 || soundContext?.state!=="running") return;
  initSfxBus();
  const t=soundContext.currentTime;
  const lift=2**(Math.min(4,chain-1)/12);
  const voices=[
    ["triangle",1940,542,.092,0,.21,-.24],
    ["sine",166,58,.152,0,.22,0],
    ["sine",940,1770,.125,.035,.095,.27],
    ["sine",430,620,.30,.056,.15,0],
    ["triangle",645,930,.26,.078,.10,-.42],
    ["sine",860,1240,.34,.100,.105,.42],
    ["sine",1345,1740,.32,.132,.064,.24],
  ];
  for(const [type,f0,f1,len,delay,amp,pan] of voices){
    const start=t+delay,end=start+len;
    const osc=soundContext.createOscillator(),gain=soundContext.createGain();
    const stereo=soundContext.createStereoPanner?.();
    osc.type=type;
    osc.frequency.setValueAtTime(f0*lift,start);
    osc.frequency.exponentialRampToValueAtTime(f1*lift,end);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(amp,start+(delay?.016:.004));
    gain.gain.exponentialRampToValueAtTime(.0001,end);
    osc.connect(gain);
    if(stereo){stereo.pan.value=pan;gain.connect(stereo);stereo.connect(sfxBus);}
    else gain.connect(sfxBus);
    osc.start(start);osc.stop(end+.006);
    osc.onended=()=>{osc.disconnect();gain.disconnect();stereo?.disconnect();};
  }
}

// A small set of original synthesized shots, not sampled game audio.
// Mix each pellet's short voice into one buffer per frame so dense volleys
// keep their individual transients without creating hundreds of audio nodes.
const stage2Shots=[];
let stage2VoiceCache=null;
function queueStage2Shot(kind="danmaku",count=1){
  if(activeStage!==2||!audioEnabled||volume.se===0||soundContext?.state!=="running")return;
  for(let i=0;i<count&&stage2Shots.length<320;i++)stage2Shots.push(kind);
}
function initSfxBus(){
  if(sfxBus)return;
  sfxBus=soundContext.createDynamicsCompressor();
  sfxBus.threshold.value=-13;sfxBus.ratio.value=7;
  sfxMaster=soundContext.createGain();
  sfxMaster.gain.value=volume.se/100;
  sfxBus.connect(sfxMaster);sfxMaster.connect(soundContext.destination);
}
function buildStage2Voice(kind,i,rate){
  const band=kind==="laser"?1.38:kind==="ofuda"?.81:kind==="sweep"?1.10:kind==="quiet"?.69:1;
  const dt=1/rate,len=Math.ceil((kind==="laser"?.110:.059)*rate);
  const voice=new Float32Array(len),pitch=band*(.91+i*.043);
  let phase=0,rng=1237+i*9133;
  for(let n=0;n<len;n++){
    const t=n*dt,freq=(465+1060*Math.exp(-t*52))*pitch;
    phase+=2*Math.PI*freq*dt;
    rng=(Math.imul(rng,1664525)+1013904223)|0;
    const noise=(rng/2147483648);
    const env=Math.min(1,t*930)*Math.exp(-t*(kind==="laser"?33:64));
    voice[n]=env*(.71*Math.sin(phase+.55*Math.sin(phase*2.13))+.22*Math.sin(phase*1.63))
      +.15*noise*Math.exp(-t*390)*Math.min(1,t*1450);
  }
  return voice;
}
function flushStage2Shots(){
  if(!stage2Shots.length)return;
  if(activeStage!==2||!audioEnabled||volume.se===0||soundContext?.state!=="running"){stage2Shots.length=0;return;}
  const count=stage2Shots.length,rate=soundContext.sampleRate;
  const cap=Math.round(rate*.041),stride=Math.round(rate*.00155),length=Math.round(rate*.116)+cap;
  const buffer=soundContext.createBuffer(2,length,rate);
  const l=buffer.getChannelData(0),r=buffer.getChannelData(1),gain=.235/Math.pow(Math.max(1,count),.56);
  stage2VoiceCache??=new Map();
  for(let i=0;i<count;i++){
    const kind=stage2Shots[i],seed=i%6;
    const key=kind+seed;
    if(!stage2VoiceCache.has(key))stage2VoiceCache.set(key,buildStage2Voice(kind,seed,rate));
    const v=stage2VoiceCache.get(key),at=Math.min(i*stride,cap-(i%13)*19),offset=Math.max(0,at);
    const level=kind==="quiet"?.61:kind==="laser"?1.13:1,pan=(i*7%17)/16;
    const a=gain*level*(.84-.18*pan),b=gain*level*(.66+.18*pan);
    for(let j=0;j<v.length;j++){l[offset+j]+=v[j]*a;r[offset+j]+=v[j]*b;}
  }
  stage2Shots.length=0;
  initSfxBus();const source=soundContext.createBufferSource();
  source.buffer=buffer;source.connect(sfxBus);source.onended=()=>source.disconnect();source.start();
}


const MENU_SOUNDS={
  levelUp:[["triangle",520,635,0,.10,.094],["sine",785,990,.066,.15,.11],["sine",1047,1319,.135,.22,.09]],
  boot:[["triangle",294,392,0,.12,.085],["triangle",440,587,.095,.13,.095],["sine",784,1175,.210,.17,.095]],
  move:[["square",630,840,0,.034,.045]],
  adjust:[["triangle",730,950,0,.045,.064]],
  confirm:[["triangle",548,660,0,.082,.11],["sine",925,1280,.043,.112,.095]],
  back:[["triangle",672,590,0,.070,.09],["sine",455,338,.033,.102,.080]],
  launch:[["triangle",355,640,0,.085,.10],["square",642,900,.058,.078,.055],["sine",1180,1610,.115,.116,.10]],
  pause:[["triangle",695,440,0,.092,.095],["sine",372,255,.050,.110,.090]],
  recover:[["sine",330,493,0,.17,.17],["triangle",659,838,.043,.18,.13],
    ["sine",987,1319,.088,.20,.13],["sine",1319,1650,.141,.21,.10]],
  siphon:[["sine",438,587,0,.095,.105],["triangle",660,883,.047,.128,.085]],
};
function playMenuCue(kind){
  if(!audioEnabled||volume.se===0||!audioUnlocked||!soundContext)return;
  if(soundContext.state==="suspended"){
    const since=performance.now();
    soundContext.resume().then(()=>{if(performance.now()-since<350&&soundContext.state==="running")playMenuCue(kind);}).catch(()=>{});
    return;
  }
  if(soundContext.state!=="running"||!Object.hasOwn(MENU_SOUNDS,kind))return;
  const t=soundContext.currentTime;
  if(kind!=="recover"&&kind!=="siphon"){
    if(t-(lastSfx["ui:"+kind]??-Infinity)<(kind==="move"?.046:.039))return;
    lastSfx["ui:"+kind]=t;
  }
  initSfxBus();
  for(const [type,from,to,offset,duration,level] of MENU_SOUNDS[kind]){
    const start=t+offset,end=start+duration;
    const osc=soundContext.createOscillator(),gain=soundContext.createGain();
    osc.type=type;osc.frequency.setValueAtTime(from,start);
    osc.frequency.exponentialRampToValueAtTime(to,end);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(level,start+.004);
    gain.gain.exponentialRampToValueAtTime(.0001,end);
    osc.connect(gain);gain.connect(sfxBus);osc.start(start);osc.stop(end+.004);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
}
const menuControls="#campaignDeck button,#campaignDeck a[href],#campaignDeck input,#campaignDeck select,#pauseActions button,#pauseActions input,#resultActions button";
let menuPointerAt=-Infinity;
const lastSliderBucket=new WeakMap();
function currentMenuControl(target){
  const el=target?.closest?.(menuControls);
  return el&&!el.disabled&&!el.closest("[hidden]")?el:null;
}
document.addEventListener("pointerdown",()=>{menuPointerAt=performance.now();},true);
document.addEventListener("focusin",e=>{
  const el=currentMenuControl(e.target);
  if(!el||performance.now()-menuPointerAt<130)return;
  playMenuCue("move");
});
document.addEventListener("click",e=>{
  const el=currentMenuControl(e.target);
  if(!el||!el.matches('button,a[href]')||el.matches("#soundSample,#pauseSoundSample,#pauseResume"))return;
  if(el.matches("[data-ship],#shipPrev,#shipNext,#stagePrev,#stageNext")){
    playMenuCue("move");return;
  }
  if(el.matches("#launchShip,#resultRetry")){playMenuCue("launch");return;}
  if(el.matches("#pauseTitle,#resultStages,.deck-heading [data-route]")){playMenuCue("back");return;}
  playMenuCue("confirm");
},true);
document.addEventListener("change",e=>{
  const el=currentMenuControl(e.target);
  if(el?.matches('select,input[type="checkbox"]'))playMenuCue("adjust");
});
document.addEventListener("input",e=>{
  const el=currentMenuControl(e.target);
  if(!el?.matches('input[type="range"]'))return;
  const v=el.valueAsNumber,k=Math.floor(v/5);
  if(lastSliderBucket.get(el)===k&&v!==0&&v!==100)return;
  lastSliderBucket.set(el,k);playMenuCue("adjust");
});


for (const kind of ["keydown","pointerdown","click"]) document.addEventListener(kind,e=>{
  // The dedicated button handles its own first activation; bubbling input
  // must not start the track and then interpret that same click as mute.
  if(e.target===audioButton||e.target?.closest?.("#audioToggle"))return;
  if(kind==="click"&&!e.isTrusted&&audioUnlocked)return;
  unlockGameAudio();
},true);
audioButton.addEventListener("click",()=>{
  const needsStart=gameState==="title"&&titleState!=="playing";
  if(!audioEnabled||needsStart||!audioUnlocked&&titleState!=="playing"){
    audioEnabled=true;unlockGameAudio();playMenuCue("confirm");
  }else{
    audioEnabled=false;musicIntent="";syncGameAudio();
  }
  syncAudioLabel();
});
document.addEventListener("visibilitychange",syncGameAudio);
window.addEventListener("pageshow",syncGameAudio);
document.addEventListener("DOMContentLoaded",syncGameAudio);

for(const [key,ids] of Object.entries({bgm:["bgm","pauseBgm"],se:["se","pauseSe"]})){
  const controls=ids.map(id=>[document.getElementById(id+"Volume"),document.getElementById(id+"Value")]);
  const refresh=()=>{
    for(const [slider,output] of controls){
      slider.value=String(volume[key]);
      output.value=volume[key]+"%";
      slider.setAttribute("aria-valuetext",output.value);
    }
  };
  refresh();
  for(const [slider] of controls)slider.addEventListener("input",()=>{
    volume[key]=slider.valueAsNumber;
    refresh();
    if(key==="bgm"){
      for(const track of Object.values(soundtrack))track.volume=volume.bgm/100;
      if(replayMusicGain)replayMusicGain.gain.value=volume.bgm/100;
      syncAudioLabel();
    }
    if(key==="se"&&sfxMaster)sfxMaster.gain.value=volume.se/100;
    try{localStorage.setItem(volumeKey,JSON.stringify(volume));}catch{}
  });
}
for(const id of ["soundSample","pauseSoundSample"])document.getElementById(id).addEventListener("click",async()=>{
  unlockGameAudio();
  if(soundContext?.state==="suspended") await soundContext.resume().catch(()=>{});
  playMenuCue("confirm");
});
