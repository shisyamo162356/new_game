
/* Shared keyboard and Gamepad controls. Bindings are local to this browser. */
const CONTROL_ACTIONS=[
  ["left","左へ移動",["KeyA","ArrowLeft"],14], ["right","右へ移動",["KeyD","ArrowRight"],15],
  ["jump","ジャンプ",["KeyW","Space","ArrowUp"],0], ["dive","急降下",["KeyS","ArrowDown"],1],
  ["focus","低速移動",["ShiftLeft","ShiftRight"],4], ["guard","盾",["KeyE"],2],
  ["primary","ショット・決定打",["KeyJ"],7], ["bomb","ボム",["KeyB","KeyX"],5],
  ["heal","全回復",["KeyR"],3], ["pause","ポーズ",["KeyP"],9], ["skip","練習スキップ",["KeyK"],8]
];
const FOCUS_MOVE_RATE=.36;
const controls=(()=>{
  const STORAGE="stomp-rush-2:controls:v1";
  const defaults=()=>({mode:"hold",keys:Object.fromEntries(CONTROL_ACTIONS.map(([a,,k])=>[a,[...k]])),pad:Object.fromEntries(CONTROL_ACTIONS.map(([a,,,p])=>[a,p]))});
  const usableKey=k=>/^(Key[A-Z]|Digit[0-9]|Numpad(?:[0-9]|Add|Subtract|Multiply|Divide|Decimal|Enter)|Arrow(Left|Right|Up|Down)|Space|Shift(Left|Right)|Enter|Backspace|Delete|Home|End|Page(Up|Down)|Insert|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash|Intl(Yen|Ro|Backslash))$/.test(k);
  const axisMatch=k=>typeof k==="string"?/^axis:(\d{1,3}):([+-])$/.exec(k):null;
  const usablePad=k=>Number.isInteger(k)&&k>=0&&k<=255||!!axisMatch(k);
  let options=defaults();
  try{
    const raw=JSON.parse(localStorage.getItem(STORAGE));
    if(raw?.mode==="toggle")options.mode="toggle";
    for(const [a] of CONTROL_ACTIONS){
      const t=raw?.keys?.[a],p=raw?.pad?.[a];
      if(Array.isArray(t)&&t.length&&t.length<=3&&t.every(usableKey))options.keys[a]=[...new Set(t)];
      if(usablePad(p))options.pad[a]=p;
    }
    const keyList=Object.values(options.keys).flat(),pads=Object.values(options.pad);
    if(new Set(keyList).size!==keyList.length||new Set(pads).size!==pads.length)options=defaults();
  }catch{}
  const keyName=k=>({Space:"Space",ShiftLeft:"左Shift",ShiftRight:"右Shift",ArrowUp:"↑",ArrowDown:"↓",ArrowLeft:"←",ArrowRight:"→"})[k]||k.replace(/^(Key|Digit)/,"");
  const padButtonName=b=>["A / ×","B / ○","X / □","Y / △","LB / L1","RB / R1","LT / L2","RT / R2","View / Share","Menu / Options","L3","R3","十字↑","十字↓","十字←","十字→","Home"][b]||"ボタン "+(b+1);
  const padName=k=>{const m=axisMatch(k);if(m){const i=Number(m[1]);return (!rawMapping&&i<4?["左スティック横","左スティック縦","右スティック横","右スティック縦"][i]:"軸 "+(i+1))+" "+(m[2]==="+"?(i===0||i===2?"→":i===1||i===3?"↓":"＋"):(i===0||i===2?"←":i===1||i===3?"↑":"−"));}return rawMapping?"ボタン "+(k+1):padButtonName(k);};
  const keyLabel=a=>a==="focus"&&options.keys[a].join()==="ShiftLeft,ShiftRight"?"Shift":(options.keys[a]||[]).map(keyName).join(" / ");
  let keyboard=new Set(), padHeld=new Set(), active=new Set();
  let focusLatched=false, padIndex=null, padId="", previous=new Set(), resting=[], rawMapping=false, axis=0, verticalAxis=0, padVertical=0, heading=null, padBlocked=false;
  let capture=null, device="keyboard", lastStatus="", revision=0;
  function cancelCapture(){capture=null;say("キャンセルしました。");render();}
  const status=document.getElementById("inputStatus"), rows=document.getElementById("inputBindings");
  const padStatus=document.getElementById("padStatus"), padInput=document.getElementById("padLastInput"), focusMode=document.getElementById("focusMode");
  function say(s){status.textContent=s;}
  function save(){
    revision++;
    try{localStorage.setItem(STORAGE,JSON.stringify(options));return true;}catch{return false;}
  }
  const label=a=>device==="gamepad"?padName(options.pad[a]):keyLabel(a);
  function render(){
    focusMode.value=options.mode;
    const focused=document.activeElement;
    const restore=focused?.dataset?.bind;
    const kind=focused?.dataset?.device;
    rows.replaceChildren();
    for(const [a,name] of CONTROL_ACTIONS){
      const row=document.createElement("div"),title=document.createElement("span");
      title.textContent=name;row.append(title);
      for(const mode of ["keys","pad"]){
        const button=document.createElement("button");button.type="button";
        button.dataset.bind=a;button.dataset.device=mode;
        button.textContent=capture?.a===a&&capture.mode===mode?"入力待ち…":mode==="keys"?keyLabel(a):padName(options.pad[a]);
        button.setAttribute("aria-label",name+"・"+(mode==="keys"?"キー":"パッド")+"："+button.textContent);
        row.append(button);
      }
      rows.append(row);
    }
    if(restore)rows.querySelector("[data-bind='"+restore+"'][data-device='"+kind+"']")?.focus({preventScroll:true});
  }
  function clear(resetFocus=false){
    releaseJumpPlayer();
    keyboard.clear();padHeld.clear();active.clear();axis=0;verticalAxis=0;padVertical=0;heading=null;padBlocked=true;
    if(resetFocus)focusLatched=false;
    impactPerks.hold=null;
  }
  function pressed(a){
    if(a==="pause"){toggleGamePause();return;}
    if(a==="primary"&&gameState==="gameover"){startGame(activeStage,retryRound,retryPhase);return;}
    if(a==="primary"&&gameState==="win"){returnToStageScreen();return;}
    if(gameState!=="play")return;
    if(anotherFight.dialogueActive()){
      if(a==="primary"||a==="jump")anotherFight.advanceDialogue();
      return;
    }
    if(a==="jump")jumpPlayer();
    else if(a==="focus"&&options.mode==="toggle")focusLatched=!focusLatched;
    else if(a==="guard"){if(!shipIs("shooter")&&!impactPressGuard())togglePlayerGuard();}
    else if(a==="primary"){if(!chargeFinalFinish())usePrimaryAction();}
    else if(a==="bomb")usePrimaryAction(true);
    else if(a==="heal")useFullHeal();
    else if(a==="skip")skipStageTutorial();
  }
  function synchronize(){
    const next=new Set(padHeld);
    for(const [a] of CONTROL_ACTIONS)if(!(a==="bomb"&&activeStage===ANOTHER_STAGE)&&options.keys[a].some(k=>keyboard.has(k)))next.add(a);
    const old=active;active=next;
    if(old.has("jump")&&!next.has("jump"))releaseJumpPlayer();
    if(old.has("guard")&&!next.has("guard")&&!anotherFight.dialogueActive())impactReleaseGuard(togglePlayerGuard);
    for(const a of next)if(!old.has(a)&&next===active)pressed(a);
  }
  function commit(code){
    if(!capture)return;
    const {a,mode}=capture;
    const used=CONTROL_ACTIONS.find(([other])=>other!==a&&(mode==="keys"?options.keys[other].includes(code):options.pad[other]===code));
    if(used&&mode==="keys"){say("「"+used[1]+"」に割り当て済み。別のキーを押してください。");return;}
    if(mode==="keys")options.keys[a]=[code];
    else {if(used)options.pad[used[0]]=options.pad[a];options.pad[a]=code;}
    capture=null;const persisted=save();say((used?"「"+used[1]+"」と入れ替えました。":"割り当てを変更しました。")+(persisted?"":" このタブだけに適用されています。"));render();
  }
  rows.addEventListener("click",e=>{
    const b=e.target.closest("button[data-bind]");if(!b)return;
    capture={a:b.dataset.bind,mode:b.dataset.device};
    b.focus({preventScroll:true});
    say(capture.mode==="keys"?"割り当てたいキーを押す。Esc：キャンセル":"使いたいボタン・トリガー・スティックを入力。使用中の入力は入れ替え。戻るボタン長押し / Esc：キャンセル");render();
  });
  document.getElementById("resetInputs").addEventListener("click",()=>{
    capture=null;options=defaults();clear(true);say(save()?"初期設定に戻しました。":"このタブの設定を初期値に戻しました。");render();
  });
  focusMode.addEventListener("change",()=>{
    options.mode=focusMode.value==="toggle"?"toggle":"hold"; focusLatched=false;
    say(save()?"低速移動の方式を保存しました。":"変更はこのタブだけに適用されています。");
  });
  function open(){
    capture=null;render();say("");
  }
  function close(){capture=null;render();}
  const isForm=e=>e.target?.closest?.("button,input,select,textarea,a,summary");
  document.addEventListener("keydown",e=>{
    if(capture){
      if(e.repeat)return;
      e.preventDefault();e.stopImmediatePropagation();
      if(e.code==="Escape")cancelCapture();
      else if(capture.mode==="keys"){
        if(usableKey(e.code)&&!e.ctrlKey&&!e.altKey&&!e.metaKey)commit(e.code);
        else say("そのキーは割り当てできません。別のキーを押してください。");
      }
      return;
    }
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||gameState==="title")return;
    if(activeStage===ANOTHER_STAGE&&gameState==="play"&&e.code==="KeyQ"&&!isForm(e)){
      e.preventDefault();device="keyboard";pressed("bomb");return;
    }
    if((options.keys.pause.includes(e.code)||e.code==="Escape")&&
      (gameState==="play"||gameState==="pause")&&(!isForm(e)||pauseActions.contains(e.target)||e.target===battlePause)){
      e.preventDefault();pressed("pause");return;
    }
    if(isForm(e))return;
    if(e.code==="Enter"&&gameState==="play"&&anotherFight.dialogueActive()){
      e.preventDefault();anotherFight.advanceDialogue();return;
    }
    if(e.code==="Enter"&&(gameState==="gameover"||gameState==="win")){
      e.preventDefault();pressed("primary");return;
    }
    if(gameState!=="play"||!Object.values(options.keys).some(v=>v.includes(e.code)))return;
    e.preventDefault();device="keyboard";keyboard.add(e.code);synchronize();
  },true);
  document.addEventListener("keyup",e=>{if(keyboard.delete(e.code))synchronize();},true);
  window.addEventListener("blur",()=>clear(false));
  function poll(){
    let devices=[];try{devices=Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected);}catch{}
    const pad=devices.find(p=>p.index===padIndex&&p.id===padId)||devices.find(p=>p.mapping==="standard")||devices[0];
    const raw=!!pad&&pad.mapping!=="standard";
    const nextStatus=pad?("接続中："+pad.id+" ｜ "+pad.buttons.length+" ボタン・"+pad.axes.length+" 軸"+(raw?"（汎用配列）":"")):"未接続。USB / Bluetooth接続後、パッドのボタンを押してください。";
    if(nextStatus!==lastStatus){padStatus.textContent=nextStatus;padInput.textContent="";lastStatus=nextStatus;}
    if(!pad){
      if(padIndex!==null){padIndex=null;padId="";previous.clear();padHeld.clear();axis=0;verticalAxis=0;padVertical=0;heading=null;device="keyboard";rawMapping=false;padMenu.reset();active.delete("guard");impactPerks.hold=null;synchronize();if(capture)delete capture.cancelHold;padBlocked=false;render();}
      return;
    }
    const changed=padIndex!==pad.index||padId!==pad.id||rawMapping!==raw;
    const axes=Array.from(pad.axes,v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0);
    if(changed){
      padIndex=pad.index;padId=pad.id;rawMapping=raw;previous=new Set();
      // Standard stick axes are centered; extra axes can idle at either endpoint.
      resting=axes.map((v,i)=>((raw&&i>=2)||i>=4)&&Math.abs(v)>.78?v:0);
      padHeld.clear();axis=0;verticalAxis=0;padVertical=0;heading=null;active.delete("guard");impactPerks.hold=null;
      padMenu.reset();if(capture)delete capture.cancelHold;render();
    }
    const now=new Set();
    for(let i=0;i<Math.min(256,pad.buttons.length);i++){
      const b=pad.buttons[i];
      if(b?.pressed||Number(b?.value)>(previous.has(i) ? .16 : .32))now.add(i);
    }
    for(let i=0;i<Math.min(256,axes.length);i++){
      for(const sign of ["+","-"]){
        const k="axis:"+i+":"+sign;
        const d=(axes[i]-(resting[i]??0))*(sign==="+"?1:-1);
        if(d>(previous.has(k) ? .32 : .62))now.add(k);
      }
    }
    const edge=new Set([...now].filter(k=>!previous.has(k)));
    if(edge.size&&!padInput.closest("[hidden]"))padInput.textContent="検出した入力："+[...edge].map(padName).join(" ／ ");
    previous=now;
    const oldMode=gameState;
    const boot=document.body.dataset.boot!=="ready";
    const back=raw?options.pad.dive:1;
    if(capture){
      if(now.has(back)&&edge.has(back))capture.cancelHold=performance.now();
      if(capture.cancelHold!=null){
        if(now.has(back)&&performance.now()-capture.cancelHold>=850){cancelCapture();padBlocked=true;return;}
        if(!now.has(back)){delete capture.cancelHold;if(capture.mode==="pad"){device="gamepad";commit(back);return;}}
      }
      if(capture.mode==="pad"){
        const trigger=[...edge].find(k=>k!==back);
        if(trigger!==undefined){device="gamepad";commit(trigger);padBlocked=true;}
      }
      return;
    }
    const lx=axes[0]||0,ly=axes[1]||0;
    if(changed&&!boot&&gameState==="play"){padBlocked=true;return;}
    if(padBlocked){
      const relevant=gameState==="play"?Object.values(options.pad):[0,1,4,5,9,12,13,14,15,options.pad.pause,options.pad.jump,options.pad.dive,options.pad.left,options.pad.right];
      if(!relevant.some(k=>now.has(k))&&Math.abs(lx)<.53&&Math.abs(ly)<.53)padBlocked=false;
      return;
    }
    if(boot||gameState==="title"||gameState==="pause"||gameState==="gameover"||gameState==="win"){
      const translate=set=>{
        if(!raw)return set;
        const result=new Set();
        const names=[[0,"jump"],[1,"dive"],[14,"left"],[15,"right"]];
        for(const [index,action] of names){const k=options.pad[action];if(set.has(k))result.add(index);}
        for(const i of [4,5,12,13])if(set.has(i))result.add(i);
        return result;
      };
      if(edge.size||Math.abs(lx)>.6||Math.abs(ly)>.6)device="gamepad";
      if(gameState==="pause"&&edge.has(options.pad.pause)){toggleGamePause();return;}
      padMenu.update({x:lx,y:ly,held:translate(now),pressed:translate(edge)});
      if(gameState!==oldMode)padBlocked=true;
      return;
    }
    padMenu.reset();
    const move=Math.abs(lx)>.23?Math.sign(lx)*(Math.abs(lx)-.23)/.77:0;
    const rx=(axes[2]||0)-(resting[2]||0),ry=(axes[3]||0)-(resting[3]||0);
    if(Math.hypot(rx,ry)>.25){heading=Math.atan2(ry,rx);device="gamepad";}
    if(move||edge.size)device="gamepad";
    axis=move;
    verticalAxis=Math.abs(ly)>.23?Math.sign(ly)*(Math.abs(ly)-.23)/.77:0;
    const bound=Object.values(options.pad);
    padVertical=raw?0:Number(now.has(13)&&!bound.includes(13))-Number(now.has(12)&&!bound.includes(12));
    if(verticalAxis&&typeof anotherFight!=="undefined"&&anotherFight.inSpace())device="gamepad";
    padHeld=new Set(CONTROL_ACTIONS.filter(([a])=>now.has(options.pad[a])).map(([a])=>a));
    synchronize();
  }
  return {
    poll, clear, open, close, label, keyLabel, padName, version:()=>revision,
    inputDevice:()=>device, isToggle:()=>options.mode==="toggle",
    down:a=>active.has(a),
    moving:()=>Math.max(-1,Math.min(1,((active.has("right")?1:0)-(active.has("left")?1:0))||axis)),
    flyingY:()=>((active.has("dive")||padVertical>0)?1:0)-((active.has("jump")||padVertical<0)?1:0)||verticalAxis,
    focused:()=>options.mode==="toggle"?focusLatched:active.has("focus"),
    keyboardAim:()=>{device="keyboard";},
    aim:()=>device==="gamepad"?(heading??(player.facing<0?Math.PI:0)):null
  };
})();
function controlLabel(action){return controls.label(action);}
function focusLessonHint(){
  return controlLabel("focus")+(controls.isToggle()?"で低速に切り替え、":"を押しながら、")+"左右に動こう";
}
function practiceFocusMove(e,dt){
  e.focusPractice=controls.focused()&&Math.abs(player.vx)>1?(e.focusPractice||0)+dt:0;
  return e.focusPractice>=.38;
}

function updateControlManual(){
  const labels={
    move:controls.keyLabel("left")+"  /  "+controls.keyLabel("right"),jump:controls.keyLabel("jump"),
    dive:controls.keyLabel("dive"),guard:controls.keyLabel("guard"),
    shot:"左クリック / "+controls.keyLabel("primary")+"　｜　ボム "+controls.keyLabel("bomb"),
    heal:"右クリック / "+controls.keyLabel("heal")+"　｜　停止 "+controls.keyLabel("pause"),
    skip:controls.keyLabel("skip"),focus:controls.keyLabel("focus")
  };
  for(const el of document.querySelectorAll("[data-input-label]")) el.textContent=labels[el.dataset.inputLabel];
}
