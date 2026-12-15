// Presentation only: the current Stage 01 uses the original enemy sequence.
const stageUI = (() => {
  const combat=document.getElementById("combatDeck");
  const viewport=combat.querySelector(".viewport");
  const stock=combat.querySelector(".quick");
  const tactics=combat.querySelector(".tactics");
  const layout=new ResizeObserver(fitCombat);
  for(const el of [document.querySelector(".mast"),combat.querySelector(".stagebar"),combat.querySelector(".telemetry"),combat.querySelector(".battle-cue"),stock])layout.observe(el);
  window.addEventListener("resize",fitCombat);
  function fitCombat(){
    if(combat.hidden)return;
    const top=viewport.getBoundingClientRect().top+window.scrollY;
    const room=window.innerHeight-top-stock.offsetHeight-10;
    // Scroll rather than shrinking the field into an unreadable strip on exceptionally short windows.
    combat.style.setProperty("--fit-board-width",Math.max(212,Math.floor(room))*16/9+"px");
    const guideTop=tactics.getBoundingClientRect().top+window.scrollY;
    combat.style.setProperty("--fit-guide-height",Math.max(150,window.innerHeight-guideTop-10)+"px");
  }
  const byId = id => document.getElementById(id);
  const root = document.querySelector(".cabinet");
  const roundTrack = byId("roundTrack");
  const lifeTrack = byId("lifeTrack");
  const two = n => String(n).padStart(2,"0");
  let last = "";
  const segments = (el, count) => {
    if(el.childElementCount !== count) {
      el.replaceChildren(...Array.from({length: count}, () => document.createElement("i")));
    }
    return [...el.children];
  };
  function getCue(enemy, final, laser) {
    if(gameState==="title") return ["READY","踏む・守る・撃つ","稽古の門番で、まず3つの攻撃を試そう。","#82f4cf","intro"];
    if(activeStage===ANOTHER_STAGE)return anotherFight.cue();
    if(gameState==="win") return [activeStage===2?"STAGE 02 CLEAR":"STAGE 01 CLEAR",activeStage===2?IMPACT_TITLE+"を突破":"原点の連戦を踏破",campaignUI.isTestRun()?"DEV：保存なし。Enter または画面クリックで戻る。":"コイン＋1。Enter または画面クリックでステージ画面へ。","#ffc978","result"];
    if(gameState==="gameover") return ["RETRY","もう一度挑戦",(campaignUI.isTestRun()&&retryRound>1)?"Enter または画面クリックで、選んだ敵から再開。":"Enter または画面クリックで、このステージの最初から。","#ff9691","result"];
    if(gameState==="pause") return ["PAUSE","一時停止",controlLabel("pause")+"、または「つづける」で再開。","#ffc978","pause"];
    if(!enemy) return ["NEXT / "+two(round),getEnemyType().name,getEnemyType().hint||"踏み・盾・ショットを使い分ける。",getEnemyType().color,"intro"];
    if(activeStage===2){
      const data=getEnemyType();
      if(enemy?.type==="impactLesson"){
        const lesson=IMPACT_LESSONS[enemy.lesson];
        const tip=impactLessonInstruction(enemy);
        return ["練習 "+Math.min(enemy.lesson+1,5)+" / 5",lesson?.[0]||"練習完了",tip,data.color,"impact"];
      }
      if(enemy?.type==="impactForge"){
        const [title,tip]=forgeCue(enemy);
        return ["STAGE 02 BOSS"+(forgeTightPlayerHitbox()?" / 被弾判定 2×2":""),title,tip,data.color,"hazard"];
      }
      if(enemy?.type==="impactChime"){
        const [title,tip]=impactChimeGuide(enemy);
        return ["共鳴 "+(enemy.maxHp-enemy.hp)+" / "+enemy.maxHp,title,tip,data.color,"impact"];
      }
      return ["IMPACT / "+two(round),data.name,data.hint,data.color,"impact"];
    }
    if(final?.move==="finishCharge" || final?.move==="finishBurst") return ["FINISH","フィニッシュ",(controls.inputDevice()==="gamepad"?controlLabel("primary"):"左クリック / "+controlLabel("primary"))+" を連打して力を溜める。","#ffc978","final"];
    if(final?.move==="warning") return ["WARNING","最終耐久に備える","耐久に入るとショットがボムに切り替わる。","#ffc978","hazard"];
    if(laser) return laser.moveToLive ?
      ["LASER // MOVE","水色：動き続ける","光が通過する間は移動かジャンプ。緑の安全圏が出たら範囲内へ。","#89efff","hazard"] :
      ["LASER // STOP","橙：その場で止まる","光が通過するときは移動しない。緑の安全圏が出たら範囲内へ。","#ffc17f","hazard"];
    if(enemy?.type==="enduranceBoss" || finalHasDanmaku(final)) return ["BARRAGE","弾幕を見切る","狙いが付いたら発射後に横へ。自機外しでは隙間を使う。","#cfbaff","hazard"];
    if(enemy?.type==="sequenceBoss"){
      const heal=controls.inputDevice()==="gamepad"?controlLabel("heal"):"右クリック / "+controlLabel("heal");
      if(enemy.recoveryLesson==="focus") return ["TRAINING 04 / 05","低速移動",focusLessonHint(),"#82f4cf","intro"];
      if(enemy.recoveryLesson==="heal") return ["TRAINING 05 / 05",heal+" で全回復","練習では回復回数を消費しない。","#82f4cf","intro"];
      if(enemy.recoveryLesson) return ["TRAINING 05 / 05","回復の練習","予告の弾幕でHPが減る。"+heal+" で回復しよう。","#ffc978","intro"];
      const step=bossStep(enemy).attack;
      if(shipIs("shooter")&&step==="shield")return ["TRAINING 01 / 05","オプションから撃つ","敵へ照準を合わせ、ショットを長押し。","#bdb1ff","intro"];
      if(shipParryLesson(enemy))return ["TRAINING 03 / 05","接触直前にパリィ","敵に触れる寸前に "+shipPrimaryLabel()+"。盾をしまうと練習しやすい。","#ffc978","intro"];
      if(step==="shield") return ["TRAINING 01 / 05","青い盾を当てる","敵に近づき、回転している盾を本体に当てよう。","#89efff","intro"];
      if(step==="stomp") return ["TRAINING 02 / 05","上から踏みつける",shieldEnabled?controlLabel("guard")+" で盾をしまい、"+controlLabel("jump")+" で跳ぶ。":"盾はOFF。上から落ちて敵を踏もう。","#ffc978","intro"];
      return ["TRAINING 03 / 05","狙ってショット",(shieldEnabled||shipIs("beginner")||shipIs("shooter"))?(controls.inputDevice()==="gamepad"?"右スティックで狙い、"+controlLabel("primary")+" で撃つ。":"敵にカーソルを合わせて左クリック。"):controlLabel("guard")+" で盾をONに戻してから、敵を狙って撃つ。","#ffc978","intro"];
    }
    if(enemy?.type==="mirrorBoss"&&shipIs("shooter"))return ["REFLECT","敵弾をショットで撃ち返す","本体でなく、向かってきた弾に照準を合わせよう。","#82f4cf","duel"];
    if(enemy?.type==="mirrorBoss"&&shipIs("parry"))return ["REFLECT","接触寸前のパリィで撃ち返す",shipPrimaryLabel()+" で反射。邪魔なら盾をしまおう。","#82f4cf","duel"];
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
    const practiceHits=anotherFight.practiceHits();
    const stamp = [gameState,activeStage,round,score,player.hp,shipMaxHp(),enemy?.type,controls.inputDevice(),controls.version(),practiceHits,...cue].join("|");
    if(stamp===last) return;
    last=stamp;
    root.dataset.state=gameState;
    byId("pauseResume").textContent="つづける ("+controlLabel("pause")+")";
    byId("battlePause").querySelector("kbd").textContent=controlLabel("pause");
    byId("battlePause").hidden=gameState!=="play";
    byId("resultActions").hidden=gameState!=="win"&&gameState!=="gameover";
    byId("resultRetry").hidden=gameState!=="gameover";
    byId("replaySave").hidden=gameState!=="win"||campaignUI.isTestRun();
    byId("replayStatus").hidden=gameState!=="win"||campaignUI.isTestRun();
    const rewards=byId("anotherClearRewards");
    rewards.hidden=gameState!=="win"||activeStage!==ANOTHER_STAGE;
    if(!rewards.hidden)rewards.textContent=campaignUI.isTestRun()?"開発者モード：報酬・リプレイは保存されません":
      "+"+ANOTHER_CLEAR_COINS+" COIN ／ 吾輩の猫耳（更衣室）"+(campaignUI.clearWasSaved()?"":" ／ 進捗の永続保存は未確認");
    byId("roundLabel").textContent=two(round);
    byId("battleStageNo").textContent=activeStage===ANOTHER_STAGE?"ANOTHER":"STAGE "+two(activeStage);
    byId("battleStageName").textContent=activeStage===ANOTHER_STAGE?"アナザーワールド":activeStage===2?IMPACT_TITLE:"原点の連戦";
    byId("roundTotal").textContent=two(currentEnemyList().length);
    byId("enemyName").textContent=gameState==="win"?"踏破完了":enemy?.name||data.name;
    byId("enemyState").textContent=gameState==="title"?"FIRST OPPONENT":gameState==="win"?"RESULT":enemy?"OPPONENT":"NEXT OPPONENT";
    byId("enemySwatch").style.setProperty("--foe",enemy?.color||data.color);
    byId("scoreLabel").textContent=two(score);
    const maxHp=shipMaxHp(),cells=Math.ceil(maxHp),lastCell=maxHp-(cells-1);
    byId("lifeLabel").textContent=Number(player.hp.toFixed(2))+" / "+maxHp;
    roundTrack.style.setProperty("--round-count",currentEnemyList().length);
    segments(roundTrack,currentEnemyList().length).forEach((b,i)=>{b.className=(gameState==="win"||i<round-1)?"done":i===round-1?"here":"";});
    lifeTrack.style.gridTemplateColumns=Array.from({length:cells},(_,i)=>(i===cells-1?lastCell:1)+"fr").join(" ");
    segments(lifeTrack,cells).forEach((b,i)=>{
      const share=Math.min(1,Math.max(0,(player.hp-i)/(i===cells-1?lastCell:1)));
      b.className=share>=1?"full":"";
      const fill=player.hp<=1?"#ff8d88":"var(--mint)";
      b.style.background=share>0&&share<1?"linear-gradient(90deg,"+fill+" "+(share*100)+"%,#2e3c53 "+(share*100)+"%)":"";
    });
    lifeTrack.classList.toggle("critical",player.hp<=1);
    byId("cueTag").textContent=cue[0]+(practiceHits===null?"":" / DEV・被弾 "+practiceHits+"回")+(canSkipStageTutorial()?" / "+controlLabel("skip")+"：チュートリアルをスキップ":"");
    byId("cueTitle").textContent=cue[1];
    byId("cueCopy").textContent=cue[2];
    byId("cueTag").parentElement.style.setProperty("--cue",cue[3]);
  };
})();

function impactLessonInstruction(e){
  if(e.lesson===4)return focusLessonHint();
  if(e.lesson===0||e.lesson===1)return (e.lesson===0?"低い位置から ":"二段ジャンプから ")+controlLabel("dive")+" で急降下";
  if(e.lesson===2||e.lesson===3)return shipIs("parry")?"標的に近づいて "+shipPrimaryLabel()+" でパリィ":(e.lesson===2?"ピンクの刃":"紫の弾")+"に照準を合わせ、"+shipPrimaryLabel()+" で撃つ";
  return "次は転面ブロック。";
}
function drawImpactTraining(){
  const e=activeStage===2&&enemies.find(a=>a.alive&&a.type==="impactLesson");
  if(!e||gameState!=="play")return;
  const lesson=IMPACT_LESSONS[e.lesson];
  ctx.save();ctx.fillStyle="#14223be9";ctx.fillRect(106,87,428,58);
  ctx.strokeStyle="#78f2e1";ctx.strokeRect(106.5,87.5,427,57);ctx.fillStyle="#78f2e1";ctx.fillRect(106,87,3,58);
  ctx.textAlign="center";ctx.font="bold 11px system-ui";ctx.fillText("TRAINING / "+Math.min(e.lesson+1,5)+"・5",320,102);
  ctx.font="bold 15px system-ui";ctx.fillStyle="#f3f9ff";ctx.fillText(lesson?.[0]||"練習完了",320,119,406);
  ctx.font="12px system-ui";ctx.fillStyle="#bcdbea";ctx.fillText(impactLessonInstruction(e),320,136,406);ctx.restore();
}
