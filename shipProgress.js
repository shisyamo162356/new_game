
/* Sortie XP is settled exactly once, without changing the active run's stats. */
const shipProgress=(()=>{
  const MAX_LEVEL=10, KEY="stomp-rush-2:ship-progression:v1";
  const gates=[0];
  for(let lv=1;lv<MAX_LEVEL;lv++)gates.push(gates.at(-1)+55+31*(lv-1));
  const CAP=gates.at(-1), unlock={hp:2,lv5:5,lv10:10};
  const BOUNTY=Object.freeze({
    normal:10,fast:12,stopGo:12,jumper:14,chaser:14,large:19,shooter:20,mirrorBoss:28,
    finalBoss:65,enduranceBoss:65,impactFace:13,impactSpring:14,impactMole:16,impactArmor:22,
    impactDice:18,impactBrace:19,impactSeam:23,impactBud:24,impactChime:25,impactForge:90
  });
  const CLEAR=[0,45,65];
  const keys=["hp","lv5","lv10"];
  const clampTotal=n=>Number.isFinite(n)?Math.max(0,Math.min(CAP,Math.floor(n))):0;
  function clean(data){
    const normalized={};
    for(const id of SHIP_IDS){
      const src=data?.[id];
      normalized[id]={total:clampTotal(src?.total),toggles:Object.fromEntries(keys.map(k=>[k,src?.toggles?.[k]!==false]))};
    }
    return normalized;
  }
  function load(){
    try{const raw=localStorage.getItem(KEY);return raw===null?null:clean(JSON.parse(raw));}catch{return null;}
  }
  let records=load()??clean(), sortie=null, anim=0;
  const devRecords=clean();
  for(const id of SHIP_IDS)devRecords[id].total=CAP;
  let panel=null, resultLevel=null, resultState=null, resultMeter=null, resultDetails=null;
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(records));return true;}catch{return false;}
  }
  function xpAt(total){
    const i=gates.findLastIndex(n=>n<=total), next=gates[i+1];
    return {level:i+1,xp:next===undefined?0:total-gates[i],needed:next===undefined?0:next-gates[i]};
  }
  function view(id,practice=false){
    const table=practice?devRecords:records;
    const row=table[id]??table.standard;
    const p=xpAt(row.total);
    return {...p,total:row.total,toggles:{...row.toggles},hpBonus:row.toggles.hp?.25*(p.level-1):0};
  }
  function active(key){
    return !!(sortie&&Object.hasOwn(unlock,key)&&sortie.config.level>=unlock[key]&&sortie.config.toggles[key]);
  }
  function toggle(id,key,practice=false){
    if(!practice)records=load()??records;
    const table=practice?devRecords:records;
    if(!Object.hasOwn(table,id)||!Object.hasOwn(unlock,key)||view(id,practice).level<unlock[key])return false;
    table[id].toggles[key]=!table[id].toggles[key];return practice||save();
  }
  function begin(ship,stage,practice){
    records=load()??records;
    sortie={ship,stage,practice,earned:0,defeated:new Set(),config:view(ship,practice),settled:false,result:null};
    if(anim){cancelAnimationFrame(anim);anim=0;}
    if(panel)panel.hidden=true;
  }
  function defeat(e){
    if(!sortie||sortie.settled||sortie.practice||sortie.defeated.has(e.id))return;
    sortie.defeated.add(e.id);
    sortie.earned+=Object.hasOwn(BOUNTY,e.type)?BOUNTY[e.type]:0;
  }
  function finish(cleared){
    if(!sortie||sortie.settled)return sortie?.result??null;
    sortie.settled=true;
    records=load()??records;
    const row=records[sortie.ship],before=sortie.practice?CAP:row.total,clear=cleared&&!sortie.practice?(sortie.stage===ANOTHER_STAGE?ANOTHER_CLEAR_XP:CLEAR[sortie.stage]):0;
    const earned=sortie.earned+clear;
    const after=sortie.practice?before:clampTotal(before+earned);
    let saved=true;
    if(!sortie.practice&&after!==before){row.total=after;saved=save();}
    sortie.result={ship:sortie.ship,before,after,defeat:sortie.earned,clear,earned,saved,practice:sortie.practice};
    renderResult(sortie.result);
    return sortie.result;
  }
  function buildPanel(){
    panel=document.createElement("section");panel.id="shipXpResult";panel.className="ship-xp-result";
    panel.setAttribute("aria-label","\u6a5f\u4f53\u7d4c\u9a13\u5024");
    const header=document.createElement("div");header.className="ship-xp-head";
    resultLevel=document.createElement("strong");resultState=document.createElement("span");
    resultState.className="ship-xp-state";header.append(resultLevel,resultState);
    resultMeter=document.createElement("progress");resultMeter.max=1;resultMeter.setAttribute("aria-label","\u6b21\u306e\u30ec\u30d9\u30eb\u3078\u306eXP");
    resultDetails=document.createElement("small");
    panel.append(header,resultMeter,resultDetails);document.getElementById("resultActions").prepend(panel);
  }
  function renderResult(res){
    if(!panel)buildPanel();
    panel.hidden=false;
    panel.style.setProperty("--result-ship",SHIP_COLORS[res.ship]);
    panel.classList.remove("level-up");
    const from=xpAt(res.before),to=xpAt(res.after),gain=to.level-from.level;
    const details=res.practice?"\u958b\u767a\u8005\u30e2\u30fc\u30c9\uff1aXP\u306f\u4fdd\u5b58\u3055\u308c\u307e\u305b\u3093":
      "\u6483\u7834 "+res.defeat+" XP / \u30af\u30ea\u30a2\u30dc\u30fc\u30ca\u30b9 "+res.clear+" XP"+
      (res.earned>res.after-res.before?" / Lv.10\u4e0a\u9650":"")+
      (!res.saved?" / \u4eca\u56de\u306f\u30d6\u30e9\u30a6\u30b6\u306b\u4fdd\u5b58\u3067\u304d\u307e\u305b\u3093\u3067\u3057\u305f":"");
    resultDetails.textContent=details;
    let last=from.level;
    const paint=(total,done=false)=>{
      const p=xpAt(total);
      resultLevel.textContent=SHIP_LABELS[res.ship]+"  /  Lv."+p.level;
      resultMeter.value=p.needed?p.xp/p.needed:1;
      resultState.textContent=(done&&gain?"LEVEL UP! \u00d7"+gain+"  /  ":"")+
        (!res.practice?"+"+res.earned+" XP  /  ":"")+
        (p.needed?p.xp+" / "+p.needed+" XP":"MAX");
      if(p.level>last){last=p.level;panel.classList.add("level-up");playMenuCue("levelUp");}
    };
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(!res.earned||res.before===res.after||reduced){paint(res.after,true);return;}
    paint(res.before);
    const duration=Math.min(1850,650+res.earned*4),start=performance.now();
    const tick=now=>{
      const t=Math.max(0,Math.min(1,(now-start)/duration));
      paint(t>=1?res.after:Math.floor(res.before+(res.after-res.before)*t),t>=1);
      anim=t>=1?0:requestAnimationFrame(tick);
    };
    anim=requestAnimationFrame(tick);
  }
  window.addEventListener("storage",e=>{if(e.key===KEY)records=load()??records;});
  return {view,toggle,begin,active,defeat,finish,hpBonus:()=>active("hp")?sortie.config.hpBonus:0};
})();
