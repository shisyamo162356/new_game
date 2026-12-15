// ゲーム全体の管理

let gameState = "title";
let activeStage = 1;
let retryRound = 1;
let retryPhase = "";
let score = 0;
const STOMP_SHAKE_TIME = 0.16;
let stompShake = 0;
function triggerStompShake() {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) stompShake = STOMP_SHAKE_TIME;
}
function usePrimaryAction(bombKey=false) {
  if(anotherFight.spaceLifting()||anotherFight.dialogueActive()||anotherFight.collapsing())return false;
  if(bombKey&&activeStage===ANOTHER_STAGE)return useShieldBomb();
  if(!bombKey&&shipIs("parry"))return shipParryAction();
  if(forgeWallShotMode()||forgeLastBombMode())return bombKey?useShieldBomb():firePlayerShot();
  if(inBombPhase()) return useShieldBomb();
  return bombKey ? false : firePlayerShot();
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

  if(shipIs("shooter")){activeShields=[];return;}
  const boss=findFinalBoss();
  const thief=!shipIs("beginner")&&boss && boss.stolenTime>0 ? boss : null;
  if(impactBuried()||(!thief&&!shieldEnabled&&!impactCharged())){activeShields=[];return;}
  const pcx = thief ? thief.x+thief.w/2 : player.x+player.w/2;
  const pcy = thief ? thief.y+thief.h/2 : player.y+player.h/2;
  const count = shipIs("beginner")||impactCharged() ? 3 : power.shieldTimer > 0 ? POWER_SHIELD_COUNT : shipStandardShieldCount();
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
  healsLeft=fullHealStock();
  shieldEnabled=!shipIs("shooter");
  resetShip();

  resetImpact();
  resetImpactPerks();
  resetPlayer();
  resetEnemies(startRound);
  resetBullets();
  resetEffects();
  resetGraze();
  resetPowerups();
  controls.clear(true);

  shield.angle = 0;
  updateShield(0);
}

// ゲーム開始
let replayRunBadges=null;
function loseReplayBadge(key){if((gameState==="play"||gameState==="win")&&replayRunBadges)replayRunBadges[key]=false;}
function startGame(stageId=activeStage,startRound=1,phase="",ship=selectedShip) {
  if(stageId===ANOTHER_STAGE)return startAnotherFight(ship,phase);
  if(![1,2].includes(stageId))return;
  selectedShip=SHIP_IDS.includes(ship)?ship:"standard";
  activeStage=stageId;
  retryRound=campaignUI.isDeveloperEnabled()&&Number.isInteger(startRound)&&
    startRound>=1&&startRound<=currentEnemyList().length?startRound:1;
  retryPhase=campaignUI.isDeveloperEnabled()&&validDevBossPhase(currentEnemyList()[retryRound-1]?.type,phase)?phase:"";
  shipProgress.begin(selectedShip,activeStage,campaignUI.isDeveloperEnabled());
  resetGame(retryRound);
  campaignUI.begin(activeStage);
  gameState = "play";
  if(retryPhase)startDevBossPhase(enemies[0],retryPhase);
  const test=campaignUI.isTestRun();
  replayRunBadges=test?null:{noHeal:true,legit:true,noDamage:true};
  clearReplay.begin(activeStage,difficulty,test);
}

function startAnotherFight(ship=selectedShip,phase="",mode=anotherMode){
  if(!campaignUI.canEnterAnother())return false;
  selectedShip=SHIP_IDS.includes(ship)?ship:"standard";
  const dev=campaignUI.isDeveloperEnabled();
  setAnotherMode(mode);
  activeStage=ANOTHER_STAGE;retryRound=1;retryPhase=dev&&anotherFight.validPracticePhase(phase)?phase:"";replayRunBadges=null;
  shipProgress.begin(selectedShip,activeStage,dev);
  resetGame(1);enemies=[];power.bombsLeft=anotherStartBombs();
  player.x=(WORLD.width-player.w)/2;player.y=floor.y-player.h;player.isGrounded=true;
  anotherFight.reset(dev,retryPhase);updateShield(0);
  gameState="play";campaignUI.begin(activeStage);syncGameAudio();
  replayRunBadges=dev?null:{noHeal:true,legit:false,noDamage:true};
  clearReplay.begin(activeStage,anotherMode,dev);
  return true;
}
function returnToStageScreen() {
  if(activeStage===ANOTHER_STAGE)activeStage=1;
  resetGame();
  gameState = "title";
  campaignUI.show("stages");
}

const pauseActions=document.getElementById("pauseActions");
const battlePause=document.getElementById("battlePause");
const resultActions=document.getElementById("resultActions");
const resultRetry=document.getElementById("resultRetry");
const resultStages=document.getElementById("resultStages");
function clearBattleInput(){controls.clear(false);shipState.held=false;shipState.parry=0;}
battlePause.addEventListener("click",toggleGamePause);
resultRetry.addEventListener("click",()=>{if(gameState==="gameover")startGame(activeStage,retryRound,retryPhase);});
resultStages.addEventListener("click",()=>{if(gameState==="win"||gameState==="gameover")returnToStageScreen();});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden && gameState==="play")toggleGamePause();
});
function toggleGamePause(){
  if(gameState==="play"){
    playMenuCue("pause");clearBattleInput();gameState="pause";pauseActions.hidden=false;
    document.getElementById("pauseAnotherRetry").hidden=!canRetryAnotherPhase();
    document.getElementById("pauseResume").focus({preventScroll:true});
  }else if(gameState==="pause"){
    playMenuCue("confirm");clearBattleInput();gameState="play";pauseActions.hidden=true;canvas.focus({preventScroll:true});
  }
}
document.getElementById("pauseResume").addEventListener("click",toggleGamePause);
function canRetryAnotherPhase(){
  return activeStage===ANOTHER_STAGE&&campaignUI.isDeveloperEnabled()&&anotherFight.validPracticePhase(retryPhase);
}
document.getElementById("pauseAnotherRetry").addEventListener("click",()=>{
  if(gameState!=="pause"||!canRetryAnotherPhase())return;
  clearBattleInput();pauseActions.hidden=true;
  startAnotherFight(selectedShip,retryPhase);
});
document.getElementById("pauseTitle").addEventListener("click",()=>{
  if(gameState!=="pause")return;
  pauseActions.hidden=true;gameState="title";
  if(activeStage===ANOTHER_STAGE)activeStage=1;
  resetGame();campaignUI.show("home");
});
function canSkipStageTutorial(){
  if(gameState!=="play"||round!==1||player.hp<=0)return false;
  const type=getEnemyType().type;
  return (activeStage===1&&type==="sequenceBoss")||(activeStage===2&&type==="impactLesson");
}
function skipStageTutorial(){
  if(!canSkipStageTutorial())return false;
  // Start round 2 cleanly, without changing the chosen retry round or rewarding a clear.
  resetGame(2);
  clearBattleInput();
  return true;
}
function togglePlayerGuard(){
  if(shipIs("shooter"))return;
  shieldEnabled=!shieldEnabled;
  updateShield(0);
  playSfx(shieldEnabled?"shieldOn":"shieldOff");
}
// クリックでも開始
canvas.addEventListener("pointerdown", (e) => {
  if(e.button===2){e.preventDefault();if(!anotherFight.dialogueActive())useFullHeal();return;}
  if (e.button !== 0) return;
  if (gameState === "win") returnToStageScreen();
  else if (gameState === "gameover") startGame(activeStage,retryRound,retryPhase);
  else if (gameState === "play") {
    if(anotherFight.dialogueActive()){anotherFight.advanceDialogue();return;}
    if(chargeFinalFinish())return;
    trackAim(e);
    if(shipIs("shooter")&&(!inBombPhase()||forgeWallShotMode()||forgeLastBombMode()))shipState.held=true;
    usePrimaryAction();
  }
});

for(const event of ["pointerup","pointercancel","blur"])window.addEventListener(event,()=>{shipState.held=false;});

// 更新処理
function update(dt) {
  if (gameState !== "play") {
    return;
  }

  if(anotherFight.dialogueActive()){anotherFight.tickDialogue(dt);return;}
  if(anotherFight.collapsing()){anotherFight.complete(dt);return;}
  const worldDt = dt * forgeClusterTimeScale(dt);
  if(controls.down("primary"))firePlayerShot();
  updateShip(dt);
  stompShake = Math.max(0, stompShake - dt);
  const prevBottom = player.y + player.h;
  const previousX = player.x;
  const previousY = player.y;

  updateImpactPerks(dt);
  updatePlayer(dt);
  player.movingNow = Math.hypot(player.x - previousX, player.y - previousY) > 0.05;

  const another=activeStage===ANOTHER_STAGE;
  if(another){anotherFight.beforeProjectiles(dt);anotherFight.bellyStomp(prevBottom);}
  else{
    spawnEnemies(dt);
    updateEnemies(worldDt);
    // 踏みつけと接触判定
    collideWithEnemies(prevBottom);
  }

  // 弾の判定前に、回転盾を今フレームの位置へ更新する。
  updatePowerups(dt);
  updateShield(dt);
  const canopy=activeStage===2&&enemies.find(e=>e.alive&&e.type==="impactBud");
  if(canopy)updateImpactCanopy(canopy,dt);
  updateImpact(dt);
  updateEffects(dt);
  updateBullets(worldDt,dt);
  collideWithShield();
  updateParryRipples(dt);
  if(player.hp>0)updateGraze(dt);

  // 時間切れのフレームでも、弾に当たってHPが0なら突破にならない。
  if(another)anotherFight.complete(dt);
  else finishEnduranceIfSurvived();

  const newState = decideState();

  if (newState !== player.state) {
    player.state = newState;
    player.frameIndex = 0;
    player.frameTimer = 0;
  }

  if (player.hp <= 0) {
    gameState = "gameover";
    if(!another)shipProgress.finish(false);
    canvas.focus({preventScroll:true});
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

function drawAnotherHitbox(){
  const b=endurancePlayerHitbox();ctx.save();ctx.fillStyle="#fff3d4";ctx.beginPath();ctx.arc(b.x+b.w/2,b.y+b.h/2,2,0,Math.PI*2);ctx.fill();ctx.restore();
}

// 描画処理
function forgeEnduranceRumble(q){
  if(!q)return 0;
  const fraction=(t,length)=>Math.min(1,Math.max(0,t/length));
  if(q.stage==="warning")return .35*fraction(q.t,1.65);
  if(q.stage==="mix")return .35+.65*fraction(q.t,FORGE_LAST_MIX);
  if(q.stage==="ofuda")return 1+1.3*fraction(q.t,FORGE_LAST_OFUDA);
  if(q.stage==="frenzy"){
    const durations=[3.5,3.25,3.25,1.9,4.65,FORGE_LAST_CLUSTER];
    const i=Math.min(durations.length-1,Math.max(0,q.step));
    return 2.3+2.7*(i+fraction(q.t,shipEndurance(durations[i])))/durations.length;
  }
  if(q.stage==="down")return 5*(1-fraction(q.t,.65))**2;
  return 0;
}

function draw() {
  if (gameState === "title") return;
  syncRenderSize();
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);

  const canShake=gameState==="play"&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const forge=activeStage===2?forgeBoss():null;
  const anotherRumble=canShake?anotherFight.lastRumble():0;
  const rumble=canShake?forgeEnduranceRumble(forge?.cube?.last):0;
  if(rumble>0||anotherRumble>0){
    ctx.fillStyle=anotherRumble>0?"#0b0819":"#101927";
    ctx.fillRect(0,0,WORLD.width,WORLD.height);
  }else if(anotherFight.inSpace())anotherFight.drawSpace();else drawStage();

  ctx.save();
  const finale=activeStage===1?finalCinematicClock():-1;
  if(canShake){
    if(finale>=0)ctx.translate(Math.sin(finale*83)*6,Math.cos(finale*101)*5);
    else{
      const fade=stompShake/STOMP_SHAKE_TIME;
      const time=anotherRumble>0?anotherFight.lastAge():forge?.cube?.age??0;
      const x=(rumble+anotherRumble)*(.72*Math.sin(time*39)+.28*Math.sin(time*71))+
        Math.sin(stompShake*117)*3.5*fade;
      const y=(rumble+anotherRumble)*(.42*Math.cos(time*32)+.18*Math.sin(time*57))+
        Math.cos(stompShake*143)*2.5*fade;
      if(rumble>0||anotherRumble>0||stompShake>0)ctx.translate(Math.max(-6,Math.min(6,x)),Math.max(-4,Math.min(4,y)));
    }
    // The rumble moves the entire playfield in X/Y, but never changes its scale.
    if(rumble>0||anotherRumble>0||(activeStage===1&&(finale>=0||stompShake>0)))drawStage();
  }
  drawImpactWorld();
  drawFinalHazards();
  drawPowerups();drawGraze();
  if(activeStage===ANOTHER_STAGE)anotherFight.draw();else drawEnemies();
  drawParryWave();
  drawPlayer();
  drawShip();
  drawBullets();
  drawShield();
  drawEnduranceHitbox();
  if(activeStage===ANOTHER_STAGE&&gameState==="play"&&player.hp>0)drawAnotherHitbox();
  if(controls.focused()&&!impactBuried()&&player.hp>0){
    ctx.save();ctx.strokeStyle="#e4fffa";ctx.lineWidth=1.4;ctx.beginPath();
    ctx.arc(player.x+player.w/2,player.y+player.h/2,7,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  drawEffects();
  drawRecoveryLesson();
  drawFinalGather();
  ctx.restore();
  if(canShake)anotherFight.drawLastGlitch(ctx);
  drawImpactPerks();
  drawFinalCounterBanner();
  drawFinalWarning();
  if(forge)drawForgeLastOverlay(forge);
  if (gameState === "play" && (!inBombPhase() || forgeWallShotMode() || forgeLastBombMode()) && !findFinalBoss()?.move.startsWith("finish") && findFinalBoss()?.move!=="warning") drawAim();
  drawEnduranceHud();
  drawForgeHud(forgeBoss());
  drawFinalHud();
  drawTutorialHud();
  drawImpactTraining();
  drawPowerHud();
  drawParryCutin();

  // 次の敵を予告
  if(activeStage===ANOTHER_STAGE)anotherFight.hud();
  else if (gameState === "play") drawNextEnemy();

  // 一時停止
  if (gameState === "pause") {
    drawOverlay();
  }

  if(activeStage===1)drawFinalFinish();
  else if(anotherFight.collapsing())anotherFight.drawCollapse();
  else if(gameState==="win"&&activeStage===ANOTHER_STAGE){
    drawOverlay();drawMessage("ANOTHER / CLEAR",anotherFight.clearMethod()+"　/　"+anotherRules().title);
  }else if(gameState==="win"){
    drawOverlay();
    drawMessage("STAGE 02 CLEAR","訓練＋"+(IMPACT_OPPONENTS.length-1)+"戦突破　/　Enter・クリックでステージ画面へ");
  }

  // ゲームオーバー
  if (gameState === "gameover") {
    drawOverlay();

    drawMessage(
      "GAME OVER",
      activeStage===ANOTHER_STAGE?"ANOTHER　/　開幕からリトライ":"突破ラウンド：" + score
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

  controls.poll();
  update(dt);
  flushStage2Shots();
  syncGameAudio();
  updateArenaGuide();
  syncDifficulty();syncGraze();
  stageUI();
  draw();
  clearReplay.frame(canvas,gameState,player.hp>0?replayRunBadges:null);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
