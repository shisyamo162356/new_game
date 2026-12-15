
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
  const usableKey=k=>/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Left|Right|Up|Down)|Space|Shift(Left|Right))$/.test(k);
  let options=defaults();
  try{
    const raw=JSON.parse(localStorage.getItem(STORAGE));
    if(raw?.mode==="toggle")options.mode="toggle";
    for(const [a] of CONTROL_ACTIONS){
      const t=raw?.keys?.[a],p=raw?.pad?.[a];
      if(Array.isArray(t)&&t.length&&t.length<=3&&t.every(usableKey))options.keys[a]=[...new Set(t)];
      if(Number.isInteger(p)&&p>=0&&p<=31)options.pad[a]=p;
    }
    const keyList=Object.values(options.keys).flat(),pads=Object.values(options.pad);
    if(new Set(keyList).size!==keyList.length||new Set(pads).size!==pads.length)options=defaults();
  }catch{}
  const keyName=k=>({Space:"Space",ShiftLeft:"左Shift",ShiftRight:"右Shift",ArrowUp:"↑",ArrowDown:"↓",ArrowLeft:"←",ArrowRight:"→"})[k]||k.replace(/^(Key|Digit)/,"");
  const padName=b=>["A / ×","B / ○","X / □","Y / △","LB / L1","RB / R1","LT / L2","RT / R2","View / Share","Menu / Options","L3","R3","十字↑","十字↓","十字←","十字→","Home"][b]||"ボタン "+(b+1);
  const keyLabel=a=>a==="focus"&&options.keys[a].join()==="ShiftLeft,ShiftRight"?"Shift":(options.keys[a]||[]).map(keyName).join(" / ");
  let keyboard=new Set(), padHeld=new Set(), active=new Set();
  let focusLatched=false, padIndex=null, previous=[], menuStick=0, axis=0, heading=null, padBlocked=false;
  let padCaptureIdle=false, capture=null, device="keyboard", lastStatus="", revision=0;
  const status=document.getElementById("inputStatus"), rows=document.getElementById("inputBindings");
  const padStatus=document.getElementById("padStatus"), focusMode=document.getElementById("focusMode");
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
    keyboard.clear();padHeld.clear();active.clear();axis=0;heading=null;padBlocked=true;
    if(resetFocus)focusLatched=false;
    impactPerks.hold=null;
  }
  function pressed(a){
    if(a==="pause"){toggleGamePause();return;}
    if(a==="primary"&&gameState==="gameover"){startGame(activeStage,retryRound,retryPhase);return;}
    if(a==="primary"&&gameState==="win"){returnToStageScreen();return;}
    if(gameState!=="play")return;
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
    for(const [a] of CONTROL_ACTIONS)if(options.keys[a].some(k=>keyboard.has(k)))next.add(a);
    const old=active;active=next;
    if(old.has("guard")&&!next.has("guard"))impactReleaseGuard(togglePlayerGuard);
    for(const a of next)if(!old.has(a)&&next===active)pressed(a);
  }
  function commit(code){
    if(!capture)return;
    const {a,mode}=capture;
    const used=CONTROL_ACTIONS.find(([other])=>other!==a&&(mode==="keys"?options.keys[other].includes(code):options.pad[other]===code));
    if(used){say("「"+used[1]+"」に割り当て済み。別の入力を押してください。");return;}
    if(mode==="keys")options.keys[a]=[code];
    else options.pad[a]=code;
    capture=null;say(save()?"割り当てを保存しました。":"変更はこのタブだけに適用されています。");render();
  }
  rows.addEventListener("click",e=>{
    const b=e.target.closest("button[data-bind]");if(!b)return;
    capture={a:b.dataset.bind,mode:b.dataset.device};padCaptureIdle=false;
    say(capture.mode==="keys"?"割り当てたいキーを押す。Esc：キャンセル":"割り当てたいパッドのボタンを押す。Esc：キャンセル");render();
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
      if(e.code==="Escape"){capture=null;say("キャンセルしました。");render();}
      else if(capture.mode==="keys"){
        if(usableKey(e.code)&&!e.ctrlKey&&!e.altKey&&!e.metaKey)commit(e.code);
        else say("そのキーは割り当てできません。別のキーを押してください。");
      }
      return;
    }
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||gameState==="title")return;
    if((options.keys.pause.includes(e.code)||e.code==="Escape")&&
      (gameState==="play"||gameState==="pause")&&(!isForm(e)||pauseActions.contains(e.target)||e.target===battlePause)){
      e.preventDefault();pressed("pause");return;
    }
    if(isForm(e))return;
    if(e.code==="Enter"&&(gameState==="gameover"||gameState==="win")){
      e.preventDefault();pressed("primary");return;
    }
    if(gameState!=="play"||!Object.values(options.keys).some(v=>v.includes(e.code)))return;
    e.preventDefault();device="keyboard";keyboard.add(e.code);synchronize();
  },true);
  document.addEventListener("keyup",e=>{if(keyboard.delete(e.code))synchronize();},true);
  window.addEventListener("blur",()=>clear(false));
  function uiMove(dir){
    const scope=gameState==="pause"?pauseActions:document.querySelector(".deck-page:not([hidden])");
    if(!scope)return;
    const nodes=[...scope.querySelectorAll("button:not([disabled]), select:not([disabled]), input:not([disabled]), a[href], video[controls]")]
      .filter(n=>n.getClientRects().length>0);
    if(!nodes.length)return;
    const i=nodes.indexOf(document.activeElement);
    nodes[i<0?(dir>0?0:nodes.length-1):(i+dir+nodes.length)%nodes.length].focus();
  }
  function uiAdjust(dir){
    if(campaignUI.shiftShip?.(dir))return;
    const el=document.activeElement;
    if(el?.matches("select")&&el.options.length){
      el.selectedIndex=Math.max(0,Math.min(el.options.length-1,el.selectedIndex+dir));el.dispatchEvent(new Event("change",{bubbles:true}));
    }else if(el?.matches('input[type="range"]')){
      if(dir>0)el.stepUp(5);else el.stepDown(5);
      el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));
    }else uiMove(dir);
  }
  function poll(){
    let devices=[];try{devices=Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected);}catch{}
    const pad=devices.find(p=>p.index===padIndex)||devices.find(p=>p.mapping==="standard")||devices[0];
    const nextStatus=pad?("接続中："+pad.id):"未接続。USB / Bluetooth接続後、パッドのボタンを押してください。";
    if(nextStatus!==lastStatus){padStatus.textContent=nextStatus;lastStatus=nextStatus;}
    if(!pad){
      if(padIndex!==null){padIndex=null;previous=[];padHeld.clear();axis=0;heading=null;device="keyboard";active.delete("guard");impactPerks.hold=null;synchronize();}
      return;
    }
    const now=Array.from(pad.buttons,b=>b.pressed||b.value>.55),lx=pad.axes[0]||0,ly=pad.axes[1]||0;
    const move=Math.abs(lx)>.23?Math.sign(lx)*(Math.abs(lx)-.23)/.77:0;
    if(padIndex!==pad.index){padHeld.clear();axis=0;heading=null;active.delete("guard");impactPerks.hold=null;padIndex=pad.index;previous=now;padBlocked=true;return;}
    const rise=i=>now[i]&&!previous[i];
    if(capture?.mode==="pad"){
      if(!now.some(Boolean))padCaptureIdle=true;
      const index=now.findIndex((_,i)=>rise(i));
      previous=now;
      if(padCaptureIdle&&index>=0){device="gamepad";commit(index);padBlocked=true;}
      return;
    }else if(capture){previous=now;return;}
    if(padBlocked){
      previous=now;
      if(!now.some(Boolean)&&Math.abs(lx)<.23&&Math.abs(ly)<.30)padBlocked=false;
      return;
    }
    if(gameState==="title"||gameState==="pause"){
      const stick=Math.abs(ly)>.65?Math.sign(ly):0;
      if(rise(12)||rise(13)||(stick&&stick!==menuStick)){device="gamepad";uiMove(rise(12)?-1:rise(13)?1:stick);}
      if(rise(14)||rise(15)){device="gamepad";uiAdjust(rise(14)?-1:1);}
      if(rise(0)){
        device="gamepad";
        const el=document.activeElement;
        if(el?.matches("button,a,input[type=checkbox]"))el.click();
        else if(!el?.matches("input,select,video"))uiMove(1);
      }
      if(rise(1)||(gameState==="pause"&&rise(options.pad.pause))){
        device="gamepad";
        if(gameState==="pause")toggleGamePause();
        else if(document.querySelector(".deck-page[data-screen=home]")?.hidden)
          document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",code:"Escape",bubbles:true}));
      }
      menuStick=stick;previous=now;return;
    }
    if(gameState==="gameover"||gameState==="win"){
      if(rise(0)||rise(options.pad.primary)){device="gamepad";pressed("primary");}
      if(rise(1)&&(gameState==="win"||gameState==="gameover"))returnToStageScreen();
      previous=now;return;
    }
    const rx=pad.axes[2]||0,ry=pad.axes[3]||0;
    if(Math.hypot(rx,ry)>.25){heading=Math.atan2(ry,rx);device="gamepad";}
    if(move||now.some((_,i)=>rise(i)))device="gamepad";
    axis=move;
    padHeld=new Set(CONTROL_ACTIONS.filter(([a])=>now[options.pad[a]]).map(([a])=>a));
    previous=now; synchronize();
  }
  return {
    poll, clear, open, close, label, keyLabel, padName, version:()=>revision,
    inputDevice:()=>device, isToggle:()=>options.mode==="toggle",
    down:a=>active.has(a),
    moving:()=>Math.max(-1,Math.min(1,((active.has("right")?1:0)-(active.has("left")?1:0))||axis)),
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
