// BGMはローカル素材、効果音はゲーム内で合成する。
const soundtrack = {
  normal: new Audio("audio/necropolis.mp3"),
  boss: new Audio("audio/desire-drive.mp3"),
  stage2Normal: new Audio("audio/karakuri-spirits-meikai.mp3"),
  stage2Boss: new Audio("audio/pure-furies.mp3")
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
let sfxBus = null, sfxMaster = null;
const lastSfx = {};
const sfx = {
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
  survivalAlarm:["sawtooth",320, 675,.34,  .18,  .100]
};
function unlockGameAudio() {
  if (!audioEnabled) return;
  audioUnlocked = true;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!soundContext && AudioEngine) soundContext = new AudioEngine();
  if (soundContext?.state === "suspended") soundContext.resume().catch(() => {});
  // Retry a policy-blocked play only on a fresh user gesture, not every frame.
  if (currentMusic?.paused && gameState === "play") musicIntent = "";
}
function syncGameAudio() {
  const wanted = audioEnabled && audioUnlocked && (gameState === "play" || gameState === "pause")
    ? (activeStage===2?(round===IMPACT_OPPONENTS.length?"stage2Boss":"stage2Normal"):(round===ENEMY_TYPES.length?"boss":"normal")) : "";
  const intent = wanted + "/" + gameState;
  if (intent === musicIntent) return;
  musicIntent = intent;
  const next = wanted ? soundtrack[wanted] : null;
  if (next !== currentMusic) {
    if (currentMusic) { currentMusic.pause(); currentMusic.currentTime = 0; }
    currentMusic = next;
  }
  if (gameState === "play") currentMusic?.play().catch(() => {});
  else currentMusic?.pause();
}
function playSfx(name, level=0) {
  if (!audioEnabled || volume.se === 0 || soundContext?.state !== "running") return;
  const preset=Object.hasOwn(sfx,name)?sfx[name]:null;
  if(!preset)return; // A missing effect must not stop the animation loop.
  const [wave, start, end, duration, baseVolume, gap] = preset;
  const t = soundContext.currentTime;
  if (t - (lastSfx[name] ?? -Infinity) < gap) return;
  lastSfx[name] = t;
  const osc = soundContext.createOscillator();
  const gain = soundContext.createGain();
  osc.type = wave;
  const pitch=name==="finishCharge" ? 2**(level*2.05) : name==="survivalAlarm" ? 1+level*.5 : 1;
  osc.frequency.setValueAtTime(start*pitch,t);
  osc.frequency.exponentialRampToValueAtTime(end*pitch,t+duration);
  gain.gain.setValueAtTime(.001,t);
  gain.gain.linearRampToValueAtTime(baseVolume*(name==="finishCharge" ? .7+level*.55 : 1),t+.007);
  gain.gain.exponentialRampToValueAtTime(.001,t+duration);
  osc.connect(gain);
  initSfxBus();
  gain.connect(sfxBus);
  osc.start(t);
  osc.stop(t+duration+.008);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); };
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

for (const kind of ["keydown","pointerdown"]) document.addEventListener(kind, unlockGameAudio, true);
audioButton.addEventListener("click", () => {
  audioEnabled = !audioEnabled;
  if (audioEnabled) unlockGameAudio();
  audioButton.setAttribute("aria-pressed", String(audioEnabled));
  audioButton.textContent = audioEnabled ? "♪ 音 ON" : "♪ 音 OFF";
  musicIntent = "";
  syncGameAudio();
});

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
    if(key==="bgm")for(const track of Object.values(soundtrack))track.volume=volume.bgm/100;
    if(key==="se"&&sfxMaster)sfxMaster.gain.value=volume.se/100;
    try{localStorage.setItem(volumeKey,JSON.stringify(volume));}catch{}
  });
}
for(const id of ["soundSample","pauseSoundSample"])document.getElementById(id).addEventListener("click",async()=>{
  unlockGameAudio();
  if(soundContext?.state==="suspended") await soundContext.resume().catch(()=>{});
  playSfx("reflect");
});
