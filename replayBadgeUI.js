
/* Achievement decorations are presentation only; samples never enter storage. */
const replayBadgeUI=(()=>{
  const tags=[
    ["noHeal","回復なし","green"],["legit","正攻法","gold"],["noDamage","ノーダメ","red"]
  ];
  function decorate(card, flags={}){
    const active=tags.filter(([key])=>flags?.[key]===true);
    card.classList.add("replay-badged");
    card.dataset.replayTier=String(active.length);
    card.dataset.replayPalette=active.map(([, ,color])=>color).join("-");
    card.querySelector(":scope > .replay-badges")?.remove();
    const badgeRow=document.createElement("span");
    badgeRow.className="replay-badges";
    badgeRow.setAttribute("role","group");
    badgeRow.setAttribute("aria-label","達成条件");
    if(!active.length){
      const none=document.createElement("span");
      none.className="replay-badge replay-badge-none";none.textContent="条件タグなし";
      badgeRow.append(none);
    }
    for(const [key,name,color] of active){
      const badge=document.createElement("span");
      badge.className="replay-badge";badge.dataset.badge=color;badge.dataset.condition=key;
      badge.textContent=name;
      badgeRow.append(badge);
    }
    card.append(badgeRow);
    return card;
  }
  function renderPreview(active){
    const area=document.getElementById("replayBadgePreview");
    const list=document.getElementById("replayBadgeSamples");
    if(!active){area.hidden=true;list.replaceChildren();return;}
    if(!list.children.length){
      for(let mask=0;mask<8;mask++){
        const card=document.createElement("article");card.className="replay-badge-sample";
        const heading=document.createElement("strong");
        heading.textContent="SAMPLE "+String(mask+1).padStart(2,"0");
        card.append(heading);
        const flags=Object.fromEntries(tags.map(([key],n)=>[key,Boolean(mask&(1<<n))]));
        decorate(card,flags);list.append(card);
      }
    }
    area.hidden=false;
  }
  return {decorate,renderPreview};
})();
