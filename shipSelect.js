
/* Selection preview uses vector animation; the simulation starts only after a launch. */
const shipPicker=(()=>{
 const $=id=>document.getElementById(id);
 const rail=$("shipRail"), preview=$("shipPreview");
 const entries=[
  [
    "standard",
    "01 / BALANCED",
    "#73e8e2",
    "スタンダード型",
    "盾・踏み・ショット",
    "基本を覚えたいならこの機体。",
    "回転盾で弾を消す・反射する",
    "遠くの敵はショット。盾が邪魔なときはしまい、上から踏む。",
    "特殊な追尾弾や追加の回復はない。"
  ],
  [
    "shooter",
    "02 / HOMING",
    "#b6a9ff",
    "弾幕シューター型",
    "装甲を迂回する追尾弾",
    "距離を取って、途切れず撃ちたい人向け。",
    "HPを持つ敵は、装甲越しでも削れる",
    "敵の方向へショット長押し。オプション一つが秒5発。標準は秒10発、Lv5で15発、Lv10で最大20発。1発0.05、弾は引き返さない。",
    "盾なし。ダイスなどHPで倒せない仕掛けは別に攻略する。"
  ],
  [
    "parry",
    "03 / COUNTER",
    "#ffc978",
    "変則型",
    "成功から連続パリィ",
    "弾を避けるだけでなく、受け流して攻めたい人向け。",
    "パリィ成功で0.5秒無敵。すぐ次のパリィも狙える",
    "被弾直前にショット。成功3回で必殺技準備。無敵中は連続パリィ、終了後は次のショットで必殺技。敵の背後に回り、全画面へ強衝撃波＋ショット属性（通常の敵に10ダメージ、対象弾を38％で消去）。",
    "通常ショットなし。押しただけでは無敵にならない。"
  ],
  [
    "beginner",
    "04 / SUPPORT",
    "#a5f29d",
    "初心者寄り添い型",
    "HP・回復・ボム ×2",
    "被弾しても立て直しやすく、パターンを覚えたい人向け。",
    "出すと盾は3枚。盾のON/OFFとは別に、20％で被弾を防いで周囲の弾も消す",
    "HP10・全回復20／10／4回（難易度順）・耐久ボム4回。弾は一度止まってから敵に向けて拡散。",
    "攻撃力¼。耐久時間・必要ギミック回数は1.5倍（端数切り上げ）。"
  ]
];
 let selected=0;
 function art(id){
  const square='<rect x="97" y="57" width="26" height="26" rx="2" fill="var(--ship)" stroke="#eafcff" stroke-width="2"/><path d="M105 70h10m-5-5v10" stroke="#132034" stroke-width="2"/>';
  const base='<path d="M20 105h320M42 22h276" stroke="#324663" stroke-dasharray="3 7"/><circle cx="270" cy="67" r="21" fill="none" stroke="#f59b9b" stroke-dasharray="3 4"/><rect x="263" y="60" width="14" height="14" fill="#f59b9b"/>';
  let move="";
  if(id==="standard"||id==="beginner"){
    move='<g class="ship-spin" fill="var(--ship)"><rect x="143" y="62" width="15" height="15" rx="2"/>'+(id==="beginner"?'<rect x="85" y="98" width="15" height="15" rx="2"/><rect x="85" y="24" width="15" height="15" rx="2"/>':'')+'</g>';
  }
  if(id==="standard")move+='<path class="ship-line" d="M132 70h114" stroke="var(--ship)" stroke-width="3"/>';
  if(id==="shooter")move='<g class="ship-spin" fill="var(--ship)"><circle cx="145" cy="70" r="5"/><circle cx="75" cy="70" r="5"/></g><g class="ship-line" fill="none" stroke="var(--ship)" stroke-width="4" opacity=".65"><path d="M145 45q27 -17 61 -2t45 20"/><path d="M143 91q27 17 60 1t48 -20"/></g>';
  if(id==="parry")move='<circle class="ship-pulse" cx="110" cy="70" r="61" fill="none" stroke="var(--ship)" stroke-width="3"/><path d="M192 69h42m-35-6-7 6 7 6" stroke="#f59b9b" fill="none"/><g fill="var(--ship)"><rect x="89" y="113" width="12" height="4"/><rect x="104" y="113" width="12" height="4"/><rect x="119" y="113" width="12" height="4"/></g>';
  if(id==="beginner")move+='<circle cx="189" cy="70" r="6" fill="var(--ship)" /><path class="ship-line" d="M192 70h55m-55 0 50-18m-50 18 50 18" stroke="var(--ship)" stroke-width="2"/>';
  return '<svg viewBox="0 0 360 126" focusable="false">'+base+move+square+'</svg>';
 }
 function select(i,focus=false){
  selected=(i+entries.length)%entries.length;
  const [id,tag,color,name,badge,info,strong,how,tradeoff]=entries[selected];
  $("shipClass").textContent=tag;$("shipName").textContent=name;$("shipInfo").textContent=info;
  $("shipDetails").style.setProperty("--ship",color);
  $("shipStrength").textContent=strong;$("shipHow").textContent=how;$("shipTradeoff").textContent=tradeoff;
  preview.style.setProperty("--ship",color);preview.innerHTML=art(id);
  [...rail.children].forEach((b,j)=>b.setAttribute("aria-pressed",String(selected===j)));
  const btn=rail.children[selected];
  const motion=matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth";
  rail.scrollTo({left:btn.offsetLeft-(rail.clientWidth-btn.offsetWidth)/2,behavior:motion});
  if(focus)btn.focus({preventScroll:true});
 }
 for(const [i,[id,tag,color,name,badge]] of entries.entries()){
  const b=document.createElement("button");b.type="button";b.dataset.ship=id;b.style.setProperty("--ship",color);
  const meta=document.createElement("small"), title=document.createElement("b");
  const highlight=document.createElement("span");highlight.className="ship-card-strength";
  meta.textContent=tag;title.textContent=name;highlight.textContent=badge;b.append(meta,title,highlight);rail.append(b);
  b.addEventListener("click",()=>select(i,true));
 }
 const move=dir=>{select(selected+dir,true);return true;};
 $("shipPrev").addEventListener("click",()=>move(-1));$("shipNext").addEventListener("click",()=>move(1));
 document.addEventListener("keydown",e=>{
  if(document.querySelector('[data-screen="ships"]').hidden||e.repeat)return;
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}
  if(e.key==="Enter"&&(rail.contains(e.target)||!e.target.closest?.("button"))){e.preventDefault();$("launchShip").click();}
 });
 return {
  open(id,name,dev){$("shipDestination").textContent=(id===ANOTHER_STAGE?"ANOTHER":"STAGE "+String(id).padStart(2,"0"))+" / "+name+(dev?" / DEV":"");},
  focus(){select(selected,true);},
  current:()=>entries[selected][0],move
 };
})();
