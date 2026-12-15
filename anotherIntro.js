/* Scene-only; the future boss can attach a battle handler here, separate from numbered stages. */
const anotherIntro=(()=>{
  const byId=id=>document.getElementById(id);
  const scene=byId("anotherArena"),speaker=byId("anotherSpeaker"),line=byId("anotherLine");
  const next=byId("anotherNext"),choices=byId("anotherChoices"),retreat=byId("anotherRetreat"),refuse=byId("anotherRefuse"),
    back=byId("anotherBack"),banner=byId("anotherBattleTitle");
  const greeting=[
    "……",
    "ここは通常のプレイヤーが訪れることは決してないアナザーワールド。",
    "選べ、撤退か強制追放か"
  ];
  const challenge=[
    "悪いが選択肢に無い回答は敵対と捉えるぞ",
    "部外者の断りは効力を成さない。これもまた理"
  ];
  let step=0, phase="closed",timer=0,handlers=null;
  const focus=el=>el.focus({preventScroll:true});
  function showLine(){
    const lines=phase==="challenge"?challenge:greeting;
    line.textContent=lines[step];
    speaker.textContent="？？？";
    const deciding=phase==="greeting"&&step===lines.length-1;
    next.hidden=deciding;choices.hidden=!deciding;
    focus(deciding?retreat:next);
  }
  function close(){clearTimeout(timer);phase="closed";handlers=null;setAnotherBattleMusic(false); }
  function open(actions){
    close();handlers=actions;step=0;phase="entry";
    scene.dataset.beat="entry";speaker.textContent="SIGNAL / 接近中";line.textContent="……";
    next.hidden=true;choices.hidden=true;back.hidden=true;banner.hidden=true;
    const enter=()=>{
      if(phase!=="entry")return;
      phase="greeting";scene.dataset.beat="dialogue";showLine();
    };
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)enter();
    else timer=setTimeout(enter,1700);
  }
  next.addEventListener("click",()=>{
    if(!["greeting","challenge"].includes(phase)||next.hidden)return;
    step++;
    if(phase==="challenge"&&step===challenge.length){
      phase="standby";scene.dataset.beat="battle";banner.hidden=false;next.hidden=true;
      speaker.textContent="ANOTHER / BOSS ONLY";line.textContent="";
      timer=setTimeout(()=>{
        if(phase!=="standby"||handlers?.battle?.())return;
        line.textContent="戦闘を開始できませんでした。";back.hidden=false;focus(back);
      },620);
      return;
    }
    showLine();
  });
  retreat.addEventListener("click",()=>{if(!choices.hidden&&phase==="greeting")handlers?.retreat();});
  refuse.addEventListener("click",()=>{
    if(choices.hidden||phase!=="greeting")return;
    step=0;phase="challenge";scene.dataset.beat="challenge";
    setAnotherBattleMusic(true);showLine();
  });
  back.addEventListener("click",()=>{if(phase==="standby")handlers?.back();});
  return {open,close};
})();
