// ゲーム全体の管理

let gameState = "title";
let activeStage = 1;
let retryRound = 1;
let score = 0;
const STOMP_SHAKE_TIME = 0.16;
let stompShake = 0;
function triggerStompShake() {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) stompShake = STOMP_SHAKE_TIME;
}
function usePrimaryAction(bombKey=false) {
  if(forgeWallShotMode()||forgeLastBombMode())return bombKey?useShieldBomb():firePlayerShot();
  return inBombPhase() ? useShieldBomb() : firePlayerShot();
}

// 回転する盾
const shield = {
  x: 0,
  y: 0,
  w: 18,
  h: 18,
  angle: 0,
  radius: 52,
  speed: 3
};

let activeShields = [shield];
let stolenShields = [];
let shieldEnabled = true;

// 盾の位置を更新
function updateShield(dt) {
  shield.angle += shield.speed * dt;
  stolenShields=[];

  if (isBombActive()) {
    updateBombShields(dt);
    activeShields = power.bombShields;
    return;
  }

  const boss=findFinalBoss();
  const thief=boss && boss.stolenTime>0 ? boss : null;
  if(impactBuried()||(!thief&&!shieldEnabled&&!impactCharged())){activeShields=[];return;}
  const pcx = thief ? thief.x+thief.w/2 : player.x+player.w/2;
  const pcy = thief ? thief.y+thief.h/2 : player.y+player.h/2;
  const count = impactCharged() ? 3 : power.shieldTimer > 0 ? POWER_SHIELD_COUNT : 1;
  activeShields = Array.from({length:count},(_,i)=>{
    const orb = i === 0 ? shield : { ...shield };
    const angle = shield.angle + i * (2 * Math.PI / count);
    if (i !== 0) orb.angle = angle;
    orb.x = pcx + Math.cos(angle) * orb.radius - orb.w / 2;
    orb.y = pcy + Math.sin(angle) * orb.radius - orb.h / 2;
    return orb;
  });
  if(thief){stolenShields=activeShields;activeShields=[];}
}

// 盾ボムは耐久用。発動中に次の形態へ移っても敵への攻撃にはならない。
function collideWithShield() {
  if(stolenShields.some(orb=>aabb(player,orb)))damagePlayer(1);
  for (const enemy of enemies) {
    if (enemy.alive && !isBombActive() && activeShields.some(orb => aabb(orb, enemy))) {
      damageEnemy(enemy, SHIELD_DAMAGE, "shield");
    }
  }
  enemies = enemies.filter(enemy => enemy.alive);
}

// 盾を描く
function drawShield() {
  ctx.save();

  const bomb = isBombActive();
  ctx.fillStyle = bomb ? "#87f3ff" : impactCharged() ? "#ffda79" : "#6dd3ff";
  ctx.strokeStyle = "#e8eeff";
  ctx.lineWidth = 2;
  for (const orb of activeShields) {
    if (bomb) {
      ctx.strokeStyle = "#b3f6ff";
      ctx.beginPath();
      ctx.moveTo(orb.x + orb.w / 2 - orb.vx * 0.035, orb.y + orb.h / 2 - orb.vy * 0.035);
      ctx.lineTo(orb.x + orb.w / 2, orb.y + orb.h / 2);
      ctx.stroke();
    }
    ctx.fillRect(orb.x, orb.y, orb.w, orb.h);
    ctx.strokeRect(orb.x, orb.y, orb.w, orb.h);
  }

  ctx.fillStyle="#e370fa";ctx.strokeStyle="#ffd9ff";
  for(const orb of stolenShields){
    ctx.fillRect(orb.x,orb.y,orb.w,orb.h);ctx.strokeRect(orb.x,orb.y,orb.w,orb.h);
  }
  ctx.restore();
}

// ゲームを初期化
function resetGame(startRound=1) {
  score = 0;
  stompShake = 0;
  healsLeft=LEVELS[difficulty];
  shieldEnabled=true;

  resetImpact();
  resetImpactPerks();
  resetPlayer();
  resetEnemies(startRound);
  resetBullets();
  resetEffects();
  resetPowerups();

  shield.angle = 0;
  updateShield(0);
}

// ゲーム開始
function startGame(stageId=activeStage,startRound=1) {
  if(![1,2].includes(stageId))return;
  activeStage=stageId;
  retryRound=campaignUI.isDeveloperEnabled()&&Number.isInteger(startRound)&&
    startRound>=1&&startRound<=currentEnemyList().length?startRound:1;
  resetGame(retryRound);
  for(const code of Object.keys(keys)) delete keys[code];
  campaignUI.begin(activeStage);
  gameState = "play";
}

function returnToStageScreen() {
  resetGame();
  gameState = "title";
  campaignUI.show("stages");
}

const pauseActions=document.getElementById("pauseActions");
function toggleGamePause(){
  if(gameState==="play"){
    gameState="pause";pauseActions.hidden=false;
    document.getElementById("pauseResume").focus({preventScroll:true});
  }else if(gameState==="pause"){
    gameState="play";pauseActions.hidden=true;canvas.focus({preventScroll:true});
  }
}
document.getElementById("pauseResume").addEventListener("click",toggleGamePause);
document.getElementById("pauseTitle").addEventListener("click",()=>{
  if(gameState!=="pause")return;
  pauseActions.hidden=true;gameState="title";
  for(const code of Object.keys(keys))delete keys[code];
  resetGame();campaignUI.show("home");
});
function togglePlayerGuard(){
  shieldEnabled=!shieldEnabled;
  updateShield(0);
  playSfx(shieldEnabled?"shieldOn":"shieldOff");
}
document.addEventListener("keyup",e=>{if(e.code==="KeyE")impactReleaseGuard(togglePlayerGuard);});
window.addEventListener("blur",()=>{impactPerks.hold=null;});

// キーボード操作
document.addEventListener("keydown", (e) => {
  if(!e.repeat&&e.code==="KeyP"&&(gameState==="pause"||gameState==="play")&&
      (!e.target?.closest?.("button,input,select,textarea,a,summary")||pauseActions.contains(e.target))){
    e.preventDefault();toggleGamePause();return;
  }
  if (e.repeat || e.target?.closest?.("button, input, select, textarea, a, summary")) {
    return;
  }

  if (
    e.code === "Enter" &&
    (gameState === "gameover" || gameState === "win")
  ) {
    if (gameState === "win") returnToStageScreen();
    else startGame(activeStage,retryRound);
  }

  if(e.code==="KeyE" && gameState==="play"){
    if(!impactPressGuard())togglePlayerGuard();
  }
  if (e.code === "KeyB" || e.code === "KeyX") usePrimaryAction(true);

});

// クリックでも開始
canvas.addEventListener("pointerdown", (e) => {
  if(e.button===2){e.preventDefault();useFullHeal();return;}
  if (e.button !== 0) return;
  if (gameState === "win") returnToStageScreen();
  else if (gameState === "gameover") startGame(activeStage,retryRound);
  else if (gameState === "play") {
    if(chargeFinalFinish())return;
    trackAim(e);
    usePrimaryAction();
  }
});

// 更新処理
function update(dt) {
  if (gameState !== "play") {
    return;
  }

  stompShake = Math.max(0, stompShake - dt);
  const prevBottom = player.y + player.h;
  const previousX = player.x;
  const previousY = player.y;

  updateImpactPerks(dt);
  updatePlayer(dt);
  player.movingNow = Math.hypot(player.x - previousX, player.y - previousY) > 0.05;

  spawnEnemies(dt);
  updateEnemies(dt);

  // 踏みつけと接触判定
  collideWithEnemies(prevBottom);

  // 弾の判定前に、回転盾を今フレームの位置へ更新する。
  updatePowerups(dt);
  updateShield(dt);
  const canopy=activeStage===2&&enemies.find(e=>e.alive&&e.type==="impactBud");
  if(canopy)updateImpactCanopy(canopy,dt);
  updateImpact(dt);
  updateEffects(dt);
  updateBullets(dt);
  collideWithShield();

  // 時間切れのフレームでも、弾に当たってHPが0なら突破にならない。
  finishEnduranceIfSurvived();

  const newState = decideState();

  if (newState !== player.state) {
    player.state = newState;
    player.frameIndex = 0;
    player.frameTimer = 0;
  }

  if (player.hp <= 0) {
    gameState = "gameover";
  }
}

// 中央にメッセージを描く
function drawMessage(text, sub) {
  ctx.save();

  ctx.fillStyle = "#e8eeff";
  ctx.textAlign = "center";

  ctx.font = "bold 32px sans-serif";
  ctx.fillText(text, WORLD.width / 2, 150);

  ctx.font = "16px sans-serif";
  ctx.fillText(sub, WORLD.width / 2, 190);

  ctx.restore();
}

// 次の敵の予告
function drawNextEnemy() {
  if (enemies.length !== 0) {
    return;
  }

  const data = getEnemyType();

  ctx.save();

  ctx.textAlign = "center";
  ctx.fillStyle = "#101b2af0";
  ctx.fillRect(132,100,376,126);
  ctx.strokeStyle = "#405878";
  ctx.strokeRect(132.5,100.5,375,125);
  ctx.fillStyle = data.color;
  ctx.fillRect(132,100,4,126);

  ctx.font = "bold 18px monospace";

  ctx.fillText(
    "NEXT  /  ROUND " + String(round).padStart(2,"0"),
    WORLD.width / 2,
    125
  );

  ctx.font = "bold 32px sans-serif";

  ctx.fillText(
    data.name,
    WORLD.width / 2,
    165
  );

  // 次の敵までの時間
  ctx.strokeStyle = "#e8eeff";
  ctx.strokeRect(240, 185, 160, 6);

  ctx.fillRect(
    240,
    185,
    160 * Math.min(spawnTimer / nextSpawn, 1),
    6
  );

  // 次のボスだけ攻略条件を予告する。
  ctx.fillStyle = "#fbbf24";
  ctx.font = "14px sans-serif";

  ctx.fillText(
    data.hint || "踏む・盾・ショット・反射を使い分けよう",
    WORLD.width / 2,
    215
  );

  ctx.restore();
}

// 半透明の暗い背景
function drawOverlay() {
  ctx.save();

  ctx.fillStyle = "rgba(11, 16, 32, 0.75)";

  ctx.fillRect(
    0,
    0,
    WORLD.width,
    WORLD.height
  );

  ctx.restore();
}

// 描画処理
function draw() {
  if (gameState === "title") return;
  syncRenderSize();
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);

  drawStage();

  ctx.save();
  const finale=activeStage===1?finalCinematicClock():-1;
  if (gameState==="play" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if(finale>=0)ctx.translate(Math.sin(finale*83)*6,Math.cos(finale*101)*5);
    else if(stompShake>0){
      const fade=stompShake/STOMP_SHAKE_TIME;
      ctx.translate(Math.sin(stompShake*117)*3.5*fade,Math.cos(stompShake*143)*2.5*fade);
    }
    if(finale>=0||stompShake>0)drawStage();
  }
  drawImpactWorld();
  drawFinalHazards();
  drawPowerups();
  drawEnemies();
  drawPlayer();
  drawBullets();
  drawShield();
  drawEnduranceHitbox();
  drawEffects();
  drawRecoveryLesson();
  drawFinalGather();
  ctx.restore();
  drawImpactPerks();
  drawFinalCounterBanner();
  drawFinalWarning();
  const forge=forgeBoss();if(forge)drawForgeLastOverlay(forge);
  if (gameState === "play" && (!inBombPhase() || forgeWallShotMode() || forgeLastBombMode()) && !findFinalBoss()?.move.startsWith("finish") && findFinalBoss()?.move!=="warning") drawAim();
  drawEnduranceHud();
  drawForgeHud(forgeBoss());
  drawFinalHud();
  drawTutorialHud();
  drawPowerHud();

  // 次の敵を予告
  if (gameState === "play") {
    drawNextEnemy();
  }

  // 一時停止
  if (gameState === "pause") {
    drawOverlay();
  }

  if(activeStage===1)drawFinalFinish();
  else if(gameState==="win"){
    drawOverlay();
    drawMessage("STAGE 02 CLEAR","訓練＋"+(IMPACT_OPPONENTS.length-1)+"戦突破　/　Enter・クリックでステージ画面へ");
  }

  // ゲームオーバー
  if (gameState === "gameover") {
    drawOverlay();

    drawMessage(
      "GAME OVER",
      "突破ラウンド：" + score
    );

    ctx.save();

    ctx.textAlign = "center";
    ctx.fillStyle = "#e8eeff";
    ctx.font = "14px sans-serif";

    ctx.fillText(
      "Enter かクリックでもう一度",
      WORLD.width / 2,
      230
    );

    ctx.restore();
  }

}

// ゲームループ
let last = performance.now();

function loop(now) {
  const dt = Math.min(
    (now - last) / 1000,
    0.033
  );

  last = now;

  update(dt);
  flushStage2Shots();
  syncGameAudio();
  updateArenaGuide();
  syncDifficulty();
  stageUI();
  draw();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
