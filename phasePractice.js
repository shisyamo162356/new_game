
/* Developer-only phase starts use the same initializers as a normal run. */
const DEV_BOSS_PHASES={
  enduranceBoss:[
    ["duel","第2形態：近接戦"],["warning","最終耐久：警告"],["laser","レーザー耐久"],["mixed","弾幕・レーザー混合"],["cataclysm","最終発狂"],["finishCharge","フィニッシュ：チャージ"]
  ],
  impactForge:[
    ["walls","第1形態：金壁"],["clusterFirst","第1形態：気合避け"],["duel","第2形態：弾アーマー"],["core","第2形態：コア露出"],["cube","最終形態：回転パズル"],
    ["warning","最終耐久：警告"],["mix","最終耐久：曲がる弾・チャクラム"],["ofuda","最終耐久：お札の雨"],
    ["sweep","発狂：高速横断（3連）"],["laser1","発狂：屈折レーザー1"],["laser2","発狂：屈折レーザー2"],["sweepOne","発狂：高速横断（単発）"],["miss","発狂：ミスディレクション"],["cluster","発狂：大輪の弾幕"],["down","炉心ダウン：衝撃波3回"]
  ]
};
function validDevBossPhase(type,key){
  return (DEV_BOSS_PHASES[type]||[]).some(([id])=>key===id);
}
function startDevBossPhase(e,key){
  if(!campaignUI.isTestRun()||!e?.alive||!validDevBossPhase(e.type,key))return false;
  if(e.type==="enduranceBoss"){
    beginFinalForm(e);
    if(key==="duel")setFinalMove(e,"duel",4.4);
    else if(key==="finishCharge"){
      e.hp=0;
      setFinalMove(e,"finishCharge",Infinity);
    }else{
      e.hp=FINAL_SEAL_HP;
      startFinalSurvival(e,key);
    }
    return true;
  }
  if(key==="walls"||key==="clusterFirst"){
    e.survivalClock=key==="walls"?FORGE_OPENING:FORGE_WALL_END;
    e.survive=shipEndurance(FORGE_SURVIVAL-e.survivalClock);
    setupForgePart(e,key==="walls"?1:2);
  }else if(key==="duel"||key==="core"){
    startForgeArmor(e);
    if(key==="core")forgeOpenCore(e);
  }else{
    forgeStartCube(e);
    if(key==="cube")return true;
    e.hp=1;e.cube.index=FORGE_CUBE_CODES.length;e.cube.intro=0;
    forgeStartLast(e);
    const q=e.cube.last;
    if(key==="mix")forgeLastMix(e);
    else if(key==="ofuda"){
      forgeLastClear(e);
      Object.assign(q,{stage:"ofuda",t:0,next:.18});
    }else if(key!=="warning"){
      q.stage="frenzy";
      q.step=key==="down"?FORGE_LAST_STEPS.length-1:FORGE_LAST_STEPS.indexOf(key)-1;
      forgeLastNext(e);
    }
  }
  return true;
}
