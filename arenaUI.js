// Presentation only: the current Stage 01 uses the original enemy sequence.
const stageUI = (() => {
  const byId = id => document.getElementById(id);
  const root = document.querySelector(".cabinet");
  const roundTrack = byId("roundTrack");
  const lifeTrack = byId("lifeTrack");
  const controls = byId("controlGuide");
  const hazards = byId("hazardGuide");
  const two = n => String(n).padStart(2,"0");
  let last = "", mode = "";
  const segments = (el, count) => {
    if(el.childElementCount !== count) {
      el.replaceChildren(...Array.from({length: count}, () => document.createElement("i")));
    }
    return [...el.children];
  };
  function getCue(enemy, final, laser) {
    if(gameState==="title") return ["READY","踏む・守る・撃つ","稽古の門番で、まず3つの攻撃を試そう。","#82f4cf","intro"];
    if(gameState==="win") return [activeStage===2?"STAGE 02 CLEAR":"STAGE 01 CLEAR",activeStage===2?IMPACT_TITLE+"を突破":"原点の連戦を踏破",campaignUI.isTestRun()?"DEV：保存なし。Enter または画面クリックで戻る。":"コイン＋1。Enter または画面クリックでステージ画面へ。","#ffc978","result"];
    if(gameState==="gameover") return ["RETRY","もう一度挑戦",(campaignUI.isTestRun()&&retryRound>1)?"Enter または画面クリックで、選んだ敵から再開。":"Enter または画面クリックで、このステージの最初から。","#ff9691","result"];
    if(gameState==="pause") return ["PAUSE","一時停止","Pキーで対戦に戻る。","#ffc978","pause"];
    if(activeStage===2){
      const data=getEnemyType();
      if(enemy?.type==="impactForge"){
        const [title,tip]=forgeCue(enemy);
        return ["STAGE 02 BOSS",title,tip,data.color,"hazard"];
      }
      if(enemy?.type==="impactChime"){
        const [title,tip]=impactChimeGuide(enemy);
        return ["共鳴 "+(enemy.maxHp-enemy.hp)+" / "+enemy.maxHp,title,tip,data.color,"impact"];
      }
      return ["IMPACT / "+two(round),data.name,enemy?"S / ↓で床を叩く。"+data.hint:data.hint,data.color,"impact"];
    }
    if(final?.move==="finishCharge" || final?.move==="finishBurst") return ["FINISH","フィニッシュ","ダウン中に左クリックを連打して力を溜める。","#ffc978","final"];
    if(final?.move==="warning") return ["WARNING","最終耐久に備える","耐久に入るとショットがボムに切り替わる。","#ffc978","hazard"];
    if(laser) return laser.moveToLive ?
      ["LASER // MOVE","水色：動き続ける","光が通過する間は移動かジャンプ。緑の安全圏が出たら範囲内へ。","#89efff","hazard"] :
      ["LASER // STOP","橙：その場で止まる","光が通過するときは移動しない。緑の安全圏が出たら範囲内へ。","#ffc17f","hazard"];
    if(enemy?.type==="enduranceBoss" || finalHasDanmaku(final)) return ["BARRAGE","弾幕を見切る","狙いが付いたら発射後に横へ。自機外しでは隙間を使う。","#cfbaff","hazard"];
    if(enemy?.type==="sequenceBoss"){
      if(enemy.recoveryLesson==="heal") return ["TRAINING 04 / 04","右クリックで全回復","練習では回復回数を消費しない。","#82f4cf","intro"];
      if(enemy.recoveryLesson) return ["TRAINING 04 / 04","回復の練習","予告の弾幕でHPが減る。右クリックに備えよう。","#ffc978","intro"];
      const step=bossStep(enemy).attack;
      if(step==="shield") return ["TRAINING 01 / 04","青い盾を当てる","敵に近づき、回転している盾を本体に当てよう。","#89efff","intro"];
      if(step==="stomp") return ["TRAINING 02 / 04","上から踏みつける",shieldEnabled?"Eで盾をしまい、W / Spaceで跳ぶ。":"盾はOFF。上から落ちて敵を踏もう。","#ffc978","intro"];
      return ["TRAINING 03 / 04","狙ってショット",shieldEnabled?"敵にカーソルを合わせて左クリック。":"Eで盾をONに戻してから、敵を狙って撃つ。","#ffc978","intro"];
    }
    if(enemy?.type==="mirrorBoss") return ["REFLECT","撃つより、返す","敵の弾を回転盾に当てて反射させる。自分のショットは効かない。","#82f4cf","duel"];
    if(final) return ["BOSS DUEL","有効打を見極める","画面の「有効」表示に従う。違う攻撃には即座に反撃が来る。","#ff99ca","final"];
    return ["DUEL","耐性を見て攻める","黄は踏み無効、青は盾無効、紫は弾を反射。色が変わったら攻め方も変えよう。","#ffc978","duel"];
  }
  return function sync() {
    const enemy = enemies.find(e=>e.alive);
    const final = findFinalBoss();
    const laser = final ? finalWave(final) : null;
    const data = getEnemyType();
    const cue = getCue(enemy, final, laser);
    const stamp = [gameState,activeStage,round,score,player.hp,enemy?.type,...cue].join("|");
    if(stamp===last) return;
    last=stamp;
    root.dataset.state=gameState;
    byId("roundLabel").textContent=two(round);
    byId("battleStageNo").textContent="STAGE "+two(activeStage);
    byId("battleStageName").textContent=activeStage===2?IMPACT_TITLE:"原点の連戦";
    byId("roundTotal").textContent=two(currentEnemyList().length);
    byId("enemyName").textContent=gameState==="win"?"踏破完了":enemy?.name||data.name;
    byId("enemyState").textContent=gameState==="title"?"FIRST OPPONENT":gameState==="win"?"RESULT":enemy?"OPPONENT":"NEXT OPPONENT";
    byId("enemySwatch").style.setProperty("--foe",enemy?.color||data.color);
    byId("scoreLabel").textContent=two(score);
    byId("lifeLabel").textContent=player.hp+" / "+MAX_HP;
    segments(roundTrack,currentEnemyList().length).forEach((b,i)=>{b.className=(gameState==="win"||i<round-1)?"done":i===round-1?"here":"";});
    segments(lifeTrack,MAX_HP).forEach((b,i)=>{b.className=i<player.hp?"full":"";});
    lifeTrack.classList.toggle("critical",player.hp<=1);
    byId("cueTag").textContent=cue[0];
    byId("cueTitle").textContent=cue[1];
    byId("cueCopy").textContent=cue[2];
    byId("cueTag").parentElement.style.setProperty("--cue",cue[3]);
    if(cue[4]!==mode && cue[4]!=="pause"){
      mode=cue[4];
      if(mode==="hazard"){controls.open=false;hazards.open=true;}
      if(mode==="intro"||mode==="impact"){controls.open=true;hazards.open=false;}
    }
  };
})();
