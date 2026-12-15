// Title navigation and Stage 01 progression. Does not change the battle rules.
const campaignUI = (() => {
  const $ = id => document.getElementById(id);
  const deck=$("campaignDeck"), combat=$("combatDeck"), rail=$("stageRail");
  const pages=[...deck.querySelectorAll("[data-screen]")];
  const progressKey="stompRush2.progress.v1";
  const anotherKey="stompRush2.anotherUnlocked.v1", anotherCode="200002";
  let anotherUnlocked=false;
  try{anotherUnlocked=localStorage.getItem(anotherKey)==="1";}catch{}
  let screen="home", runStage=null, rewarded=false, saveMessage="";
  let developerVisible=false, developerAuthorized=false, developerEnabled=false, testRun=false;
  const skillIds=new Set(IMPACT_SKILLS.map(s=>s.id));
  const accessoryById=new Map(SR2_ACCESSORIES.map(g=>[g.id,g]));
  const emptyOutfit=()=>Object.fromEntries(SR2_ACC_SLOTS.map(([slot])=>[slot,null]));
  let progress={coins:0,cleared:[],anotherCleared:false,skills:[],accessories:[],equippedSkills:[],outfit:emptyOutfit()};
  let devLoadout=null;
  const loadout=()=>((screen==="combat"?testRun:developerEnabled)&&devLoadout)||progress;
  try {
    const raw=localStorage.getItem(progressKey);
    if(raw!==null){
      const data=JSON.parse(raw);
      if(!Number.isSafeInteger(data?.coins)||data.coins<0||!Array.isArray(data.cleared)||data.cleared.some(id=>!Number.isInteger(id)||id<1||id>5)) throw Error("invalid progress");
      const skills=data.skills??[];
      if(!Array.isArray(skills)||skills.some(id=>typeof id!=="string"))throw Error("invalid skills");
      const unique=array=>Array.isArray(array)?[...new Set(array.filter(id=>typeof id==="string"))]:[];
      const accessories=unique(data.accessories);
      const outfit=emptyOutfit();
      for(const [slot] of SR2_ACC_SLOTS){
        const id=data.outfit?.[slot];
        if(accessories.includes(id)&&accessoryById.get(id)?.slot===slot)outfit[slot]=id;
      }
      // Legacy saves auto-equipped the skills they owned. Keep that behavior until the player changes it.
      const savedEquip=data.equippedSkills===undefined?skills:unique(data.equippedSkills);
      progress={coins:data.coins,cleared:[...new Set(data.cleared)],anotherCleared:data.anotherCleared===true,skills:[...new Set(skills)],
        accessories,outfit,equippedSkills:unique(savedEquip.filter(id=>skillIds.has(id)&&skills.includes(id)))};
    }
  } catch { saveMessage="セーブデータを読めませんでした。このプレイの進捗は上書き保存しません。"; }
  const saveAllowed=saveMessage==="";
  const unlocked=id=>id===1||progress.cleared.includes(id-1);
  const stageCount=5;
  const pad=n=>String(n).padStart(2,"0");
  const lockArt='<svg viewBox="0 0 40 40" width="44" height="44" aria-hidden="true"><path d="M12 18v-6a8 8 0 1 1 16 0v6M8 18h24v18H8zM20 24v6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>';
  function scrollButtons(){
    $("stagePrev").disabled=rail.scrollLeft<2;
    $("stageNext").disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
  }
  let pendingShipRun=null;
  const restoreDev=new Map();
  function openShips(id,round=1,phase=""){
    pendingShipRun={id,round,phase};
    restoreDev.set(id,{round,phase});
    $("launchShip").textContent=id===ANOTHER_STAGE?(phase?"この機体でフェーズ練習 ↗":"この機体で進む ↗"):"この機体で出撃 ↗";
    shipPicker.open(id,id===ANOTHER_STAGE?"アナザーステージ":id===1?"原点の連戦":IMPACT_TITLE,developerEnabled);
    show("ships");
    shipPicker.focus();
  }
  function renderStages(){
    const prev=rail.scrollLeft;
    const createStageLabel=label;
    rail.replaceChildren();
    for(let id=1;id<=stageCount;id++){
      const normalOpen=unlocked(id), open=normalOpen||developerEnabled, cleared=progress.cleared.includes(id);
      const card=document.createElement("article");
      card.className="stage-card "+(open?"unlocked":"locked");
      card.dataset.stage=String(id);
      card.dataset.locked=String(!open);
      const testOpen=open&&!normalOpen, playable=id<=2 && open;
      const stageName=id===1?"原点の連戦":id===2?IMPACT_TITLE:"準備中";
      const label=playable ? (testOpen?"DEV / PLAYTEST":cleared?"CLEAR / REPLAY":id===1?"10 ROUND DUEL":IMPACT_OPPONENTS.length+" ROUND DUEL") : testOpen?"DEV / COMING SOON":open?"OPEN / COMING SOON":"LOCKED";
      const description=id===1?"稽古の門番から月華の弾幕守まで。":id===2?"急降下のチュートリアルから、"+(IMPACT_OPPONENTS.length-1)+"体の仕掛けに挑戦。":testOpen?"開発用に解放中。本編は未実装。":"解放済み。ステージ本編は制作予定。";
      card.innerHTML='<span class="eyebrow">STAGE '+pad(id)+'</span><div class="stage-thumb">'+(open?'<span class="stage-tile" aria-hidden="true">'+(id===1?'▾':id===2?'⬇':'…')+'</span>':lockArt)+'</div><span class="eyebrow">'+label+'</span><h3>'+(open?stageName:"未解放")+'</h3><p>'+(open?description:"前のステージをクリアして解放。")+'</p>';
      if(playable){
        const start=document.createElement("button");start.type="button";start.id=id===1?"launchStage":"launchStage2";
        start.textContent=cleared?"もう一度挑戦":"挑戦する";
        if(developerEnabled){
          const wrap=createStageLabel("label","開発者モード：開始する敵","dev-round-picker");
          const pick=document.createElement("select");
          (id===1?ENEMY_TYPES:IMPACT_OPPONENTS).forEach((enemy,i)=>{
            const option=createStageLabel("option",pad(i+1)+" / "+enemy.name);
            option.value=String(i+1);pick.append(option);
          });
          const phaseWrap=createStageLabel("label","開始フェーズ","dev-round-picker");
          const phase=document.createElement("select");
          phaseWrap.append(phase);
          const refresh=()=>{
            const type=(id===1?ENEMY_TYPES:IMPACT_OPPONENTS)[Number(pick.value)-1]?.type;
            const options=DEV_BOSS_PHASES[type]||[];
            phaseWrap.hidden=!options.length;
            phase.replaceChildren();
            const entry=createStageLabel("option","ボス戦の最初から");entry.value="";phase.append(entry);
            for(const [key,title] of options){
              const entry=createStageLabel("option",title);entry.value=key;phase.append(entry);
            }
          };
          const lastPick=restoreDev.get(id);
          if(lastPick)pick.value=String(lastPick.round);
          pick.addEventListener("change",refresh);refresh();
          if(lastPick&&[...phase.options].some(o=>o.value===lastPick.phase))phase.value=lastPick.phase;
          wrap.append(pick);card.append(wrap,phaseWrap);
          start.textContent="選んだ敵・フェーズで機体選択";
          start.addEventListener("click",()=>{if(gameState==="title"&&screen==="stages"&&developerEnabled)openShips(id,Number(pick.value),phase.value);});
        }else{
          start.addEventListener("click",()=>{if(gameState==="title"&&screen==="stages"&&unlocked(id))openShips(id);});
        }
        card.append(start);
      }
      rail.append(card);
      if(id===2&&canEnterAnother())rail.append(anotherStageCard());
    }
    $("stageProgress").textContent=developerEnabled?"DEV 全 "+stageCount+" 枠を表示":"解放 "+Array.from({length:stageCount},(_,i)=>i+1).filter(unlocked).length+" / "+stageCount;
    $("coinCount").textContent=String(progress.coins);
    $("saveNote").textContent=developerEnabled?"開発者モード：対戦結果・コインは通常セーブに反映されません。":saveMessage;
    rail.scrollLeft=prev;
    scrollButtons();
  }
  function canEnterAnother(){return anotherUnlocked||progress.anotherCleared;}
  function anotherStageCard(){
    const card=label("article","","stage-card unlocked another-stage");
    card.dataset.stage="another";card.dataset.locked="false";card.tabIndex=-1;
    const thumb=label("div","","stage-thumb");
    const icon=label("span","✦","stage-tile");icon.setAttribute("aria-hidden","true");thumb.append(icon);
    const status=label("button",progress.anotherCleared?"もう一度挑戦":"アナザーワールドへ");status.type="button";
    card.append(label("span",progress.anotherCleared?"ANOTHER / CLEAR":"ANOTHER / SECRET","eyebrow"),thumb,label("span","BOSS ONLY","eyebrow"),
      label("h3","アナザーステージ"),label("p","道中なし。強敵とのボス戦だけに挑む、隠しステージ。キーボードのボムはこのステージだけQ。"));
    let pick=null;
    if(developerEnabled){
      const wrap=label("label","開発者モード：開始フェーズ","dev-round-picker another-phase-picker");
      pick=document.createElement("select");pick.id="anotherDevPhase";
      for(const [key,title] of [["","会話から通しで挑戦"],...anotherFight.practiceOptions()]){
        const option=label("option",title);option.value=key;pick.append(option);
      }
      const remembered=restoreDev.get(ANOTHER_STAGE)?.phase;
      if(anotherFight.validPracticePhase(remembered))pick.value=remembered;
      const refresh=()=>{status.textContent=pick.value?"選んだフェーズで機体選択":progress.anotherCleared?"もう一度挑戦":"アナザーワールドへ";};
      pick.addEventListener("change",refresh);refresh();
      wrap.append(pick);card.append(wrap);
    }
    status.addEventListener("click",()=>{
      if(gameState==="title"&&screen==="stages"&&canEnterAnother())openShips(ANOTHER_STAGE,1,developerEnabled?pick?.value||"":"");
    });
    card.append(status);
    return card;
  }
  function anotherRetreat(){
    anotherUnlocked=false;
    try{localStorage.removeItem(anotherKey);}catch{}
    show("home");
  }
  function saveProgress(next){
    if(!saveAllowed)return false;
    try{localStorage.setItem(progressKey,JSON.stringify(next));progress=next;return true;}
    catch{return false;}
  }
  function label(tag,value,className){
    const el=document.createElement(tag);el.textContent=value;
    if(className)el.className=className;
    return el;
  }
  function renderShop(){
    $("coinCount").textContent=String(progress.coins);
    for(const [container,items,ownedKey] of [[ $("accessoryShop"),SR2_ACCESSORIES,"accessories"],[$("skillShop"),IMPACT_SKILLS,"skills"]]){
      container.replaceChildren();
      for(const s of items){
        if(s.trophy)continue;
        const card=document.createElement("article");
        const cosmetic=ownedKey==="accessories";
        const marker=label("span",cosmetic?s.icon:s.icon+" / STAGE 02 SKILL",cosmetic?"ward-emblem":"eyebrow");
        if(cosmetic){marker.style.color=s.color;marker.setAttribute("aria-hidden","true");}
        const itemKind=cosmetic?SR2_ACC_SLOTS.find(([slot])=>slot===s.slot)[1]+" / 見た目のみ":"スキル";
        const button=label("button","");button.type="button";
        button.dataset[cosmetic?"accessoryId":"skillId"]=s.id;
        const owned=progress[ownedKey].includes(s.id);
        button.disabled=owned||developerEnabled||!saveAllowed||progress.coins<s.cost;
        button.textContent=owned?"購入済み":developerEnabled?"DEV / 試着・試用可":!saveAllowed?"保存不可":progress.coins<s.cost?s.cost+" COIN / 不足":s.cost+" COINで購入";
        button.addEventListener("click",()=>{
          if(screen!=="shop"||gameState!=="title"||developerEnabled||!saveAllowed||progress[ownedKey].includes(s.id)||progress.coins<s.cost)return;
          const next={...progress,coins:progress.coins-s.cost,[ownedKey]:[...progress[ownedKey],s.id]};
          $("shopStatus").textContent=saveProgress(next)?s.name+"を購入。更衣室で装着できます。":"保存できなかったので購入していません。コインは減っていません。";
          renderShop();
          $("shopStatus").focus();
        });
        card.append(marker,label("h3",s.name),label("small",itemKind),label("p",s.desc),button);container.append(card);
      }
    }
  }
  function applyWardrobe(patch,text,focusKey){
    if(!["wardAppearance","wardSkills"].includes(screen)||gameState!=="title")return;
    const wardrobeStatus=$(screen==="wardAppearance"?"wardrobeStatus":"wardSkillsStatus");
    const okay=developerEnabled?(devLoadout={...loadout(),...patch},true):saveProgress({...progress,...patch});
    wardrobeStatus.textContent=okay?text+(developerEnabled?"（DEV・保存なし）":""):"保存できなかったため、装備は変えていません。";
    renderWardrobe();
    for(const b of $("wardrobeAccessories").querySelectorAll("button")){
      if(b.dataset.equipKey===focusKey){b.focus();return;}
    }
    for(const b of $("wardrobeSkills").querySelectorAll("button")){
      if(b.dataset.equipKey===focusKey){b.focus();return;}
    }
    wardrobeStatus.focus();
  }
  function equipButton(name,key,pressed,disabled,action){
    const b=label("button",name);b.type="button";b.dataset.equipKey=key;
    b.setAttribute("aria-pressed",String(pressed));b.disabled=disabled;
    b.addEventListener("click",action);return b;
  }
  function renderWardrobe(){
    const current=loadout(),disabled=!developerEnabled&&!saveAllowed;
    const preview=$("wardrobePreview");
    paintSr2WardrobePreview(preview,current.outfit);
    const names=SR2_ACC_SLOTS.map(([slot])=>accessoryById.get(current.outfit[slot])?.name).filter(Boolean);
    $("wardrobeSummary").textContent=names.join(" / ")||"アクセサリーなし";
    const accessories=$("wardrobeAccessories"),skills=$("wardrobeSkills");
    accessories.replaceChildren();skills.replaceChildren();
    for(const [slot,caption] of SR2_ACC_SLOTS){
      const row=document.createElement("fieldset");row.className="ward-item";
      row.append(label("legend",caption));
      const buttons=document.createElement("div");buttons.className="ward-buttons";
      const selected=current.outfit[slot], emptyKey=slot+":none";
      const choices=SR2_ACCESSORIES.filter(a=>a.slot===slot&&(developerEnabled||progress.accessories.includes(a.id)));
      buttons.append(equipButton("なし",emptyKey,!selected,disabled,()=>{
        if(!loadout().outfit[slot])return;
        applyWardrobe({outfit:{...loadout().outfit,[slot]:null}},caption+"のアクセサリーを外しました。",emptyKey);
      }));
      for(const a of choices){
        const key=slot+":"+a.id;
        buttons.append(equipButton(a.name,key,selected===a.id,disabled,()=>{
          if(loadout().outfit[slot]===a.id)return;
          applyWardrobe({outfit:{...loadout().outfit,[slot]:a.id}},a.name+"を装着しました。",key);
        }));
      }
      row.append(buttons);
      if(!choices.length)row.append(label("small","まだ持っていません。ショップで購入できます。"));
      accessories.append(row);
    }
    for(const s of IMPACT_SKILLS){
      const row=document.createElement("div");row.className="ward-item";
      const unlocked=developerEnabled||progress.skills.includes(s.id);
      const equipped=unlocked&&current.equippedSkills.includes(s.id);
      const key="skill:"+s.id;
      row.append(label("div",s.icon+" "+s.name,"ward-name"),label("small",s.desc));
      const button=equipButton(unlocked?(equipped?"装着中 / 外す":"未装着 / 装着する"):"未購入",key,equipped,!unlocked||disabled,()=>{
        const values=loadout().equippedSkills;
        const next=values.includes(s.id)?values.filter(id=>id!==s.id):[...values,s.id];
        applyWardrobe({equippedSkills:next},s.name+(next.includes(s.id)?"を装着しました。":"を外しました。"),key);
      });
      button.setAttribute("aria-label",s.name+"："+button.textContent);row.append(button);
      skills.append(row);
    }
  }
  function moveRail(dir){
    const stride=(rail.firstElementChild?.getBoundingClientRect().width||230)+14;
    rail.scrollBy({left:dir*stride,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  $("stagePrev").addEventListener("click",()=>moveRail(-1));
  $("stageNext").addEventListener("click",()=>moveRail(1));
  rail.addEventListener("scroll",scrollButtons,{passive:true});
  rail.addEventListener("keydown",e=>{
    if(e.target.closest?.("select"))return;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();playMenuCue("move");moveRail(e.key==="ArrowLeft"?-1:1);}
  });
  window.addEventListener("resize",scrollButtons);
  for(const btn of deck.querySelectorAll("[data-route]"))btn.addEventListener("click",()=>show(btn.dataset.route));
  $("launchShip").addEventListener("click",()=>{
    if(gameState!=="title"||screen!=="ships"||!pendingShipRun)return;
    const {id,round,phase}=pendingShipRun;
    if(id===ANOTHER_STAGE){
      if(!canEnterAnother())return;
      show("anotherMode");
      return;
    }
    startGame(id,round,phase,shipPicker.current());
  });

  for(const option of deck.querySelectorAll("[data-another-mode]"))option.addEventListener("click",()=>{
    if(gameState!=="title"||screen!=="anotherMode"||pendingShipRun?.id!==ANOTHER_STAGE||!canEnterAnother())return;
    const ship=shipPicker.current(),phase=pendingShipRun.phase,mode=option.dataset.anotherMode;
    setAnotherMode(mode);
    if(developerEnabled&&anotherFight.validPracticePhase(phase))startAnotherFight(ship,phase,mode);
    else show("anotherIntro",true,ship);
  });

  const machineOptions=[
    ["hp",2,"HP\u6210\u9577","\u6a5f\u4f53\u30ec\u30d9\u30eb\u306b\u5fdc\u3058\u305f\u6700\u5927HP\u5897\u52a0"],
    ["lv5",5,"Lv5\u5f37\u5316","\u6a5f\u4f53\u3054\u3068\u306e\u8ffd\u52a0\u52b9\u679c"],
    ["lv10",10,"Lv10\u5f37\u5316","\u6a5f\u4f53\u3054\u3068\u306e\u6700\u7d42\u8ffd\u52a0\u52b9\u679c"]
  ];
  const machineEffects={standard:["\u56de\u8ee2\u76fe\u304c2\u679a","\u30b7\u30e7\u30c3\u30c82\u767a\u540c\u6642"],shooter:["オプション＋1・毎秒15発","さらに＋1・両方ONで毎秒20発（Lv5 OFFなら15発）"],parry:["\u30d1\u30ea\u30a3\u5224\u5b9a\u7bc4\u56f2\u304c\u5e83\u304c\u308b","\u30d1\u30ea\u30a3\u53d7\u4ed8\u6642\u9593\u304c\u5ef6\u3073\u308b"],beginner:["\u706b\u529b25\uff05 \u2192 50\uff05","\u88ab\u5f3e\u53d6\u308a\u6d88\u3057\u738720\uff05 \u2192 50\uff05"]};
  function renderMachines(focusKey){
    const wrap=$("wardMachines"), status=$("wardMachinesStatus");
    wrap.replaceChildren();
    for(const id of SHIP_IDS){
      const view=shipProgress.view(id,developerEnabled), card=label("article","","ward-machine");
      card.style.setProperty("--machine",SHIP_COLORS[id]);
      const head=label("header","","machine-head");
      head.append(label("h3",SHIP_LABELS[id]),label("strong",(developerEnabled?"DEV / ":"")+"Lv "+view.level,"machine-level"));
      const xp=label("div","","machine-xp");
      const meter=document.createElement("progress");
      meter.max=view.needed||1;
      meter.value=view.needed?view.xp:1;
      meter.setAttribute("aria-label",SHIP_LABELS[id]+"\u306e\u6b21\u30ec\u30d9\u30eb\u307e\u3067\u306e\u7d4c\u9a13\u5024");
      xp.append(label("span",view.needed?view.xp+" / "+view.needed+" XP":"\u6700\u5927\u30ec\u30d9\u30eb"),label("span",developerEnabled?"DEV / \u4eee\u89e3\u653e":"\u7d2f\u8a08 "+view.total+" XP"),meter);
      const rows=label("div","","machine-rows");
      for(const [key,lv,name,note] of machineOptions){
        const unlocked=view.level>=lv;
        const item=label("div","","machine-option");
        const text=label("div","");
        const effect=key==="hp"?(unlocked?"\u73fe\u5728\u306e\u6700\u5927HP \uff0b"+(view.hpBonus||0):"\u6a5f\u4f53\u30ec\u30d9\u30eb\u306b\u5fdc\u3058\u3066\u6700\u5927HP\u304c\u5897\u52a0"):machineEffects[id][key==="lv5"?0:1];
        text.append(label("b",name),label("small",effect));
        const button=label("button",unlocked?(view.toggles[key]?"ON":"OFF"):"Lv "+lv+" \u3067\u89e3\u653e");
        button.type="button";button.dataset.machineToggle=id+":"+key;button.disabled=!unlocked;
        button.setAttribute("aria-label",SHIP_LABELS[id]+"\u30fb"+name+(unlocked?"":"\u3001Lv "+lv+" \u3067\u89e3\u653e"));
        if(unlocked)button.setAttribute("aria-pressed",String(view.toggles[key]));
        button.addEventListener("click",()=>{
          if(screen!=="wardMachines"||gameState!=="title")return;
          if(!shipProgress.toggle(id,key,developerEnabled)){status.textContent="\u6a5f\u4f53\u8a2d\u5b9a\u3092\u4fdd\u5b58\u3067\u304d\u307e\u305b\u3093\u3067\u3057\u305f\u3002";return;}
          const now=shipProgress.view(id,developerEnabled).toggles[key];
          status.textContent=SHIP_LABELS[id]+"\u306e"+name+"\u3092"+(now?"ON":"OFF")+(developerEnabled?"\u306b\u3057\u307e\u3057\u305f\uff08\u8a66\u904a\u306e\u307f\uff09\u3002":"\u306b\u3057\u307e\u3057\u305f\u3002");
          renderMachines(id+":"+key);
        });
        item.append(text,button);rows.append(item);
      }
      card.append(head,xp,rows);wrap.append(card);
    }
    if(focusKey)[...wrap.querySelectorAll("button")].find(b=>b.dataset.machineToggle===focusKey)?.focus({preventScroll:true});
  }
  function show(next,focus=true,anotherShip){
    if((next==="anotherIntro"||next==="anotherMode")&&!canEnterAnother())return;
    if(screen==="anotherIntro"&&next!=="anotherIntro")anotherIntro.close();
    if(next==="developer"&&!developerVisible)return;
    if(next!=="combat"&&!pages.some(p=>p.dataset.screen===next))return;
    if(screen==="replays"&&next!=="replays")clearReplay.closeArchive();
    if(screen==="input"&&next!=="input")controls.close();
    screen=next;
    deck.dataset.current=next;
    deck.hidden=next==="combat";
    combat.hidden=next!=="combat";
    for(const page of pages)page.hidden=page.dataset.screen!==next;
    if(next==="input")controls.open();
    if(next==="controls")updateControlManual();
    if(next==="stages")renderStages();
    if(next==="replays")clearReplay.openArchive(developerEnabled);
    if(next==="anotherIntro"){
      const mode=anotherMode;
      anotherIntro.open({retreat:anotherRetreat,back:()=>show("anotherMode"),battle:()=>startAnotherFight(anotherShip,"",mode)});
    }
    if(next==="shop"){
      $("shopStatus").textContent=developerEnabled?"開発者モードでは更衣室で全アイテムを試せます。コイン・所持データは変更しません。":!saveAllowed?saveMessage:"購入したアイテムは更衣室から装着できます。";
      renderShop();
    }
    if(next==="wardAppearance"||next==="wardSkills"){
      $(next==="wardAppearance"?"wardrobeStatus":"wardSkillsStatus").textContent=developerEnabled?"開発者モード：試着・装着はこのタブ内だけです。":saveAllowed?"":saveMessage;
      renderWardrobe();
    }
    if(next==="wardMachines"){$("wardMachinesStatus").textContent=developerEnabled?"DEV / \u5168\u6a5f\u4f53Lv10\u3002\u5207\u66ff\u306f\u3053\u306e\u30bf\u30d6\u306e\u8a66\u904a\u306e\u307f\u3002":"";renderMachines();}
    if(focus){
      if(next==="combat"){window.scrollTo({top:0,left:0,behavior:"instant"});canvas.focus({preventScroll:true});}
      else if(next!=="anotherIntro"||document.getElementById("anotherNext").hidden)deck.querySelector("[data-screen='"+next+"'] [tabindex='-1']")?.focus({preventScroll:true});
    }
  }
  document.addEventListener("keydown",e=>{
    if(document.body.dataset.boot!=="ready"||gameState!=="title"||screen==="combat"||e.repeat)return;
    if(screen==="options" && e.ctrlKey && e.shiftKey && !e.altKey && !e.metaKey && e.code==="F8"){
      e.preventDefault();
      developerVisible=true;
      $("developerEntry").hidden=false;
      show("developer");
      if(!developerAuthorized)$("developerCode").focus();
      return;
    }
    if(e.key==="Escape"&&screen!=="home") {
      playMenuCue("back");
      show(screen==="anotherIntro"?"anotherMode":screen==="anotherMode"?"ships":(screen==="replays"||screen==="ships")?"stages":["controls","input","enemies","developer"].includes(screen)?"options":["wardAppearance","wardSkills","wardMachines"].includes(screen)?"wardrobe":"home");
    }
    if(e.key==="Enter"&&screen==="home"&&!e.target?.closest?.("button,a,input")){
      e.preventDefault();playMenuCue("confirm");show("stages");
    }
  });
  $("developerLogin").addEventListener("submit",e=>{
    e.preventDefault();
    if(!developerVisible||screen!=="developer")return;
    const field=$("developerCode"), code=field.value.trim().normalize("NFKC");
    field.value="";
    if(code===anotherCode){
      anotherUnlocked=true;
      try{localStorage.setItem(anotherKey,"1");}catch{}
      show("stages");
      const another=rail.querySelector("[data-stage=another]");
      another?.focus({preventScroll:true});
      another?.scrollIntoView({block:"nearest",inline:"center",behavior:"instant"});
      scrollButtons();
      return;
    }
    if(code!=="114514"){
      $("developerStatus").textContent="パスワードが違います。";
      field.focus();
      return;
    }
    developerAuthorized=true;
    $("developerSwitchPanel").hidden=false;
    $("developerStatus").textContent="認証済み。このタブでON/OFFを切り替えられます。";
    $("developerEnabled").focus();
  });
  $("developerEnabled").addEventListener("change",e=>{
    developerEnabled=developerAuthorized&&e.currentTarget.checked;
    e.currentTarget.checked=developerEnabled;
    devLoadout=developerEnabled?{outfit:{...progress.outfit},equippedSkills:[...skillIds]}:null;
    $("developerBadge").hidden=!developerEnabled;
    $("developerStatus").textContent=developerEnabled?"開発者モード ON（通常セーブに記録しません）":"開発者モード OFF";
  });
  const descriptions=[
    "盾 → 踏み → ショットの順に試す稽古役。最後は右クリックで回復を練習。",
    "まっすぐ接近してくる。基本の攻撃で間合いを測ろう。",
    "移動が速い。先回りしてジャンプの位置を合わせる。",
    "止まったあとに動く。動き出す前後で間合いを変えよう。",
    "跳びながら接近。着地する位置をよく見る。",
    "こちらの位置を追う。進行方向を変えて間合いを作る。",
    "大きく、HPが多い。耐性の色を見て有効打を重ねる。",
    "距離を取りつつ拡散弾を撃つ。石化・吸収弾にも注意。",
    "反射した敵弾だけが有効。狙って撃つより、盾で返す。",
    "弾幕耐久から形態変化。レーザーの色と、そのときの有効打を見極める。"
  ];
  for(const [i,enemy] of ENEMY_TYPES.entries()){
    const article=document.createElement("article");
    const marker=document.createElement("i");marker.className="archive-foe";marker.style.setProperty("--foe",enemy.color);marker.setAttribute("aria-hidden","true");
    const label=document.createElement("span");label.className="eyebrow";label.textContent="ROUND "+pad(i+1);
    const title=document.createElement("h3");title.textContent=enemy.name;
    const detail=document.createElement("p");detail.textContent=descriptions[i]||enemy.hint||"";
    article.append(marker,label,title,detail);$("enemyArchive").append(article);
  }
  const impactHeading=document.createElement("h3");
  impactHeading.className="archive-stage-title";
  impactHeading.textContent="STAGE 02 / "+IMPACT_TITLE;
  impactHeading.style.gridColumn="1 / -1";
  $("enemyArchive").append(impactHeading);
  for(const [i,enemy] of IMPACT_OPPONENTS.entries()){
    const card=document.createElement("article");
    const number=document.createElement("span");number.className="eyebrow";number.textContent="ROUND "+pad(i+1);
    const marker=document.createElement("i");marker.className="archive-foe";marker.style.setProperty("--foe",enemy.color);marker.setAttribute("aria-hidden","true");
    const name=document.createElement("h3");name.textContent=enemy.name;
    const hint=document.createElement("p");hint.textContent=enemy.hint;
    card.append(marker,number,name,hint);$("enemyArchive").append(card);
  }
  show("home",false);
  return {
    show,
    begin(stage){runStage=stage;rewarded=false;testRun=developerEnabled;show("combat");},
    shiftShip(dir){return screen==="ships"&&shipPicker.move(dir);},
    canEnterAnother,
    isDeveloperEnabled(){return developerEnabled;},
    isTestRun(){return testRun;},
    hasSkill(id){return skillIds.has(id)&&loadout().equippedSkills.includes(id);},
    cosmetics(){return loadout().outfit;},
    canAccessShopItem(cost){return Number.isSafeInteger(cost)&&cost>=0&&(developerEnabled||progress.coins>=cost);},
    clear(){
      if(rewarded||![1,2,ANOTHER_STAGE].includes(runStage))return;
      rewarded=true;
      if(testRun)return;
      if(runStage===ANOTHER_STAGE){
        progress.anotherCleared=true;
        if(!progress.accessories.includes("wagahaiEars"))progress.accessories.push("wagahaiEars");
      }else if(!progress.cleared.includes(runStage))progress.cleared.push(runStage);
      progress.coins=Math.min(Number.MAX_SAFE_INTEGER,progress.coins+(runStage===ANOTHER_STAGE?ANOTHER_CLEAR_COINS:1));
      if(!saveAllowed)return;
      try{localStorage.setItem(progressKey,JSON.stringify(progress));saveMessage="クリア記録とコインを保存しました。";}
      catch{saveMessage="保存できませんでした。今回の進捗はこのタブ内のみです。";}
    },
    clearWasSaved(){return saveMessage==="クリア記録とコインを保存しました。";}
  };
})();
